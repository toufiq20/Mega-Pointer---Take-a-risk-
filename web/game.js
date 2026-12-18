// Squares, clockwise from the top-left corner
// 16 x 9 board: 46 squares, Start in the corners, everything else reshuffled each game.
let MAP;
function newMap(mode) {
  const corners = [0, 15, 23, 38];
  let m;
  for (;;) {
    const left = { J: 4, F: 6, X: 2, D: 4, B: 5, T: 4, U: 5, R: 3, P: 2, M: 2, Z: 2, W: 3 }; // 42 squares besides the 4 corners
    m = Array(46).fill('');
    corners.forEach(i => m[i] = 'S');
    let i = 0;
    for (; i < 46; i++) {
      if (m[i]) continue;
      // never the same as a neighbour (so no two crosses together either)
      const pool = Object.keys(left).filter(c => c !== m[i - 1] && c !== m[(i + 1) % 46]).flatMap(c => Array(left[c]).fill(c));
      if (!pool.length) break;
      m[i] = pool[Math.floor(Math.random() * pool.length)];
      left[m[i]]--;
    }
    if (i === 46) break;
  }
  if (mode) BOARD = mapPick.value;
  MAP = m.join('');
  if (mode === 'sets') MAP = MAP.replaceAll('U', 'C');
  B3.remap?.();
}
newMap();
const MAX_HP = 100, HAZARD_DMG = { F: 20, B: 50 }; // Survival: every life has 100 HP; Fire takes 20, Bomb takes 50
const INFO = {S:['➜','Start'],J:['🎁','BPU Jackpot'],F:['🔥','Fire'],X:['✕',''],D:['🎲','Risk'],B:['💣','Bomb'],T:['🌀','TP'],U:['🔫','Bullet'],C:['💰','Cash +$200'],
  R:['⚡','Turbo Roll'],P:['👻','Phase Walk'],M:['🔁','Mirror Roll'],Z:['💀','Sabotage Die'],W:['🔀','Swap Places']};
const SIDES = [[0,15],[15,23],[23,38],[38,46]]; // 46 wraps to square 0
const PALETTE = [['Red','#d33'],['Blue','#27c'],['Green','#293'],['Purple','#a3c'],['Orange','#e67e22'],['Gold','#c9971c'],['Teal','#139b9b'],['Pink','#e0527f']];
const ICONS = ['#','★','♛','⚡','☠','♥','🚀','🐉','🦊','👾']; // '#' = the player's number
const glyph = p => p.icon === '#' ? String(p.id + 1) : p.icon;
const POWERS = [
  {id:'jet',name:'Jetpack',cost:300,text:'Go to any square except Start or Jackpot'},
  {id:'snipe',name:'You are going down!!',cost:800,text:'Kill any player (twice per game)'},
  {id:'big',name:'Big reward',cost:500,text:'+$500 on your next risk win'},
  {id:'ammo',name:'I need a bullet',cost:1000,text:'Get 1 bullet'},
  {id:'ice',name:'Ice is better',cost:300,text:'Freeze a player for 3 turns'},
  {id:'life',name:'Another life!!!',cost:1000,text:'+1 life'},
  {id:'grav',name:'Gravity Well',cost:400,text:'Pull a player within 3 spaces one step toward you'},
  {id:'flip',name:'Tile Flip',cost:500,text:'Flip an adjacent square for two turns'}
];
POWERS.sort((a, b) => a.cost - b.cost);
const SURVIVAL_ONLY = ['ammo', 'life']; // bullets and extra lives do not exist in Sets mode
const inMode = w => G.mode === 'survival' || !SURVIVAL_ONLY.includes(w.id);
const MORE = {
  jet: 'The square you land on takes effect. Flying replaces your roll.',
  ice: 'They skip 3 turns, and nothing can kill them while frozen.',
  big: 'Paid when you win a double risk by killing that rival.',
  snipe: 'They go back to their start. In Survival they also lose a life.',
  ammo: 'Shoot a player ahead of or behind you on your side of the board.',
  life: 'Survival mode only.',
  grav: 'Pulled onto a Bomb or Fire, they take the hit.',
  flip: 'Hazard → Roll Again, bonus → safe, safe → Fire.'
};
const GUIDE = [
  ['J','Bonus','Pick a free power-up.','Landing here opens a menu of every power-up you could use right now, all free.'],
  ['D','Gamble','Optional double-or-nothing.','Choose "Double risk" against any player you choose. Kill them and your cash doubles (plus any Big reward bonus). If they kill you first, you lose all your cash. "No risk" does nothing.'],
  ['T','Travel','Teleport to another TP.','Click any other TP square on the board and you jump straight there.'],
  ['U','Bonus','Pick up 1 bullet.','Bullets let you Shoot a player who is ahead of or behind you on your side of the board.'],
  ['C','Bonus','Collect $200.','Sets mode only. The money is added to your cash straight away.'],
  ['R','Bonus','Roll again.','You get an extra roll straight after this turn, before the next player plays.'],
  ['P','Bonus','Your next square does nothing.','Phase Walk lasts for your next move only: whatever square you land on then has no effect on you (even a Bomb or Fire). A 👻 tag shows on your card until it is used.'],
  ['M','Bonus','Move again by the same roll.','If you reached Mirror Roll with a 3, you move 3 more squares and that square takes effect. Jetpack and TP arrivals have no roll to reflect.'],
  ['Z','Gamble','Next roll is reduced by 2.','The next other player to roll moves 2 fewer squares (never fewer than 1). Frozen players do not roll, so the penalty waits for whoever rolls next.'],
  ['W','Gamble','Swap places with any player.','Pick any other player still in the game and trade squares with them, or stay put. Squares are not triggered by a swap.'],
  ['F','Danger','Burns you.','HAZ'],
  ['B','Danger','Blows you up.','HAZ'],
  ['X','Safe','Nothing happens.','A plain, safe square.'],
  ['S','Corner','Start and respawn point.','The arrow shows which way you move. Landing here does nothing, and Jetpack cannot fly to a Start square.']
];
const HAZ = { // [Sets mode, Survival mode]
  F: ['You go back to your start corner.', `Survival: you lose ${HAZARD_DMG.F} HP and stay where you are. Each of your 3 lives has ${MAX_HP} HP; at 0 HP you lose a life and restart at your start corner with full HP.`],
  B: ['You go back to your start corner.', `Survival: you lose ${HAZARD_DMG.B} HP and stay where you are. Each of your 3 lives has ${MAX_HP} HP; at 0 HP you lose a life and restart at your start corner with full HP.`]
};
const glow = (c, on) => { B3.glow(c, on); document.querySelectorAll(`#board .tile[data-c="${c}"]`).forEach(t => t.classList.toggle('glow', on)); };
const use3D = () => document.documentElement.dataset.view === 'full' && B3.ok;
function log(p, text) { // move history, shown in the middle of the board
  if (!G) return;
  (G.log = G.log || []).push({ pid: p.id, color: p.color, glyph: glyph(p), name: p.name, text });
  if (G.log.length > 60) G.log.shift();
}
const $ = s => document.querySelector(s);
let G = null, picking = null, busy = false, message = '', lastRoll = 0;
const PIPS = [[], [5], [1,9], [1,5,9], [1,3,7,9], [1,3,5,7,9], [1,3,4,6,7,9]];
function rollDie() { // unbiased, from the OS random source
  const a = new Uint32Array(1), limit = Math.floor(2 ** 32 / 6) * 6;
  do crypto.getRandomValues(a); while (a[0] >= limit);
  return 1 + a[0] % 6;
}
let sid = 0; // bumps when the game is abandoned, so running turns stop
class Abort extends Error {}
const wait = ms => { const s = sid; return new Promise(r => setTimeout(r, ms)).then(() => { if (s !== sid) throw new Abort(); }); };
const flights = new Map(); // player id -> promise of the token's current flight
const settled = () => Promise.all([...flights.values(), B3.settled()]);
function fly(tok, pid, a, b) {
  const dx = b.left - a.left, dy = b.top - a.top, dist = Math.hypot(dx, dy);
  const ghost = tok.cloneNode(true);
  ghost.classList.remove('active');
  Object.assign(ghost.style, { position:'fixed', left:a.left + 'px', top:a.top + 'px', margin:'0', zIndex:1000, pointerEvents:'none', visibility:'visible' });
  document.body.append(ghost);
  const lift = Math.min(70, 18 + dist * 0.15);
  const anim = ghost.animate([
    { transform:'translate(0,0) scale(1)' },
    { transform:`translate(${dx/2}px,${dy/2 - lift}px) scale(1.4)`, offset:.5 },
    { transform:`translate(${dx}px,${dy}px) scale(1)` }
  ], { duration: S.anim === 'off' ? 1 : (dist < 150 ? 260 : Math.min(950, 380 + dist * .45)) / S.speed, easing:'ease-in-out' });
  const p = anim.finished.catch(() => {}).then(() => { ghost.remove(); flights.delete(pid); });
  flights.set(pid, p);
}
function bump(pos) {
  B3.bump(pos);
  const t = document.querySelectorAll('#board .tile')[pos];
  if (t) { t.classList.remove('bump'); void t.offsetWidth; t.classList.add('bump'); }
}
// 3D cube die. Rotation that brings each face to the front, as [rotateX, rotateY] degrees.
const FACE = { 1:[0,0], 6:[0,180], 3:[0,-90], 4:[0,90], 2:[-90,0], 5:[90,0] };
let dieAng = { x: 0, y: 0 };
const turn = (cur, f, spins) => f + 360 * (Math.ceil((cur - f) / 360) + spins); // lands on face f after `spins` extra turns
function makeDie() {
  const die = el('div', '', 'die3d'), tilt = el('div', '', 'tilt'), cube = el('div', '', 'cube');
  die.id = 'die';
  [1,2,3,4,5,6].forEach(n => cube.append(el('div', '', 'face f' + n)));
  cube.querySelectorAll('.face').forEach((f, k) => f.append(...[1,2,3,4,5,6,7,8,9].map(i => el('i', '', PIPS[k + 1].includes(i) ? 'on' : ''))));
  if (lastRoll) dieAng = { x: turn(dieAng.x, FACE[lastRoll][0], 0), y: turn(dieAng.y, FACE[lastRoll][1], 0) };
  cube.style.transform = `rotateX(${dieAng.x}deg) rotateY(${dieAng.y}deg)`;
  tilt.append(cube); die.append(tilt);
  return die;
}
// Shows whose turn it is. Nothing to confirm: it closes by itself (or on click) while the timer runs.
function announce() {
  shopBox.close();
  if (G.over) return;
  const p = current(), d = $('#dlg');
  const tok = el('span', glyph(p), 'tok big');
  tok.style.backgroundColor = p.color;
  const avatar = el('div', '', 'avatar');
  avatar.append(el('i', '', 'ring'), tok);
  const title = el('h3', `${p.name}'s turn`);
  d.className = 'turn';
  d.style.setProperty('--pc', p.color);
  d.replaceChildren(avatar, title);
  d.oncancel = null;
  d.onclick = () => d.close();
  d.showModal();
  Snd.play('turn');
  setTimeout(() => { if (title.isConnected && d.open) d.close(); }, 1500);
}

