// Player settings: saved in localStorage and applied live
const DEF = { timer:60, view:'full', theme:'night', accent:'', anim:'full', icons:true, speed:1, tiles:'classic', loading:true, guide:true,
  master:.8, sfx:.8, music:.35, musicOn:true, hover:true, mute:false, voice:1 };
const THEMES = [['night','Night','#1d1b26','#e8b84a'], ['paper','Paper','#dfe3ea','#c2410c'], ['forest','Forest','#10231c','#f2c14e'],
  ['neon','Neon','#0b0b1a','#00e5ff'], ['sunset','Sunset','#2a1220','#ff8a4c']];
const ACCENTS = [['','Theme default'], ['#e8b84a','Gold'], ['#ff5d73','Coral'], ['#4ade80','Mint'], ['#38bdf8','Sky'], ['#c084fc','Violet'], ['#fb923c','Amber']];
let S = { ...DEF };
try {
  Object.assign(S, JSON.parse(localStorage.getItem('mp-settings') || '{}'));
  const old = localStorage.getItem('theme');
  if (old && !localStorage.getItem('mp-settings') && THEMES.some(t => t[0] === old)) S.theme = old;
} catch {}

function saveSettings() { try { localStorage.setItem('mp-settings', JSON.stringify(S)); } catch {} }
function applySettings() {
  const r = document.documentElement;
  r.dataset.theme = S.theme;
  S.accent ? r.style.setProperty('--hi', S.accent) : r.style.removeProperty('--hi');
  r.dataset.anim = S.anim;
  r.dataset.icons = S.icons ? 'on' : 'off';
  r.dataset.tiles = S.tiles;
  r.dataset.view = S.view === 'full' && !B3.ok ? 'light' : S.view;
  if (B3.ok) B3.retheme();
  Snd.set(S);
}
function change(key, value, after) {
  S[key] = value; saveSettings(); applySettings();
  if (after) after();
}

function openSettings() {
  const d = $('#set');
  if (d.open || $('#dlg').open) return;
  let tab = 'visual';
  const body = el('div', '', 'sbody'), tabs = el('div', '', 'tabs');

  const row = (label, ctrl, hint) => {
    const r = el('div', '', 'srow'), l = el('div', '', 'slabel');
    l.append(el('span', label)); if (hint) l.append(el('small', hint));
    r.append(l, ctrl); return r;
  };
  const seg = (key, opts, after) => {
    const g = el('div', '', 'seg');
    const mark = () => [...g.children].forEach((b, i) => b.classList.toggle('on', opts[i][0] === S[key]));
    opts.forEach(([v, label]) => {
      const b = el('button', label); b.type = 'button';
      b.onclick = () => { change(key, v, after); mark(); };
      g.append(b);
    });
    mark(); return g;
  };
  const toggle = (key, after) => {
    const l = el('label', '', 'switch'), c = el('input'), s = el('span');
    c.type = 'checkbox'; c.checked = !!S[key];
    c.onchange = () => { change(key, c.checked, after); Snd.play('click'); };
    l.append(c, s); return l;
  };
  const slider = (key, previewSfx) => {
    const w = el('div', '', 'slide'), i = el('input'), v = el('span');
    i.type = 'range'; i.min = 0; i.max = 100; i.value = Math.round(S[key] * 100); v.textContent = i.value + '%';
    i.oninput = () => { v.textContent = i.value + '%'; change(key, i.value / 100); };
    i.onchange = () => Snd.play(previewSfx);
    w.append(i, v); return w;
  };
  const themes = () => {
    const g = el('div', '', 'themes');
    THEMES.forEach(([id, label, bg, hi]) => {
      const b = el('button', label, 'theme' + (S.theme === id ? ' on' : '')); b.type = 'button';
      b.style.background = bg; b.style.color = hi; b.style.borderColor = hi;
      b.onclick = () => { change('theme', id); g.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); };
      g.append(b);
    });
    return g;
  };
  const accents = () => {
    const g = el('div', '', 'swatches');
    ACCENTS.forEach(([c, label]) => {
      const b = el('button', '', 'sw' + (S.accent === c ? ' sel' : '')); b.type = 'button'; b.title = label;
      b.style.background = c || 'conic-gradient(#e8b84a,#ff5d73,#4ade80,#38bdf8,#c084fc,#e8b84a)';
      b.onclick = () => { change('accent', c); g.querySelectorAll('button').forEach(x => x.classList.toggle('sel', x === b)); };
      g.append(b);
    });
    return g;
  };
  const tests = () => {
    const g = el('div', '', 'seg tests');
    [['🎲 Dice','diceLand'],['💣 Bomb','bomb'],['🔥 Fire','fire'],['🎁 Jackpot','jackpot'],['🌀 TP','teleport'],['🔫 Shoot','shoot'],['💰 Coin','coin'],['❄️ Freeze','freeze']].forEach(([t, s]) => {
      const b = el('button', t); b.type = 'button'; b.onclick = () => Snd.play(s); g.append(b);
    });
    return g;
  };

  const visual = () => [
    row('Theme', themes()),
    row('Accent color', accents()),
    row('3D view', seg('view', [['full','Full 3D'],['strong','Tilt+'],['light','Tilt'],['off','Flat']], () => drawBoard()), 'Full 3D: drag to rotate, scroll to zoom'),
    row('Tile style', seg('tiles', [['classic','Classic'],['rounded','Rounded'],['neon','Neon']])),
    row('Animations', seg('anim', [['full','Full'],['reduced','Reduced'],['off','Off']]), 'Reduced stops looping effects'),
    row('Tile icon animations', toggle('icons')),
    row('Token move speed', seg('speed', [[.6,'Slow'],[1,'Normal'],[1.7,'Fast']])),
    row('Loading screen', toggle('loading')),
    row('Show tile guide', toggle('guide', () => drawBoard()))
  ];
  const sound = () => [
    row('Mute everything', toggle('mute')),
    row('Master volume', slider('master', 'click')),
    row('Sound effects', slider('sfx', 'coin')),
    row('Background music', toggle('musicOn')),
    row('Music volume', slider('music', 'click')),
    row('Hover sounds', toggle('hover')),
    row('Voice chat volume', slider('voice', 'click'), 'How loud other players sound online'),
    row('Try a sound', tests())
  ];
  const gameRows = () => [
    row('Turn timer', seg('timer', [[0,'Off'],[30,'30s'],[60,'60s'],[90,'90s']]), 'When it runs out the dice roll for you and the turn ends. Starts next turn.')
  ];
  const draw = () => {
    body.replaceChildren(...(tab === 'visual' ? visual() : tab === 'sound' ? sound() : tab === 'about' ? [aboutButtons()] : gameRows()));
    [...tabs.children].forEach((b, i) => b.classList.toggle('on', TABS[i][0] === tab));
  };
  const TABS = [['visual','🎨 Visuals'],['sound','🔊 Sound'],['game','🎮 Game'],['about','ℹ️ About']];
  TABS.forEach(([id, label]) => {
    const b = el('button', label); b.type = 'button';
    b.onclick = () => { tab = id; draw(); }; tabs.append(b);
  });
  const reset = el('button', 'Reset to defaults', 'reset');
  reset.onclick = () => { Object.assign(S, DEF); saveSettings(); applySettings(); drawBoard(); draw(); };
  const done = el('button', 'Done', 'done');
  done.onclick = () => d.close();
  const foot = el('div', '', 'sfoot'); foot.append(reset, done);
  d.replaceChildren(el('h3', '⚙ Settings'), tabs, body, foot);
  draw();
  d.showModal();
}
applySettings();
