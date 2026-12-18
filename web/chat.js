// In-game text chat and voice calls for online play (added in 2.0.0).
// Chat goes through the host, which stamps each message with the sender's seat.
// Voice is a direct WebRTC call between every pair of players (PeerJS media calls); the host only shares who is who.
(() => {
const N = window.MPNet;
if (!N) return;

const MAX_LEN = 200, MAX_LINES = 120, TALK_LEVEL = 0.02, TALK_HOLD = 350;
let shown = false, noteTimer = 0;
const lastFrom = {};                 // host side: last message time per seat (spam guard)

// ---------- UI ----------
// Plain panel in the top-left corner, always open during an online game.
document.head.append(el('style', `
#chatdock{position:fixed;left:12px;top:12px;z-index:5;width:272px;display:flex;flex-direction:column;overflow:hidden;font-size:13px;color:var(--ink);
  background:color-mix(in srgb,var(--tile) 86%,transparent);backdrop-filter:blur(8px);border:1px solid color-mix(in srgb,var(--hi) 55%,var(--line));border-radius:14px;box-shadow:0 8px 26px #0008,0 0 0 1px #ffffff0d inset}
#chatdock[hidden]{display:none}
#chatdock header{display:flex;align-items:center;gap:6px;padding:7px 8px 7px 12px;background:linear-gradient(100deg,color-mix(in srgb,var(--hi) 38%,transparent),transparent 80%);border-bottom:1px solid var(--line)}
#chatdock header b{flex:1;font-size:14px;letter-spacing:.3px}
#chatdock header b::before{content:"";display:inline-block;width:8px;height:8px;margin-right:7px;border-radius:50%;background:#4ade80;box-shadow:0 0 8px #4ade80;vertical-align:1px}
#chatdock button,#chatdock input{margin:0;font-size:12px}
#chatdock button[hidden]{display:none}
#chatdock header button{padding:3px 10px;border-radius:999px;transition:transform .15s,box-shadow .2s}
#chatdock header button:hover{transform:translateY(-1px);box-shadow:0 2px 8px #0006}
#chatdock button.on{border-color:#4ade80;color:#bbf7d0;background:#14532d;animation:micpulse 1.6s ease-in-out infinite alternate}
#chatdock button.off{border-color:#f87171;color:#fecaca;background:#7f1d1d}
@keyframes micpulse{to{box-shadow:0 0 10px #4ade8088}}
#chatlog{height:156px;overflow-y:auto;padding:8px;display:flex;flex-direction:column;gap:6px;overflow-wrap:anywhere;scrollbar-width:thin}
#chatlog .empty{opacity:.55;text-align:center;margin:auto;padding:0 12px}
#chatlog .msg{display:flex;gap:6px;align-items:flex-end;animation:msgin .22s ease-out}
#chatlog .msg.me{flex-direction:row-reverse}
#chatlog .msg .tok{flex:none;width:22px;height:22px;line-height:18px;font-size:11px;margin:0 0 2px}
#chatlog .bub{max-width:200px;padding:4px 9px 3px;border-radius:12px 12px 12px 3px;background:color-mix(in srgb,var(--pc) 24%,var(--tile));border:1px solid color-mix(in srgb,var(--pc) 55%,transparent)}
#chatlog .me .bub{border-radius:12px 12px 3px 12px;background:color-mix(in srgb,var(--pc) 42%,var(--tile))}
#chatlog .bub b{display:block;font-size:11px;color:var(--pc);filter:brightness(1.35)}
#chatlog .bub span{display:block}
#chatlog .bub small{display:block;text-align:right;font-size:9px;opacity:.5}
#chatlog .msg.big .bub span{font-size:26px;line-height:1.2}
@keyframes msgin{from{opacity:0;transform:translateY(8px) scale(.96)}}
#chatnote{padding:3px 10px;color:#fca5a5;font-size:12px}
#chatnote:empty{display:none}
#chatdock .quick{display:flex;justify-content:space-between;gap:3px;padding:4px 8px 0}
#chatdock .quick button{flex:1;padding:1px 0;font-size:15px;border-radius:8px;background:transparent;border-color:transparent;transition:transform .12s,background .15s}
#chatdock .quick button:hover{transform:scale(1.25) translateY(-2px);background:#ffffff18}
#chatdock form{display:flex;gap:6px;padding:6px 8px 8px}
#chatdock input{flex:1;min-width:0;padding:6px 11px;border-radius:999px;transition:box-shadow .2s,border-color .2s}
#chatdock input:focus{outline:none;border-color:var(--hi);box-shadow:0 0 0 2px color-mix(in srgb,var(--hi) 40%,transparent)}
#chatdock form button{padding:6px 14px;border:0;border-radius:999px;font-weight:bold;color:#fff;background:linear-gradient(135deg,#ff5c8a,#8b5cf6);transition:transform .12s,filter .2s}
#chatdock form button:hover{filter:brightness(1.15);transform:translateY(-1px)}
.card .who .vmic{flex:none;margin-left:6px;width:22px;height:22px;line-height:22px;text-align:center;font-size:13px;border-radius:50%;background:#16a34a;border:2px solid #bbf7d0;opacity:0;transform:scale(.5);transition:opacity .15s,transform .15s;pointer-events:none}
.card.talking .who .vmic{opacity:1;transform:scale(1);animation:vglow .7s ease-in-out infinite alternate}
@keyframes vglow{from{box-shadow:0 0 4px 1px #4ade80,0 0 10px 2px #4ade8066}to{box-shadow:0 0 10px 3px #86efac,0 0 22px 7px #4ade8088}}
[data-anim=off] #chatlog .msg,[data-anim=off] #chatdock button.on{animation:none}
@media (prefers-reduced-motion:reduce){#chatlog .msg,#chatdock button.on{animation:none}.card.talking .who .vmic{animation:none;box-shadow:0 0 10px 3px #86efac}}
`));

const dock = el('div'), log = el('div'), note = el('div');
dock.id = 'chatdock'; log.id = 'chatlog'; note.id = 'chatnote';
dock.hidden = true;

const head = el('header'), micBtn = el('button', '🎤 Join voice'), leaveBtn = el('button', '📴');
micBtn.type = leaveBtn.type = 'button';
leaveBtn.title = 'Leave voice chat'; leaveBtn.hidden = true;
head.append(el('b', '💬 Chat'), micBtn, leaveBtn);
const form = el('form'), input = el('input'), send = el('button', 'Send');
input.maxLength = MAX_LEN; input.placeholder = 'Type a message…'; input.autocomplete = 'off';
send.type = 'submit';
form.append(input, send);
const quick = el('div', '', 'quick');
['👍', '😂', '😮', '😭', '🔥', 'GG'].forEach(t => {
  const b = el('button', t); b.type = 'button'; b.title = 'Send ' + t;
  b.onclick = () => N.isHost() ? hostChat(0, { text: t }) : N.toHost({ t: 'chat', text: t });
  quick.append(b);
});
dock.append(head, log, note, quick, form);
document.body.append(dock);

function say(text) {
  note.textContent = text;
  clearTimeout(noteTimer);
  noteTimer = setTimeout(() => note.textContent = '', 5000);
}
input.onkeydown = e => { if (e.key === 'Escape') input.blur(); };
form.onsubmit = e => {
  e.preventDefault();
  const text = input.value.trim().slice(0, MAX_LEN);
  if (!text) return;
  input.value = '';
  N.isHost() ? hostChat(0, { text }) : N.toHost({ t: 'chat', text });
};
// Press Enter anywhere to jump to the message box
document.addEventListener('keydown', e => {
  if (e.key !== 'Enter' || !shown || e.target.closest('input,select,textarea,button') || document.querySelector('dialog[open]')) return;
  e.preventDefault(); input.focus();
});

// ---------- chat ----------
function hostChat(seat, m) {
  const text = String(m.text ?? '').trim().slice(0, MAX_LEN), now = Date.now();
  if (!text || now - (lastFrom[seat] || 0) < 300) return;
  lastFrom[seat] = now;
  const msg = { t: 'chat', seat, text };
  N.sendAll(msg);
  gotChat(msg);
}
function gotChat(m) {
  const p = typeof G !== 'undefined' && G && G.players[m.seat];
  if (!p || typeof m.text !== 'string') return;
  log.querySelector('.empty')?.remove();
  const mine = m.seat === N.seat(), text = m.text.slice(0, MAX_LEN);
  const line = el('div', '', 'msg' + (mine ? ' me' : '') + (/^\p{Extended_Pictographic}{1,3}$/u.test(text) ? ' big' : '')), bub = el('div', '', 'bub');
  line.style.setProperty('--pc', p.color);
  const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  bub.append(el('b', p.name), el('span', text), el('small', time));
  line.append(tokEl(p.color, glyph(p), 'mini'), bub);
  const stick = log.scrollTop + log.clientHeight >= log.scrollHeight - 30;
  log.append(line);
  while (log.children.length > MAX_LINES) log.firstChild.remove();
  if (stick || mine) log.scrollTop = log.scrollHeight;
  if (!mine) Snd.play('ping');
}
N.hostChat = hostChat;
N.gotChat = gotChat;

// ---------- voice ----------
let stream = null, muted = false, ctx = null, peers = {};
const calls = new Map();       // outgoing calls (they carry my microphone), by remote peer id
const remote = new Map();      // incoming audio, by remote peer id
const talking = new Map();     // seat -> bool
const meters = [];             // { an, buf, last, seat: () => seat }

const seatOf = id => { const k = Object.keys(peers).find(s => peers[s] === id); return k === undefined ? null : +k; };
const audioCtx = () => ctx || (ctx = new (window.AudioContext || window.webkitAudioContext)());
document.addEventListener('click', () => ctx?.state === 'suspended' && ctx.resume(), true);

function setTalking(seat, on) {
  if (seat === null || !!talking.get(seat) === on) return;
  talking.set(seat, on);
  document.querySelectorAll(`.card[data-seat="${seat}"]`).forEach(c => c.classList.toggle('talking', on));
}
window.Voice = { speaking: seat => !!talking.get(seat) };

function addMeter(streamIn, seatFn) {
  try {
    const c = audioCtx(), an = c.createAnalyser();
    an.fftSize = 512;
    c.createMediaStreamSource(streamIn).connect(an);
    const m = { an, buf: new Uint8Array(an.fftSize), last: 0, seat: seatFn };
    meters.push(m);
    return m;
  } catch { return null; }
}
function dropMeter(m) {
  const i = meters.indexOf(m);
  if (i >= 0) { meters.splice(i, 1); setTalking(m.seat(), false); }
}

setInterval(() => {
  const now = performance.now(), vol = S.mute ? 0 : (S.voice ?? 1);
  remote.forEach(r => { r.audio.volume = Math.max(0, Math.min(1, vol)); });
  meters.forEach(m => {
    m.an.getByteTimeDomainData(m.buf);
    let sum = 0;
    for (const v of m.buf) sum += ((v - 128) / 128) ** 2;
    if (Math.sqrt(sum / m.buf.length) > TALK_LEVEL) m.last = now;
    setTalking(m.seat(), now - m.last < TALK_HOLD && !(m.local && muted));
  });
}, 70);

function attachRemote(id, st) {
  detachRemote(id);
  const audio = new Audio();
  audio.srcObject = st; audio.autoplay = true;
  audio.play().catch(() => {});
  const meter = addMeter(st, () => seatOf(id));
  remote.set(id, { audio, meter });
}
function detachRemote(id) {
  const r = remote.get(id);
  if (!r) return;
  remote.delete(id);
  r.audio.srcObject = null;
  if (r.meter) dropMeter(r.meter);
}

// Everyone answers incoming calls (so anyone can listen); only people with the mic on place calls.
N.gotPeer = peer => peer.on('call', call => {
  const ids = Object.values(peers);
  if (ids.length && !ids.includes(call.peer)) return call.close();
  call.answer();
  call.on('stream', st => attachRemote(call.peer, st));
  call.on('close', () => detachRemote(call.peer));
  call.on('error', () => detachRemote(call.peer));
});

function callAll() {
  const peer = N.peer(), me = N.seat();
  if (!stream || !peer) return;
  Object.entries(peers).forEach(([seat, id]) => {
    if (+seat === me || calls.has(id)) return;
    const call = peer.call(id, stream);
    if (!call) return;
    calls.set(id, call);
    const gone = () => { if (calls.get(id) === call) calls.delete(id); };
    call.on('close', gone); call.on('error', gone);
  });
}

N.gotPeers = map => {
  peers = map || {};
  const ids = Object.values(peers);
  calls.forEach((c, id) => { if (!ids.includes(id)) { c.close(); calls.delete(id); } });
  [...remote.keys()].forEach(id => { if (!ids.includes(id)) detachRemote(id); });
  callAll();
};

let localMeter = null;
async function joinVoice() {
  if (stream) return;
  if (!navigator.mediaDevices?.getUserMedia) return say('Voice chat is not available on this device.');
  micBtn.disabled = true;
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true }, video: false });
  } catch (e) {
    say(e.name === 'NotFoundError' ? 'No microphone found.' : 'Microphone blocked. Allow microphone access and try again.');
    micBtn.disabled = false;
    return;
  }
  micBtn.disabled = false;
  muted = false; stream.getAudioTracks().forEach(t => t.enabled = true);
  localMeter = addMeter(stream, () => N.seat());
  if (localMeter) localMeter.local = true;
  stream.getAudioTracks()[0]?.addEventListener('ended', leaveVoice);
  callAll();
  syncMic();
}
function leaveVoice() {
  if (!stream) return;
  calls.forEach(c => c.close()); calls.clear();
  stream.getTracks().forEach(t => t.stop());
  stream = null; muted = false;
  if (localMeter) dropMeter(localMeter);
  localMeter = null;
  syncMic();
}
function toggleMute() {
  if (!stream) return joinVoice();
  muted = !muted;
  stream.getAudioTracks().forEach(t => t.enabled = !muted);
  if (muted) setTalking(N.seat(), false);
  syncMic();
}
function syncMic() {
  micBtn.textContent = !stream ? '🎤 Join voice' : muted ? '🔇 Muted' : '🎙 Mic on';
  micBtn.className = !stream ? '' : muted ? 'off' : 'on';
  micBtn.title = !stream ? 'Turn on your microphone and talk to the other players' : muted ? 'Click to unmute' : 'Click to mute';
  leaveBtn.hidden = !stream;
}
micBtn.onclick = toggleMute;
leaveBtn.onclick = leaveVoice;

// ---------- lifecycle: only visible during an online game ----------
setInterval(() => {
  const on = N.active();
  if (on === shown) return;
  shown = on; dock.hidden = !on;
  if (!on) {
    leaveVoice();
    [...remote.keys()].forEach(detachRemote);
    peers = {}; talking.clear();
    log.replaceChildren();
  } else log.append(el('div', 'Say hi to the other players. Press Enter to chat.', 'empty'));
}, 300);
})();