function el(tag, text, cls) { const e = document.createElement(tag); if (text) e.textContent = text; if (cls) e.className = cls; return e; }
function button(text, fn, off) { const b = el('button', text, 'wide'); b.onclick = fn; b.disabled = !!off; return b; }
function ask(title, options, snd = 'pop') { // options: [label, value]
  return new Promise(res => {
    const d = $('#dlg');
    d.className = ''; d.removeAttribute('style'); d.onclick = null;
    d.replaceChildren(el('h3', title), ...options.map(([l, v]) => button(l, () => { d.close(); res(v); })));
    d.oncancel = e => e.preventDefault();
    d.showModal();
    Snd.play(snd);
  });
}
function say(t) { message = t; render(); }

function tokEl(color, text, cls) { const t = el('span', text, 'tok ' + (cls || '')); t.style.backgroundColor = color; return t; }

function setup() {
  const p = $('#panel'), count = el('select'), mode = el('select'), money = el('input'), sets = el('input'), rows = el('div', '', 'seats');
  [2,3,4].forEach(n => count.add(new Option(n + ' players', n)));
  mode.add(new Option('Sets: most $ wins', 'sets'));
  mode.add(new Option('Survival: last alive wins', 'survival'));
  money.type = sets.type = 'number'; money.value = 3000; sets.value = 10;
  const seats = [0,1,2,3].map(i => ({ color: PALETTE[i][1], icon: '#', name: 'Player ' + (i + 1), start: 0, type: 'human' }));
  const vs = el('select'), level = el('select');
  [['local','Local (all human)'], ['vs','You vs CPU'], ['cpu','CPU only (watch)']].forEach(([v, t]) => vs.add(new Option(t, v)));
  [['easy','Easy'], ['normal','Normal'], ['hard','Hard']].forEach(([v, t]) => level.add(new Option(t, v)));
  level.value = 'normal';
  const defName = (s, i) => (s.type === 'human' ? 'Player ' : 'CPU ') + (i + 1);
  const applyPreset = () => {
    seats.forEach((s, i) => {
      const was = /^(Player|CPU) \d$/.test(s.name);
      s.type = vs.value === 'local' ? 'human' : vs.value === 'vs' && i === 0 ? 'human' : level.value;
      if (was) s.name = defName(s, i);
    });
    drawRows();
  };
  vs.onchange = level.onchange = applyPreset;
  const ui = [];
  const refresh = () => {
    const n = +count.value;
    ui.forEach((u, i) => {
      const s = seats[i], g = { id: i, icon: s.icon };
      u.prev.textContent = glyph(g); u.prev.style.backgroundColor = s.color; u.row.style.setProperty('--pc', s.color);
      u.sw.forEach(([b, c]) => {
        const taken = seats.some((o, k) => k < n && k !== i && o.color === c);
        b.disabled = taken; b.classList.toggle('sel', s.color === c);
      });
    });
  };
  const drawRows = () => {
    const n = +count.value, used = new Set();
    for (let i = 0; i < n; i++) { // no two players share a color
      if (used.has(seats[i].color)) seats[i].color = PALETTE.find(([, c]) => !used.has(c))[1];
      used.add(seats[i].color);
    }
    rows.replaceChildren(); ui.length = 0;
    for (let i = 0; i < n; i++) {
      const s = seats[i];
      const name = el('input', '', 'sname'), start = el('select', '', 'wide sstart'), icon = el('select', '', 'wide sicon'), type = el('select', '', 'wide stype');
      [['human','🧑 Human'], ['easy','🤖 CPU Easy'], ['normal','🤖 CPU Normal'], ['hard','🤖 CPU Hard']].forEach(([v, t]) => type.add(new Option(t, v)));
      type.value = s.type;
      type.onchange = () => { const was = /^(Player|CPU) \d$/.test(s.name); s.type = type.value; if (was) { s.name = defName(s, i); name.value = s.name; } };
      name.value = s.name; name.oninput = () => { s.name = name.value; };
      ['Top left','Top right','Bottom right','Bottom left'].forEach((t, k) => start.add(new Option(t + ' start', [0,15,23,38][k])));
      start.selectedIndex = n == 2 ? i * 2 : i; s.start = +start.value; start.onchange = () => { s.start = +start.value; };
      ICONS.forEach(ic => icon.add(new Option(ic === '#' ? '# Number' : ic + ' Icon', ic)));
      icon.value = s.icon; icon.onchange = () => { s.icon = icon.value; refresh(); };
      const swatches = el('div', '', 'swatches'), sw = [];
      PALETTE.forEach(([label, c]) => {
        const b = el('button', '', 'sw'); b.style.background = c; b.title = label; b.type = 'button';
        b.onclick = () => { s.color = c; refresh(); };
        swatches.append(b); sw.push([b, c]);
      });
      const prev = el('span', '', 'tok');
      const row = el('div', '', 'seat');
      ui.push({ prev, sw, row });
      prev.classList.add('prev');
      row.append(prev, name, start, swatches, icon, type);
      rows.append(row);
    }
    refresh();
  };
  count.onchange = drawRows; drawRows();
  const field = (label, input) => { const l = el('label', label); l.append(input); return l; };
  const seg = (sel, labels, tips) => {
    const d = el('div', '', 'seg'), mark = () => [...d.children].forEach((b, i) => b.classList.toggle('on', sel.options[i].value === sel.value));
    labels.forEach((t, i) => { const b = el('button', t); b.type = 'button'; if (tips) b.title = tips[i]; b.onclick = () => { sel.value = sel.options[i].value; sel.dispatchEvent(new Event('change')); mark(); }; d.append(b); });
    mark(); return d;
  };
  const setsField = field('Sets', sets);
  const syncMode = () => setsField.classList.toggle('dim', mode.value !== 'sets');
  mode.addEventListener('change', syncMode); syncMode();
  const opts = el('div', '', 'opts');
  opts.append(field('Players', seg(count, ['2', '3', '4'])), field('Game mode', seg(mode, ['💰 Sets', '❤ Survival'], ['Sets: most $ wins', 'Survival: last alive wins'])),
    field('Opponents', vs), field('CPU level', level), field('Cash ($)', money), setsField, field('Map', mapPick));
  const hero = el('div', '', 'hero'), ttl = el('div');
  ttl.append(el('h1', 'Mega Pointer'), el('p', 'Roll · Risk · Outsmart', 'tagline'));
  hero.append(el('span', '🎲', 'hi hi-a'), ttl, el('span', '💣', 'hi hi-b'));
  if (!$('#menufx')) { const fx = el('div', '', ''); fx.id = 'menufx'; ['🎲','💣','🔫','🔥','🚀','🧊','💰','❤'].forEach((e, i) => { const sp = el('span', e); sp.style.cssText = `left:${6 + i * 12}%;--d:${14 + (i * 5) % 9}s;--w:${(i * 37) % 11 * -1.4}s;font-size:${22 + (i * 7) % 20}px`; fx.append(sp); }); document.body.prepend(fx); }
  document.body.classList.add('menu');
  p.replaceChildren(hero, opts, rows,
    button('▶  START GAME', async e => {
      const n = +count.value;
      e.currentTarget.disabled = true;
      window.MPNet?.leave?.(); // offline game: everyone shares this PC, so no seat is locked
      G = { mode: mode.value, sets: Math.max(1, +sets.value || 1), set: 1, turn: 0, over: false,
        players: seats.slice(0, n).map((s, i) => ({ id:i, name:s.name.trim() || 'Player ' + (i+1), color:s.color, icon:s.icon, start:s.start, pos:s.start,
          ai:s.type === 'human' ? null : s.type, money:Math.max(0, +money.value || 0), lives:3, bullets:0, frozen:0, out:false, risk:null, bonus:0, snipes:0, phase:false, again:false, hp:MAX_HP })) };
      lastRoll = 0;
      [moneyShown, hpShown].forEach(o => Object.keys(o).forEach(k => delete o[k]));
      newMap(G.mode);
      message = G.players[0].name + ' goes first.';
      await showLoading();
      document.body.classList.remove('menu');
      act(startTurn);
    }));
  drawBoard();
}

