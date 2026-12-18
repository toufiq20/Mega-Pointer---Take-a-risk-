// Online play over PeerJS (WebRTC). The host runs the game; guests see its state and send their moves.
(() => {
const PRE = 'megapointer-v1-';
let role = null, peer, mySeat = 0, guests = [], myName = '', pending = null, lastSent = '', lastDraw = '', lastTurn = '';
const MPNet = window.MPNet = {}; // chat.js plugs into this
const remoteTurn = () => role === 'host' && G && current().id !== 0;
const sendAll = m => guests.forEach(g => g.conn.open && g.conn.send(m));
const link = () => guests.find(g => g.seat === current().id)?.conn;

const box = el('dialog');
document.head.append(el('style', `
body.menu aside{overflow-y:auto}
#netcard{margin-top:14px;padding:16px;border-radius:18px;border:2px solid transparent;text-align:center;background:linear-gradient(#1b1f3a,#1b1f3a) padding-box,linear-gradient(120deg,#ffd24a,#ff5c8a,#4cc3ff,#5be37a) border-box;box-shadow:0 10px 30px #0006;color:#fff}
#netcard h3{margin:0 0 10px;font:bold 24px Georgia,serif;color:#ffd24a}
.netrow{display:grid;grid-template-columns:1fr 1fr;gap:12px}
#netcard input,dialog.net input,dialog.net select{width:100%;box-sizing:border-box;margin:4px 0;padding:10px;border-radius:10px;border:1px solid #fff4;background:#0d1024;color:#fff;text-align:center}
#netcard button,dialog.net button{width:100%;margin:4px 0;padding:10px;border:0;border-radius:10px;font-weight:bold;cursor:pointer;color:#fff;background:linear-gradient(135deg,#ff5c8a,#8b5cf6)}
#netcard .join button{background:linear-gradient(135deg,#1fb6ff,#22c55e)}
dialog.net{width:380px;padding:20px;border-radius:18px;text-align:center}
.who{display:flex;align-items:center;gap:8px;margin:5px 0}
.picks{display:flex;flex-wrap:wrap;justify-content:center;gap:6px;margin:8px 0}
dialog.net .picks button{width:34px;height:34px;margin:0;padding:0;border:3px solid transparent;border-radius:50%}
dialog.net .picks button.sel{border-color:#fff;box-shadow:0 0 10px #fff}
dialog.net button:disabled{opacity:.25;cursor:default}
`));
document.body.append(box);
box.className = 'net';
box.oncancel = e => e.preventDefault();

const field = (value, hint) => { const i = el('input'); i.value = value; i.placeholder = hint; return i; };
function show(title, ...items) {
  box.replaceChildren(el('h3', title), ...items, button('Back', () => location.reload()));
  if (!box.open) box.showModal();
}
const fail = msg => { role = null; show(msg); };

// Create / join card, kept directly under the main menu
const card = el('div'), name = field('', 'Your name'), code = field('', 'Room code'), row = el('div', '', 'netrow'), a = el('div'), b = el('div', '', 'join');
card.id = 'netcard'; name.maxLength = 16;
const who = () => myName = name.value.trim() || 'Player';
a.append(button('✨ Create room', () => { who(); host(); }));
b.append(code, button('🚀 Join room', () => { who(); join(code.value.trim().toUpperCase()); }));
row.append(a, b);
card.append(el('h3', '🌐 Play online'), name, row);
const place = () => { if (document.body.classList.contains('menu') && !card.isConnected) $('#panel').append(card); };
new MutationObserver(place).observe($('#panel'), { childList: true });
place();

// Player list plus colour and icon pickers; a colour can only belong to one player.
function roster(players, me, choose) {
  const list = el('div'), colors = el('div', '', 'picks'), icons = el('div', '', 'picks'), mine = players[me];
  players.forEach((p, i) => {
    const r = el('div', '', 'who'), t = el('span', p.icon === '#' ? String(i + 1) : p.icon, 'tok');
    t.style.backgroundColor = p.color;
    r.append(t, el('b', p.name + (i === me ? ' (you)' : '')));
    list.append(r);
  });
  PALETTE.forEach(([label, c]) => {
    const btn = button('', () => choose(c, mine.icon), players.some((p, i) => i !== me && p.color === c));
    btn.className = c === mine.color ? 'sel' : ''; btn.style.background = c; btn.title = label;
    colors.append(btn);
  });
  ICONS.forEach(ic => {
    const btn = button(ic, () => choose(mine.color, ic));
    btn.className = ic === mine.icon ? 'sel' : '';
    icons.append(btn);
  });
  return [list, el('label', 'Your colour'), colors, el('label', 'Your icon'), icons];
}
const freeColor = used => PALETTE.map(p => p[1]).find(c => !used.includes(c));
// Applies a choice if it is valid and the colour is free.
function setLook(player, color, icon, all) {
  if (PALETTE.some(p => p[1] === color) && !all.some(p => p !== player && p.color === color)) player.color = color;
  if (ICONS.includes(icon)) player.icon = icon;
}

// Never leave a "connecting" screen hanging: say what went wrong.
function connect(id) {
  if (typeof Peer === 'undefined') { fail('peerjs.min.js is missing from the game folder'); return false; }
  try { peer = id ? new Peer(id) : new Peer(); }
  catch (e) { fail('Could not start online play: ' + e.message); return false; }
  const p = peer;
  MPNet.gotPeer?.(p);
  setTimeout(() => { if (!p.open && role) { p.destroy(); fail('No answer from the connection server. Check your internet, firewall or VPN.'); } }, 15000);
  return true;
}

// ----- host -----
function host() {
  role = 'host';
  const code = Array.from(crypto.getRandomValues(new Uint8Array(6)), n => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[n % 32]).join('');
  const mode = el('select'), money = field('3000', 'Starting cash'), sets = field('10', 'Number of sets');
  mode.add(new Option('Sets: most $ wins', 'sets')); mode.add(new Option('Survival: last alive wins', 'survival'));
  const self = { name: myName, color: PALETTE[0][1], icon: '#' };
  let lobby;
  lobby = () => {
    const players = [self, ...guests];
    const go = button('Start game', () => start(players, mode.value, +money.value || 0, +sets.value || 1), !guests.length);
    show('Room code: ' + code, button('Copy code', () => navigator.clipboard.writeText(code)),
      ...roster(players, 0, (c, i) => { setLook(self, c, i, players); lobby(); }), mode, el('label', 'Map'), mapPick, el('label', 'Cash'), money, el('label', 'Sets (Sets mode)'), sets, go);
    guests.forEach((g, i) => g.conn.open && g.conn.send({ t: 'lobby', me: i + 1, players: players.map(p => ({ name: p.name, color: p.color, icon: p.icon })) }));
  };
  show('Creating room…');
  if (!connect(PRE + code)) return;
  peer.on('open', lobby);
  peer.on('error', e => { if (!G) fail('Connection problem: ' + e.type); });
  peer.on('connection', conn => {
    conn.on('data', m => {
      const g = guests.find(x => x.conn === conn);
      if (m.t === 'hello' && !g) {
        if (G || guests.length >= 3) return conn.send({ t: 'full' });
        guests.push({ conn, name: String(m.name).slice(0, 16), color: freeColor([self, ...guests].map(p => p.color)), icon: '#' }); lobby();
      } else if (g && G && m.t === 'chat') MPNet.hostChat?.(g.seat, m);
      else if (g && G) command(g, m);
      else if (g && m.t === 'look') { setLook(g, m.color, m.icon, [self, ...guests]); lobby(); }
    });
    conn.on('close', () => drop(conn, lobby));
  });
}

async function start(players, mode, money, sets) {
  box.close();
  guests.forEach((g, i) => g.seat = i + 1);
  G = { mode, sets, set: 1, turn: 0, over: false, players: players.map(({ name, color, icon }, i) => ({ id: i, name, color, icon, start: [0, 23, 15, 38][i], pos: [0, 23, 15, 38][i],
    ai: null, money, lives: 3, bullets: 0, frozen: 0, out: false, risk: null, bonus: 0, snipes: 0 })) };
  lastRoll = 0;
  newMap(mode);
  [moneyShown, hpShown].forEach(o => Object.keys(o).forEach(k => delete o[k]));
  message = players[0].name + ' goes first.';
  guests.forEach(g => g.conn.send({ t: 'start', seat: g.seat }));
  sendPeers();
  await showLoading();
  document.body.classList.remove('menu');
  act(startTurn);
}

// Peer ids by seat, so everyone can open voice calls to everyone else.
function sendPeers() {
  const peers = { 0: peer.id };
  guests.forEach(g => peers[g.seat] = g.conn.peer);
  MPNet.gotPeers?.(peers);
  sendAll({ t: 'peers', peers });
}

function command(g, m) {
  if (g.seat !== current().id) return;
  if (m.t === 'answer' && pending) { const p = pending; pending = null; p(m.v); return; }
  if (busy || G.over) return;
  if (m.t === 'roll') roll();
  if (m.t === 'buy') { const w = POWERS[m.v]; if (w && current().money >= w.cost && usable(current(), w)) buy(w); }
  if (m.t === 'shoot' && current().bullets && inFront(current()).length) shootNow();
}

function drop(conn, lobby) {
  const g = guests.find(x => x.conn === conn);
  if (!g) return;
  guests = guests.filter(x => x !== g);
  if (!G) return lobby();
  sendPeers();
  const p = G.players[g.seat], wasTurn = current() === p;
  p.out = true; log(p, 'left the game');
  const alive = G.players.filter(q => !q.out);
  if (alive.length === 1) { G.over = true; message = alive[0].name + ' wins!'; }
  if (wasTurn && pending) { const f = pending; pending = null; f(null); }
  else if (wasTurn && !busy && !G.over) act(finishTurn);
  render(); drawBoard();
}

// Choices that belong to a guest are asked on the guest's screen.
function request(msg) {
  return new Promise(res => { pending = res; link()?.send(msg); });
}
const localAsk = ask, localPick = pickSquare;
ask = (title, options, snd) => !remoteTurn() || title.startsWith('End this game') ? localAsk(title, options, snd)
  : request({ t: 'ask', title, labels: options.map(o => o[0]) }).then(i => (options[i] || options.at(-1))[1]);
pickSquare = (ok, kind) => {
  if (!remoteTurn()) return localPick(ok, kind);
  const squares = [...MAP].map((c, i) => i).filter(ok);
  return request({ t: 'pick', squares }).then(i => squares.includes(i) ? i : squares[0]);
};

mySeatId = () => !role || !G ? null : role === 'host' ? 0 : mySeat;

// ----- guest -----
function join(code) {
  role = 'guest';
  show('Connecting…');
  if (!connect()) return;
  peer.on('error', e => fail(e.type === 'peer-unavailable' ? 'No room with that code' : 'Connection problem: ' + e.type));
  peer.on('open', () => {
    const conn = peer.connect(PRE + code, { reliable: true });
    peer.hostConn = conn;
    conn.on('open', () => conn.send({ t: 'hello', name: myName }));
    conn.on('close', () => { G = null; fail('The host left the game'); });
    conn.on('data', receive);
  });
}
const toHost = m => peer.hostConn.send(m);

function receive(m) {
  if (m.t === 'full') fail('Room is full or already playing');
  if (m.t === 'chat') MPNet.gotChat?.(m);
  if (m.t === 'peers') MPNet.gotPeers?.(m.peers);
  if (m.t === 'lobby') show('Waiting for the host to start', ...roster(m.players, m.me, (color, icon) => toHost({ t: 'look', color, icon })));
  if (m.t === 'start') { mySeat = m.seat; box.close(); document.body.classList.remove('menu'); }
  if (m.t === 'ask') localAsk(m.title, m.labels.map((l, i) => [l, i])).then(v => toHost({ t: 'answer', v }));
  if (m.t === 'pick') { picking = { ok: i => m.squares.includes(i), done: i => { toHost({ t: 'answer', v: i }); drawBoard(); } }; drawBoard(); }
  if (m.t !== 'state') return;
  if (m.end) return fail('The host ended the game');
  turnLeft = m.turnLeft;
  if (m.body !== lastDraw) {
    lastDraw = m.body;
    const s = JSON.parse(m.body);
    if (s.map !== MAP || s.board !== BOARD) { MAP = s.map; BOARD = s.board; B3.remap?.(); }
    G = s.G; message = s.message; lastRoll = s.lastRoll;
    busy = s.busy || current().id !== mySeat || G.over;
    render(); drawBoard();
    const turn = G.set + ':' + G.turn;
    if (turn !== lastTurn && !G.over) { lastTurn = turn; announce(); }
  }
  showTimer();
  $('#turntimer')?.classList.toggle('idle', !m.timing);
}

// Guests' buttons become messages; the host can't press buttons during a guest's turn.
document.addEventListener('click', e => {
  if (!role || !G || !e.isTrusted) return;
  const b = e.target.closest('.rollbtn, .deal, .shootbtn, .endbtn, #panel > button');
  if (!b) return;
  const guest = role === 'guest';
  if (b.matches('.rollbtn, .deal, .shootbtn')) {
    if (!guest && !remoteTurn()) return;
    if (guest) toHost(b.matches('.rollbtn') ? { t: 'roll' } : b.matches('.shootbtn') ? { t: 'shoot' } : { t: 'buy', v: POWERS.findIndex(w => w.id === b.dataset.id) });
    if (b.matches('.deal')) shopBox.close();
  } else if (guest) location.reload();
  else return;
  e.preventDefault(); e.stopImmediatePropagation();
}, true);

// Drops every trace of online play. Without this, 'role' stays set after an online game (or a room you opened
// and abandoned), so an offline game on one PC still thinks only seat 0 is "you" and locks everyone else's dice.
function leaveOnline() {
  if (role === 'host') { try { sendAll({ t: 'state', end: true }); } catch (e) {} }
  try { peer?.destroy(); } catch (e) {}
  role = null; peer = null; guests = []; pending = null; mySeat = 0;
  lastSent = ''; lastDraw = ''; lastTurn = '';
}

Object.assign(MPNet, {
  leave: leaveOnline,
  active: () => !!(role && G),
  isHost: () => role === 'host',
  seat: () => mySeatId(),
  peer: () => peer,
  sendAll,
  toHost: m => peer?.hostConn?.open && peer.hostConn.send(m)
});

// Host sends the game state whenever it changes; the timer value goes with it.
setInterval(() => {
  if (role === 'guest') { const end = $('.endbtn'); if (end) end.disabled = false; return; }
  if (role !== 'host') return;
  if (!G) { if (lastSent) { sendAll({ t: 'state', end: true }); lastSent = ''; } return; }
  const end = $('.endbtn'); if (end) end.disabled = false;
  const body = JSON.stringify({ G, message, lastRoll, busy, map: MAP, board: BOARD });
  const now = body + Math.ceil(turnLeft * 4) + timerOn;
  if (now !== lastSent) { lastSent = now; sendAll({ t: 'state', body, turnLeft, timing: timerOn }); }
}, 100);
})();