// Short loading screen shown when a game starts
async function showLoading() {
  if (!S.loading) return;
  Snd.play('load');
  const L = $('#loading');
  const tips = ['Shuffling the power-ups…', 'Arming the bombs…', 'Lighting the fires…', 'Warming up the dice…', 'Placing the pointers…'];
  const tip = $('#loading .tip');
  L.hidden = false; L.classList.remove('out'); void L.offsetWidth; L.classList.add('on');
  for (let i = 0; i < tips.length; i++) { tip.textContent = tips[i]; Snd.play('tick'); await wait(380); }
  L.classList.add('out');
  await wait(350);
  L.classList.remove('on', 'out'); L.hidden = true;
}

const DEAL = { grav:['🌀','#a855f7'], flip:['🔄','#22c55e'], jet:['🚀','#f97316'], ice:['🧊','#38bdf8'], big:['💰','#eab308'], snipe:['🎯','#ef4444'], ammo:['🔫','#94a3b8'], life:['❤️','#ec4899'] };
const shopBox = el('dialog'); shopBox.id = 'shop'; document.body.append(shopBox);
shopBox.onclick = e => { if (e.target === shopBox) shopBox.close(); }; // click outside to leave
function drawShop() {
  const me = G && !G.over && current();
  if (!me) return shopBox.close();
  const head = el('header'), purse = el('div', '', 'purse');
  purse.append(el('small', `${me.name}'s cash`), el('b', '$' + me.money));
  head.append(el('h3', '✨ Power-up Shop'), purse);
  const grid = el('div', '', 'deals');
  POWERS.forEach((w, k) => {
    if (!inMode(w)) return;
    const can = !busy && !locked() && me.money >= w.cost && usable(me, w);
    const card = el('button', '', 'deal'), [icon, glowColor] = DEAL[w.id];
    card.disabled = !can;
    card.dataset.id = w.id;
    card.style.setProperty('--c', glowColor);
    card.style.animationDelay = k * 60 + 'ms';
    card.onclick = () => { shopBox.close(); buy(w); };
    let note = G.mode === 'sets' && w.id === 'snipe' ? 'They go back to their start.' : MORE[w.id];
    if (w.id === 'snipe') note += ` ${2 - me.snipes} of 2 uses left.`;
    if (me.money < w.cost) note = `You need $${w.cost - me.money} more.`;
    else if (locked()) note = 'Wait for your turn.';
    else if (G.mode === 'sets') note += ' Ends your turn.';
    card.append(el('span', icon, 'dicon'), el('strong', w.name), el('span', w.text), el('small', note), el('b', '$' + w.cost, 'price'));
    grid.append(card);
  });
  const close = el('button', 'Close shop', 'shopclose');
  close.onclick = () => shopBox.close();
  shopBox.replaceChildren(head, grid, close);
}
function openShop() { drawShop(); if (!shopBox.open) { shopBox.showModal(); Snd.play('coin'); } }
function drawBoard() {
  placeCenter();
  if (shopBox.open && !shopBox.matches(':hover')) drawShop();
  const board = $('#board');
  const before = new Map();
  board.querySelectorAll('.tok[data-pid]').forEach(t => { if (!flights.has(+t.dataset.pid)) before.set(+t.dataset.pid, t.getBoundingClientRect()); });
  board.querySelectorAll('.tile').forEach(t => t.remove());
  if (use3D()) { B3.setLog(G ? G.log || [] : []); B3.sync(G, G && current(), picking && picking.ok, i => { const done = picking.done; picking = null; done(i); }); }
  [...MAP].forEach((c, i) => {
    if (use3D()) return;
    const [row, col] = cellOf(i);
    const t = el('div', '', 'tile');
    t.dataset.c = c;
    t.style.gridArea = `${row} / ${col}`;
    const ic = el('b', INFO[c][0], 'ic ic-' + c);
    ic.style.animationDelay = `-${(performance.now() / 1000 + i * 0.41).toFixed(2)}s`; // keeps phase across redraws
    t.append(ic, el('span', INFO[c][1]));
    // Start arrows point the way you move: right, down, left, up (clockwise from top left)
    const [nextRow, nextCol] = cellOf((i + 1) % MAP.length);
    if (c === 'S') ic.style.rotate = `${Math.atan2(nextRow - row, nextCol - col)}rad`;
    const here = el('div');
    G?.players.filter(p => !p.out && p.pos === i).forEach(p => {
      const tk = tokEl(p.color, glyph(p), p === current() ? 'active' : '');
      tk.dataset.pid = p.id;
      here.append(tk);
      if (p === current()) t.classList.add('turn');
    });
    t.append(here);
    if (picking?.ok(i)) { t.classList.add('pick'); t.onclick = () => { const done = picking.done; picking = null; done(i); }; }
    board.append(t);
  });
  board.querySelectorAll('.tok[data-pid]').forEach(tk => {
    const pid = +tk.dataset.pid, a = before.get(pid);
    if (a) { const b = tk.getBoundingClientRect(); if (Math.hypot(b.left - a.left, b.top - a.top) > 2) fly(tk, pid, a, b); }
    if (flights.has(pid)) { tk.style.visibility = 'hidden'; flights.get(pid).then(() => { tk.style.visibility = ''; }); }
  });
  const top = el('div', '', 'rollrow');
  top.append(el('h2', message || 'Mega Pointer'));
  if (G && G.sabo && !G.over) { const chip = el('div', '💀 Next roll −2', 'sabchip'); chip.title = 'The next other player to roll moves 2 fewer squares'; top.append(chip); }
  const parts = [top];
  if (!use3D() && G && G.log && G.log.length) {
    const hist = el('div', '', 'history');
    G.log.slice(-8).reverse().forEach((r, i) => {
      const row = el('div', '', 'hrow' + (i === 0 ? ' new' : '')), dot = tokEl(r.color, r.glyph, 'mini');
      row.append(dot, el('b', r.name), el('span', r.text));
      hist.append(row);
    });
    parts.push(el('h3', 'Move history', 'gh'), hist);
  }
  if (S.guide) {
    const guide = el('div', '', 'powers guide');
    GUIDE.filter(([c]) => MAP.includes(c)).forEach(([c, tag, text, more]) => {
      if (more === 'HAZ') more = HAZ[c][G && G.mode === 'sets' ? 0 : 1];
      const g = el('div', '', 'power gcard');
      g.tabIndex = 0;
      g.onmouseenter = g.onfocus = () => glow(c, true);
      g.onmouseleave = g.onblur = () => glow(c, false);
      g.append(el('span', `${INFO[c][0]} ${INFO[c][1] || 'Empty'}`, 'ptitle g-' + c), el('span', text, 'ptext'), el('b', tag), el('span', more, 'more'));
      guide.append(g);
    });
    const tilesec = el('section', '', 'sec tilesec');
    tilesec.append(el('h3', 'Tile Info', 'gh'), guide);
    parts.push(tilesec);
  }
  if (G && !G.over) {
    const open = el('button', '', 'shopbtn');
    open.append(el('span', '🛒', 'cart'), el('b', 'Shop'), el('small', 'Power-ups'));
    open.onclick = openShop;
    parts.push(open);
  }
  $('#center').replaceChildren(...parts);
}
function pickSquare(ok, kind) {
  const me = current();
  if (me.ai) return wait(700).then(() => aiPick(me, ok, kind));
  return new Promise(done => { picking = { ok, done }; drawBoard(); });
}

// Gravity Well: rivals 1 to 3 squares away, either direction along the ring
const gap = (a, b) => (b.pos - a.pos + MAP.length) % MAP.length;
const inPull = me => targets(me).filter(p => { const d = gap(me, p); return d && Math.min(d, MAP.length - d) <= 3; });
// Tile Flip: what each kind of square turns into (Start, TP and Gamble squares cannot be flipped)
const flipTo = c => 'BF'.includes(c) ? 'R' : 'UCRPMJ'.includes(c) ? 'X' : c === 'X' ? 'F' : null;
const flippable = me => [1, -1].map(d => (me.pos + d + MAP.length) % MAP.length).filter(i => flipTo(MAP[i]) && !(G.flips || []).some(f => f.i === i));
const setSquare = (i, c) => { MAP = MAP.slice(0, i) + c + MAP.slice(i + 1); B3.remap?.(); };

async function pull(me) {
  const list = inPull(me);
  const v = me.ai ? aiTarget(me, list, 'grav') : await ask('Pull which player?', list.map(p => [p.name, p]));
  const d = gap(me, v);
  v.pos = (v.pos + (d <= 3 ? -1 : 1) + MAP.length) % MAP.length;
  const c = MAP[v.pos];
  message = `${me.name} pulled ${v.name} one step closer.`; log(me, `pulled ${v.name} with a Gravity Well 🌀`);
  drawBoard(); await settled();
  if (c !== 'B' && c !== 'F') return;
  if (v.phase) { v.phase = false; log(v, 'phased through the hazard 👻'); return; }
  Snd.play(c === 'B' ? 'bomb' : 'fire');
  await Promise.all([B3.fx(c, v.id), wait(450)]);
  if (G.mode === 'survival') {
    v.hp = Math.max(0, (v.hp ?? MAX_HP) - HAZARD_DMG[c]);
    log(v, `took −${HAZARD_DMG[c]} HP from the pull`);
    if (v.hp > 0) B3.uncharr?.(v.id); else kill(v, me);
  } else kill(v, me);
}

async function flipTile(me) {
  const list = flippable(me), name = i => INFO[MAP[i]][1] || 'Safe square';
  const i = me.ai ? list[0] : await ask('Flip which square?', list.map(i => [`${gap(me, { pos: i }) === 1 ? 'Ahead' : 'Behind'}: ${name(i)}`, i]));
  const was = MAP[i], now = flipTo(was);
  // two rounds, counted in turns so it still ends if the buyer is knocked out
  (G.flips ||= []).push({ i, was, left: 2 * G.players.filter(p => !p.out).length });
  setSquare(i, now);
  message = `${me.name} flipped square ${i + 1} for two turns.`; log(me, `flipped square ${i + 1} 🔄`);
  drawBoard();
}

const current = () => G.players[G.turn];
let mySeatId = () => null; // net.js sets this online; null means everyone shares this PC
const locked = () => mySeatId() !== null && current().id !== mySeatId();
const targets = me => G.players.filter(p => p !== me && !p.out && !p.frozen);

function kill(v, by) {
  if (v.out || v.frozen) return false;
  Snd.play('die');
  if (by && by.risk === v.id) { by.money = by.money * 2 + by.bonus; by.bonus = 0; by.risk = null; log(by, 'doubled their cash! 💰'); }
  if (by && v.risk === by.id) { v.money = 0; v.risk = null; log(v, 'lost all their cash to the double risk 💸'); } // losing double can't go below 0
  if (G.mode === 'survival') v.lives--;
  if (G.mode === 'survival' && v.lives <= 0) {
    v.out = true; v.hp = 0; log(v, 'is out of the game ☠');
    G.players.forEach(p => { if (p.risk === v.id) p.risk = null; });
  } else { v.pos = v.start; v.hp = MAX_HP; } // a new life starts with full HP
  const alive = G.players.filter(p => !p.out);
  if (alive.length === 1) { G.over = true; message = alive[0].name + ' wins!'; log(alive[0], 'wins the game! 🏆'); }
  return true;
}

async function freePower(me) {
  const list = POWERS.filter(w => usable(me, w));
  await use(me, me.ai ? aiFreePower(me, list) : await ask('Jackpot! Pick a free power-up', list.map(w => [w.name, w.id])));
}
function usable(me, w) {
  if (!inMode(w)) return false;
  if (w.id === 'snipe' && me.snipes >= 2) return false;
  if (w.id === 'snipe' || w.id === 'ice') return targets(me).length > 0;
  if (w.id === 'grav') return inPull(me).length > 0;
  if (w.id === 'flip') return flippable(me).length > 0;
  return true;
}
async function use(me, id) {
  if (id === 'snipe') me.snipes++;
  if (id === 'ammo') { me.bullets++; Snd.play('bullet'); }
  if (id === 'life') me.lives++;
  if (id === 'big') me.bonus += 500;
  if (id === 'snipe' || id === 'ice') {
    const v = me.ai ? aiTarget(me, targets(me), id) : await ask('Choose a player', targets(me).map(p => [p.name, p]));
    if (id === 'ice') { v.frozen = 3; Snd.play('freeze'); message = `${me.name} froze ${v.name} for 3 turns.`; log(me, `froze ${v.name} for 3 turns ❄️`); }
    else { Snd.play('shoot'); kill(v, me); message = `${me.name} took out ${v.name}.`; log(me, `took out ${v.name} 🎯`); }
  }
  if (id === 'grav') await pull(me);
  if (id === 'flip') await flipTile(me);
  if (id === 'jet') {
    message = 'Click a square to fly to.';
    me.pos = await pickSquare(i => MAP[i] !== 'S' && MAP[i] !== 'J', 'jet');
    log(me, `flew to square ${me.pos + 1} 🚀`);
    Snd.play('teleport');
    await land(me);
  }
}

async function land(me, n = 0, depth = 0) { // n = squares of the roll that brought you here (0 for Jetpack), depth = Mirror Roll chain
  const c = MAP[me.pos];
  drawBoard();
  await settled();
  bump(me.pos);
  Snd.play('land');
  if (me.phase && c !== 'P') { // Phase Walk: this square has no effect on you
    me.phase = false;
    const what = INFO[c][1] || 'a plain square';
    Snd.play('phase'); B3.fx('P', me.id);
    log(me, `phased through ${what} 👻`); message = `${me.name} phased through ${what}. It had no effect.`;
    drawBoard(); await wait(600);
    return;
  }
  if (c === 'B' || c === 'F') {
    Snd.play(c === 'B' ? 'bomb' : 'fire');
    await Promise.all([B3.fx(c, me.id), wait(450)]); // blow up / burn the pawn
    if (G.mode === 'survival') { // Survival: the hit costs HP; only at 0 HP does a life die
      const dmg = HAZARD_DMG[c];
      me.hp = Math.max(0, (me.hp ?? MAX_HP) - dmg);
      if (me.hp > 0) {
        log(me, `${c === 'B' ? 'was hit by a bomb 💥' : 'was burned by fire 🔥'} −${dmg} HP (${me.hp} left)`);
        message = `${me.name} lost ${dmg} HP to ${c === 'B' ? 'a bomb' : 'fire'}. ${me.hp} HP left.`;
        B3.uncharr?.(me.id);
      } else {
        const dead = kill(me);
        if (dead) log(me, `${c === 'B' ? 'was blown up by a bomb 💥' : 'burned in the fire 🔥'} −${dmg} HP and lost a life`);
        if (dead && !G.over) message = `${me.name} ran out of HP and lost a life.`;
      }
    } else {
      const dead = kill(me);
      if (dead) log(me, c === 'B' ? 'was blown up by a bomb 💥' : 'burned in the fire 🔥');
      if (dead && !G.over) message = `${me.name} was killed by ${c === 'B' ? 'a bomb' : 'fire'}.`;
    }
    drawBoard(); await settled();
  } else if (c === 'U') { me.bullets++; Snd.play('bullet'); B3.fx('U', me.id); log(me, 'picked up a bullet 🔫'); message = me.name + ' picked up a bullet.'; }
  else if (c === 'C') { me.money += 200; Snd.play('coin'); B3.fx('C', me.id); log(me, 'collected $200 💰'); message = me.name + ' collected $200.'; }
  else if (c === 'T') {
    message = 'Click another TP to teleport.';
    const from = me.pos;
    await B3.fx('Tout', me.id); // spin and vanish
    me.pos = await pickSquare(i => MAP[i] === 'T' && i !== from, 'tp');
    message = me.name + ' teleported.';
    log(me, `teleported to square ${me.pos + 1} 🌀`);
    Snd.play('teleport');
    drawBoard(); await settled(); bump(me.pos);
  } else if (c === 'J') { Snd.play('jackpot'); log(me, 'hit the BPU Jackpot 🎁'); await B3.fx('J', me.id); await freePower(me); }
  else if (c === 'D') {
    const rivals = G.players.filter(p => p !== me && !p.out);
    Snd.play('risk');
    await B3.fx('D', me.id);
    const n = me.ai ? rivals.find(p => aiRisk(me, p))?.id ?? null
      : await ask('Double risk against who?', [...rivals.map(p => [p.name, p.id]), ['No risk', null]]);
    if (me.ai) { message = `${me.name} ${n !== null ? 'goes for a double risk against ' + G.players[n].name : 'plays it safe'}.`; drawBoard(); await wait(900); }
    if (n !== null) { me.risk = n; log(me, `double risk against ${G.players[n].name} 🎲`); } else log(me, 'played it safe (no risk)');
  } else if (c === 'R') {
    me.again = true; Snd.play('turbo');
    log(me, 'hit Turbo Roll ⚡ and rolls again'); message = `${me.name} hit Turbo Roll and gets an extra roll!`;
    await B3.fx('R', me.id);
  } else if (c === 'P') {
    me.phase = true; Snd.play('phase');
    log(me, 'hit Phase Walk 👻 (next square has no effect)'); message = `${me.name} hit Phase Walk. Their next square will have no effect.`;
    await B3.fx('P', me.id);
  } else if (c === 'M') {
    Snd.play('mirror');
    if (n > 0 && depth < 3) {
      log(me, `hit Mirror Roll 🔁 and moves ${n} more`); message = `${me.name} hit Mirror Roll and moves ${n} more.`;
      await B3.fx('M', me.id);
      await hop(me, n);
      await land(me, n, depth + 1);
    } else { log(me, 'hit Mirror Roll 🔁 but there was no roll to reflect'); message = `${me.name} hit Mirror Roll, but there was no roll to reflect.`; await B3.fx('M', me.id); }
  } else if (c === 'Z') {
    G.sabo = { by: me.id }; Snd.play('sabo');
    log(me, 'sabotaged the next roll 💀'); message = `${me.name} sabotaged the die! The next player's roll is reduced by 2.`;
    await B3.fx('Z', me.id);
  } else if (c === 'W') {
    const others = G.players.filter(p => p !== me && !p.out);
    Snd.play('swap');
    await B3.fx('W', me.id);
    if (!others.length) log(me, 'hit Swap Places 🔀 but nobody is left to swap with');
    else {
      const v = me.ai ? aiSwap(me, others) : await ask('Swap places with who?', [...others.map(p => [p.name, p]), ['Stay here', null]]);
      if (me.ai) { message = `${me.name} ${v ? 'swaps places with ' + v.name : 'stays put'}.`; drawBoard(); await wait(900); }
      if (v) {
        [me.pos, v.pos] = [v.pos, me.pos];
        Snd.play('teleport');
        log(me, `swapped places with ${v.name} 🔀`); message = `${me.name} swapped places with ${v.name}.`;
        drawBoard(); await settled(); bump(me.pos); bump(v.pos);
      } else log(me, 'kept their place on Swap Places');
    }
  } else B3.fx(c, me.id);
}

function inFront(me) {
  return targets(me).filter(p => SIDES.some(([a, b]) => {
    const spot = x => x === 0 && b === 46 ? 46 : x;
    const m = spot(me.pos), t = spot(p.pos);
    return m >= a && m <= b && t >= a && t <= b && t !== m; // ahead or behind
  }));
}

// One shot: show the bullet flying first (guests see it too, through G.shot), then apply the hit
async function shoot(me, v) {
  me.bullets--;
  G.shot = { id: Date.now(), from: me.pos, to: v.pos };
  message = `${me.name} shoots ${v.name}!`;
  Snd.play('shoot');
  render();
  if (S.anim !== 'off') await wait(550);
  kill(v, me);
  log(me, `shot ${v.name} 🔫`);
}
let shownShot;
function showShot() {
  const s = G && G.shot;
  if (!s || s.id === shownShot) return;
  shownShot = s.id;
  if (S.anim === 'off') return;
  if (use3D()) return B3.shot(s.from, s.to);
  requestAnimationFrame(() => {
    const tiles = $('#board').querySelectorAll('.tile');
    if (!tiles[s.from] || !tiles[s.to]) return;
    const mid = t => { const r = t.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
    const [x1, y1] = mid(tiles[s.from]), [x2, y2] = mid(tiles[s.to]), angle = Math.atan2(y2 - y1, x2 - x1);
    const at = (x, y) => `translate(${x}px,${y}px) rotate(${angle}rad)`;
    const bullet = el('i', '', 'shot'), hit = el('i', '💥', 'shothit');
    document.body.append(bullet);
    bullet.animate([{ transform: at(x1, y1) }, { transform: at(x2, y2) }], { duration: 450, easing: 'ease-in' }).onfinish = () => {
      bullet.remove();
      hit.style.left = x2 + 'px'; hit.style.top = y2 + 'px';
      document.body.append(hit);
      setTimeout(() => hit.remove(), 500);
    };
  });
}

function nextTurn() {
  while (!G.over) {
    G.turn = (G.turn + 1) % G.players.length;
    G.flips = (G.flips || []).filter(f => { if (--f.left > 0) return true; setSquare(f.i, f.was); return false; });
    if (G.turn === 0) G.set++;
    if (G.mode === 'sets' && G.set > G.sets) {
      const best = Math.max(...G.players.map(p => p.money));
      G.over = true;
      message = 'Winner: ' + G.players.filter(p => p.money === best).map(p => p.name).join(' and ');
      return;
    }
    const p = current();
    if (p.out) continue;
    if (p.frozen) { p.frozen--; log(p, 'is frozen and skips the turn ❄️'); continue; }
    return;
  }
}

// Hands over to the next player, unless the current one earned an extra roll (Turbo Roll)
function advance() {
  const p = current();
  if (p.again && !p.out && !G.over) { p.again = false; log(p, 'rolls again ⚡'); message = `${p.name} rolls again!`; return; }
  p.again = false;
  nextTurn();
}

// Runs one action at a time, then redraws
async function act(fn) {
  if (busy) return;
  busy = true;
  const s = sid;
  render();
  try { await fn(); } catch (e) { if (!(e instanceof Abort)) throw e; }
  if (s !== sid) return; // game was abandoned meanwhile
  busy = false;
  render();
}

let thrownId = null;
const throwTime = () => S.anim === 'full' ? 3000 : 1100;
// Plays once per roll, on every screen (online guests get G.throw with the game state)
function showThrow() {
  const t = G && G.throw;
  if (!t || t.id === thrownId) return;
  thrownId = t.id;
  shopBox.close();
  $('#throw')?.remove();
  const full = S.anim === 'full', land = full ? 1500 : 0;
  const thud = () => { if (full) [.2, .6, 1].forEach(at => setTimeout(() => Snd.play('diceLand'), land * at)); else Snd.play('diceLand'); };
  if (document.documentElement.dataset.view === 'off') { // Flat view: nothing over the board, the die rolls beside the Roll button
    const die = $('#die'), cube = $('#die .cube'), [fx, fy] = FACE[t.n];
    if (cube) {
      const from = cube.style.transform, to = `rotateX(${turn(dieAng.x, fx, 4)}deg) rotateY(${turn(dieAng.y, fy, 3)}deg)`;
      cube.style.transform = to;
      if (full) {
        cube.animate([{ transform: from }, { transform: to }], { duration: land, easing: 'cubic-bezier(.15,.6,.3,1)' });
        die.classList.add('rolling'); setTimeout(() => die.classList.remove('rolling'), 1100);
      }
    }
    thud();
    return;
  }
  const box = el('div'), res = el('div', '', 'result'), r = (use3D() && $('#gl') || $('#board')).getBoundingClientRect();
  box.id = 'throw';
  box.style.setProperty('--pc', t.color);
  Object.assign(box.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' });
  document.body.append(box);
  if (!(use3D() && B3.throwDie(t.n, land))) { // flat views: a CSS die over the board
    const die = makeDie(), mover = el('div', '', 'mover');
    die.removeAttribute('id');
    const cube = die.querySelector('.cube'), [fx, fy] = FACE[t.n];
    const end = `rotateX(${fx + 1440}deg) rotateY(${fy + 1080}deg)`;
    cube.style.transform = end;
    mover.append(die); box.append(mover);
    if (full) {
      cube.animate([{ transform: 'rotateX(0deg) rotateY(0deg)' }, { transform: end }], { duration: land, easing: 'cubic-bezier(.15,.6,.3,1)' });
      mover.animate([
        { transform: 'translate(300px,-160px) scale(2.4)', offset: 0 },
        { transform: 'translate(110px,40px) scale(1.5)', offset: .2 },
        { transform: 'translate(40px,-60px) scale(2)', offset: .4 },
        { transform: 'translate(-30px,20px) scale(1.5)', offset: .6 },
        { transform: 'translate(-10px,-18px) scale(1.7)', offset: .8 },
        { transform: 'translate(0,0) scale(1.6)', offset: 1 }
      ], { duration: land, easing: 'ease-in-out' });
    }
  }
  thud();
  setTimeout(() => { // the result only exists once the die has stopped
    res.append(el('b', String(t.n)), el('span', `${t.name} rolled ${t.n}`), el('small', t.sab ? `💀 Sabotaged −2: moves ${t.steps}. Lands on ${t.to}` : `Lands on ${t.to}`));
    box.append(res);
  }, land);
  setTimeout(() => box.remove(), throwTime());
}
async function hop(me, n) { // walks the token n squares forward, one hop at a time
  for (let i = 0; i < n; i++) {
    me.pos = (me.pos + 1) % MAP.length;
    Snd.play('hop', i);
    drawBoard();
    await settled();
    await wait(30);
  }
  await wait(250);
}
async function doRoll() {
  shopBox.close();
  const me = current(), raw = rollDie();
  let n = raw, sab = false;
  if (G.sabo && G.sabo.by !== me.id) { sab = true; n = Math.max(1, raw - 2); G.sabo = null; } // Sabotage Die: the next other player to roll moves 2 fewer
  G.throw = { id: Date.now(), n: raw, steps: n, sab, name: me.name, color: me.color, to: INFO[MAP[(me.pos + n) % MAP.length]][1] || 'an empty square' };
  delete G.last;
  render();
  await wait(throwTime());
  G.last = { name: me.name, n: raw };
  lastRoll = raw;
  dieAng = { x: FACE[raw][0], y: FACE[raw][1] };
  message = sab ? `${me.name} rolled ${raw}, but the die was sabotaged: moves ${n}.` : `${me.name} rolled ${raw}.`;
  log(me, sab ? `rolled a ${raw} 🎲 but was sabotaged 💀 and moves ${n}` : `rolled a ${raw} 🎲`);
  if (sab) Snd.play('sabo');
  render();
  await hop(me, n); // square by square
  await land(me, n);
}
// Ends the current turn and hands over to the next player (a person gets the popup, a computer plays on its own)
async function finishTurn() {
  if (G.over) return;
  drawBoard(); await wait(900); advance(); await startTurn();
}
// Turn timer: counts down while a person is waiting to act; at zero the dice roll by themselves and the turn ends.
let turnLeft = 0, timerOn = false, lastTick = performance.now();
const fmtTime = t => `${Math.floor(Math.max(0, t) / 60)}:${String(Math.ceil(Math.max(0, t)) % 60).padStart(2, '0')}`.replace(/^(\d):60$/, (m, a) => `${+a + 1}:00`);
function startTimer() { turnLeft = +S.timer; timerOn = turnLeft > 0; lastTick = performance.now(); showTimer(); }
function showTimer() {
  const box = $('#turntimer');
  if (!box) return;
  const frac = Math.max(0, turnLeft / (+S.timer || 1));
  box.querySelector('.tt').textContent = fmtTime(turnLeft);
  const bar = box.querySelector('.tbar i');
  bar.style.width = frac * 100 + '%';
  box.classList.toggle('warn', turnLeft <= 20 && turnLeft > 10);
  box.classList.toggle('danger', turnLeft <= 10);
}
setInterval(() => {
  const now = performance.now(), dt = (now - lastTick) / 1000;
  lastTick = now;
  if (!G || G.over || !timerOn || busy || !(+S.timer)) return; // paused while something is happening
  const before = Math.ceil(turnLeft);
  turnLeft -= dt;
  if (turnLeft <= 5 && Math.ceil(turnLeft) !== before && turnLeft > 0) Snd.play('tick');
  showTimer();
  if (turnLeft <= 0) {
    timerOn = false;
    message = `Time's up! Rolling for ${current().name}.`;
    log(current(), 'ran out of time ⏱');
    Snd.play('die');
    roll();
  }
}, 200);

async function startTurn() {
  while (!G.over) {
    const p = current();
    timerOn = false;
    if (!p.ai) { startTimer(); announce(); return; }
    await cpuTurn(p);
    if (G.over) return;
    drawBoard(); await wait(900); advance();
  }
}
const roll = () => act(async () => { await doRoll(); await finishTurn(); });

// HP line: remembers the last change so the animation carries on when the cards are redrawn
const hpShown = {};
function hpLine(q, line, fill) {
  const hp = q.out ? 0 : Math.max(0, Math.min(MAX_HP, q.hp ?? MAX_HP)), now = performance.now();
  let h = hpShown[q.id] ||= { hp, lives: q.lives, from: hp, t: -1e9 };
  if (h.hp !== hp || h.lives !== q.lives) h = hpShown[q.id] = { hp, lives: q.lives, from: h.hp, t: q.lives < h.lives || hp < h.hp ? now : -1e9, died: q.lives < h.lives };
  line.classList.add('hpline');
  line.title = `HP ${hp}/${MAX_HP}. At 0 HP you lose a life.`;
  fill.style.width = hp + '%';
  const age = now - h.t;
  if (age < 1200 && S.anim !== 'off') {
    const trail = el('s');
    for (const [e, name] of [[fill, 'hpfall'], [trail, 'hptrail']]) {
      e.style.setProperty('--from', h.from + '%'); e.style.setProperty('--to', hp + '%');
      e.style.animation = `${h.died ? 'hpdie' : name} 1.2s ${-age}ms both`;
    }
    line.style.animation = `hpshake .4s ${-age}ms`;
    line.append(trail);
  }
  line.append(fill, el('span', `${hp} HP`));
}
const moneyShown = {}; // what each card currently displays, so changes count up/down smoothly
function playerCard(q, now) {
  const card = el('div', '', 'card' + (now ? ' now' : '') + (q.out ? ' out' : ''));
  card.style.setProperty('--pc', q.color);
  card.dataset.seat = q.id;
  if (window.Voice?.speaking(q.id)) card.classList.add('talking'); // glowing mic while this player is talking (voice chat)
  const head = el('div', '', 'who');
  head.append(el('b', `${q.icon === '#' ? q.id + 1 + '.' : q.icon} ${q.name}${q.ai ? ' 🤖' : ''}`));
  if (now) head.append(el('span', 'Playing', 'badge'));
  head.append(el('span', '🎤', 'vmic'));
  const money = el('div', '', 'money');
  const icon = tokEl(q.color, glyph(q), 'mini');
  icon.title = q.name;
  const amt = el('b');
  const from = moneyShown[q.id] ?? q.money;
  amt.textContent = '$' + Math.round(from);
  if (from !== q.money) {
    card.classList.add(q.money > from ? 'up' : 'down');
    const t0 = performance.now(), v0 = from, dur = S.anim === 'off' ? 1 : 700;
    const step = t => {
      const u = Math.min(1, (t - t0) / dur), v = v0 + (q.money - v0) * (1 - Math.pow(1 - u, 3));
      moneyShown[q.id] = v;
      if (amt.isConnected) amt.textContent = '$' + Math.round(v);
      if (u < 1 && amt.isConnected) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  } else moneyShown[q.id] = q.money;
  money.append(amt, icon);
  const wealth = el('div', '', 'wealth'), fill = el('i');
  if (G.mode === 'survival') hpLine(q, wealth, fill);
  else {
    const rich = Math.max(1, ...G.players.map(p => p.money));
    fill.style.width = Math.min(100, q.money / rich * 100) + '%';
    wealth.append(fill); wealth.title = 'Share of the richest player\'s cash';
  }
  card.append(head, money, wealth);
  if (G.mode === 'survival') {
    const h = el('div', '', 'hearts');
    if (q.lives > 0) {
      for (let i = 0; i < Math.min(q.lives, 5); i++) { const hs = el('span', '❤️'); hs.style.animationDelay = i * .12 + 's'; h.append(hs); }
      if (q.lives > 5) h.append(el('small', `+${q.lives - 5}`));
    } else h.append(el('small', 'No lives left'));
    card.append(h);
  }
  const tags = [[`📍 ${INFO[MAP[q.pos]][1] || 'Empty'}`, 'Square it stands on']];
  if (G.mode === 'survival') tags.unshift([`🔫 ${q.bullets}`, 'Bullets']);
  if (q.frozen) tags.push([`❄️ Frozen ${q.frozen}`, 'Turns left frozen']);
  if (q.phase) tags.push(['👻 Phased', 'Their next square has no effect']);
  if (q.risk !== null) tags.push([`🎲 vs ${G.players[q.risk].name}`, 'Double risk']);
  if (q.out) tags.push(['Out', 'Out of the game']);
  const row = el('div', '', 'tags');
  tags.forEach(([t, tip]) => { const sp = el('span', t); sp.title = tip; row.append(sp); });
  card.append(row);
  return card;
}

function toMenu() { window.MPNet?.leave?.(); shopBox.close(); $('#throw')?.remove(); timerOn = false; sid++; busy = false; G = null; picking = null; message = ''; setup(); }

// Buys and uses a power-up. Returns true when that ends the turn (Sets mode, or flying, which replaces the roll).
async function doBuy(w) {
  const me = current();
  Snd.play('coin');
  me.money -= w.cost;
  message = `${me.name} bought ${w.name}.`;
  log(me, `bought “${w.name}” 💸`);
  await use(me, w.id);
  return (G.mode === 'sets' || w.id === 'jet') && !G.over;
}
const shootNow = () => act(async () => {
    const me = current();
    const v = await ask('Shoot who?', [...inFront(me).map(q => [q.name, q]), ['Cancel', null]]);
    if (v) await shoot(me, v);
});
const buy = w => act(async () => { if (await doBuy(w)) await finishTurn(); });

function render() {
  drawBoard();
  if (!G) return;
  if (G.over && !G.winPlayed) { G.winPlayed = true; Snd.play('win'); }
  const p = $('#panel'), me = current();
  p.replaceChildren(el('h3', G.mode === 'sets' ? `Set ${Math.min(G.set, G.sets)} of ${G.sets}` : 'Survival'));
  const list = el('section', '', 'players');
  list.append(el('h4', 'Players'));
  G.players.forEach(q => list.append(playerCard(q, q === me && !G.over)));
  p.append(list);
  if (G.over) return p.append(button('Main menu', toMenu));
  const dice = el('div', '', 'dice-box');
  const die = makeDie();
  const rb = button('', roll, busy || locked());
  rb.className = 'rollbtn';
  rb.append(el('span', '🎲', 'ri'), el('span', 'ROLL', 'rt'), el('small', 'the dice'));
  dice.append(die, rb);
  if (+S.timer && !me.ai) {
    const tb = el('div', '', 'turntimer' + (timerOn ? '' : ' idle')), bar = el('div', '', 'tbar');
    tb.id = 'turntimer';
    bar.append(el('i'));
    tb.append(el('span', '⏱', 'ti'), el('span', fmtTime(turnLeft), 'tt'), bar);
    tb.title = 'Time left to roll. When it runs out the dice roll automatically.';
    p.append(tb);
    showTimer();
  }
  const banner = el('div', '', 'turnbanner');
  banner.style.setProperty('--pc', me.color);
  banner.append(el('b', mySeatId() === me.id ? 'Your turn' : `${me.name}'s turn`));
  if (locked()) banner.append(el('small', 'Wait for your turn'));
  if (G.last) banner.append(el('small', `Last roll: ${G.last.name} got ${G.last.n}`));
  p.append(banner, dice);
  showThrow();
  showShot();
  const people = G.players.filter(q => !q.out && !q.ai), host = people[0] || G.players.find(q => !q.out); // first person still in (or anyone, in a computers-only game)
  const quit = async () => { if (await ask('End this game and return to the main menu?', [['End game', true], ['Keep playing', false]])) toMenu(); };
  const end = button('', () => busy ? quit() : act(quit),
    people.length ? busy || me !== host : false);
  const shoot = button('', shootNow, busy || locked() || !me.bullets || !inFront(me).length);
  shoot.className = 'shootbtn';
  shoot.append(el('span', '🎯', 'ei'), el('span', 'Shoot', 'et'), el('small', `${me.bullets} bullet${me.bullets === 1 ? '' : 's'}`));
  end.className = 'endbtn';
  end.append(el('span', '🚪', 'ei'), el('span', 'End game', 'et'), el('small', people.length ? `${host.name}'s turn only` : 'any time'));
  shoot.classList.add('shootbtn'); end.classList.add('endbtn');
  p.append(...(G.mode === 'survival' ? [shoot, end] : [end])); // no bullets in Sets mode, so no Shoot button
}

$('#settings').onclick = openSettings;
// Click and hover sounds for every enabled button, tile pick and guide card
let lastHover = null;
document.addEventListener('click', e => { const b = e.target.closest('button'); if (b && !b.disabled) Snd.play('click'); });
document.addEventListener('pointerover', e => {
  const h = e.target.closest('button:not(:disabled),.tile.pick,.gcard');
  if (h !== lastHover) { lastHover = h; if (h) Snd.play('hover'); }
});
setup();
