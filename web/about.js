// About section: how to play, and a bug report / feedback button (not linked yet).
const GUIDE_TEXT = [
  ['Goal', 'In Sets mode, have the most money when the last set ends. In Survival mode, be the last player alive.'],
  ['Your turn', 'Press ROLL to move, or buy a power-up from the shop. In Sets mode buying ends your turn. In Survival you can still roll afterwards, except after a Jetpack flight. If the turn timer runs out, the dice roll for you.'],
  ['Squares', '🎁 Jackpot: a free power-up.\n🎲 Risk: an optional double risk against a player you choose.\n🌀 TP: jump to another TP square.\n🔫 Bullet: pick up one bullet (Survival).\n💰 Cash: collect $200 (Sets).\n🔥 Fire and 💣 Bomb: in Sets you go back to your start. In Survival they cost HP instead: Fire 20, Bomb 50.\n❤ Survival lives: you have 3 lives with 100 HP each. At 0 HP you lose a life and restart at your start corner with full HP.\n⚡ Turbo Roll: roll again.\n👻 Phase Walk: your next square has no effect on you.\n🔁 Mirror Roll: move again by the same roll.\n💀 Sabotage Die: the next player to roll moves 2 fewer squares.\n🔀 Swap Places: trade squares with any player.\n✕ and Start squares: nothing happens.'],
  ['Double risk', 'If you kill your rival first, your cash doubles. If they kill you first, you lose all your cash.'],
  ['Shooting', 'Survival mode only. With a bullet, press Shoot to hit a player ahead of or behind you on your side of the board.'],
  ['Power-ups', [...POWERS].map(w => `${w.name} ($${w.cost}): ${w.text}.${SURVIVAL_ONLY.includes(w.id) ? ' Survival mode only.' : ''}`).join('\n')],
  ['Playing online', 'One player presses Create room and shares the code. Others type it and press Join room. The host starts the game and must keep it open.'],
  ['Chat and voice', 'During an online game, use the chat box in the top-left corner (press Enter to jump to it) to type to everyone. Press 🎤 Join voice to talk: allow the microphone when asked. A glowing mic appears on a player\'s card while they talk. Click the button again to mute, or 📴 to leave voice. Use Settings > Sound to change how loud other players are.']
];

const guideBox = document.createElement('dialog');
guideBox.className = 'guide';
const close = button('Close', () => guideBox.close());
guideBox.append(el('h3', '📖 How to play'));
GUIDE_TEXT.forEach(([title, text]) => guideBox.append(el('h4', title), el('p', text)));
guideBox.append(close);
document.body.append(guideBox);
document.head.append(el('style', `
dialog.guide{width:520px;max-width:90vw;max-height:85vh;overflow-y:auto;padding:20px 26px;border-radius:18px;border:2px solid var(--hi);background:var(--tile);color:var(--ink)}
dialog.guide p{white-space:pre-line;line-height:1.5;margin:4px 0 14px}
dialog.guide h4{margin:0;color:var(--hi)}
#aboutcard{margin-top:14px;padding:14px;border:2px solid var(--line);border-radius:18px;text-align:center}
#aboutcard h3{margin:0 0 8px}
.aboutbtns{display:grid;gap:8px}
`));

// Newest first. Add an entry here (and bump package.json) for each release.
const CHANGELOG = [
  { version: '2.7.0', changes: ['New maps: Twin Squares and Triple Squares, chosen before the match'], fixes: [] },
  { version: '2.6.0', changes: ['First person view in Full 3D: press the button or V', 'In first person the square you stand on and the square in front of you lie flat; the rest stay raised'], fixes: ['In first person the dice now roll over the board instead of in your face'] },
  { version: '2.5.0', changes: ['A new animated background for each theme'], fixes: [] },
  { version: '2.4.0', changes: ['Bullets can be shot ahead or behind', 'New bullet shooting animation'], fixes: [] },
  { version: '2.3.0', changes: ['HP now shows in each player’s colour line, with a damage animation', 'New power-ups: Gravity Well and Tile Flip'], fixes: [] },
  { version: '2.2.0', changes: [
    'Survival mode now has HP: every life has 100 HP, Fire takes 20 and Bomb takes 50, and you stay on the square',
    'At 0 HP you lose a life and restart at your start corner with full HP (3 lives as before)',
    'A coloured HP bar shows on every player card in Survival mode',
    'Sets mode is unchanged: Fire and Bomb still send you back to your start'
  ], fixes: [
    'Small windows: the Tile Info section no longer covers the Shop button, so Shop can be clicked again'
  ] },
  { version: '2.1.0', changes: [
    'New square: ⚡ Turbo Roll gives you an extra roll',
    'New square: 👻 Phase Walk makes your next square have no effect on you',
    'New square: 🔁 Mirror Roll moves you again by the same number you rolled',
    'New square: 💀 Sabotage Die reduces the next player\'s roll by 2',
    'New square: 🔀 Swap Places lets you trade squares with any other player',
    'The board has the same 46 squares, so the older squares are a little rarer. Computer players understand the new squares'
  ], fixes: [] },
  { version: '2.0.0', changes: [
    'Online text chat: an always-open panel in the top-left corner (press Enter to type)',
    'Chat has colour-coded message bubbles, player icons, timestamps and one-click reactions',
    'Online voice chat: talk to the other players during a game (🎤 Join voice, click again to mute, 📴 to leave)',
    'A glowing mic shows on a player\'s card while they are talking',
    'Voice chat volume slider in Settings > Sound (Mute everything also silences voice)',
    'Flat view: the dice now roll only beside the Roll button, not over the board',
    'The ⟲ View button moved to the right side of the board',
    'Sets mode no longer has bullets, the Shoot button or extra lives anywhere'
  ], fixes: [
    'Sets mode: the Jackpot menu no longer offers bullets or extra lives',
    'Sets mode: the shop no longer sells bullets or extra lives',
    'Sets mode: player cards no longer show a bullet count',
    'Sets mode: tile and power-up descriptions no longer mention lives'
  ] },
  { version: '1.0.3', changes: ['The power-up shop has its own button and a new look'], fixes: [] },
  { version: '1.0.2', changes: ['Sets mode has Cash +$200 squares instead of Bullet squares', 'New dice throw with a clear result', 'Turn name shown beside the dice'], fixes: ['Dice, shop and Shoot are locked when it is not your turn online'] },
  { version: '1.0.1', changes: [], fixes: ['Jetpack can no longer land on a Jackpot', 'You now choose your double risk rival'] },
  { version: '1.0.0', changes: ['Bigger 46-square board, reshuffled every game', 'Camera zooms in on the moving player (Full 3D view)'], fixes: [] },
  { version: '0.6.0', changes: ['Play online and About side by side', 'Fancier About section and button hover effects'], fixes: [] },
  { version: '0.5.0', changes: ['What’s new screen with the version number and changelog'], fixes: [] },
  { version: '0.4.0', changes: ['About section with How to play and a feedback button'], fixes: [] },
  { version: '0.3.0', changes: ['Create and join card under the main menu', 'Players can choose colours and icons online'], fixes: [] },
  { version: '0.2.2', changes: [], fixes: ['Online players now start in different corners'] },
  { version: '0.2.1', changes: [], fixes: ['Hosting no longer hangs silently on “Creating room”'] },
  { version: '0.2.0', changes: ['Online multiplayer with room codes'], fixes: [] },
  { version: '0.1.0', changes: ['New icon for the game and installer'], fixes: ['The turn timer now starts as soon as the turn changes'] }
];

const newsBox = document.createElement('dialog');
newsBox.className = 'guide';
newsBox.append(el('h3', `📝 What’s new (version ${CHANGELOG[0].version})`));
CHANGELOG.forEach(r => {
  newsBox.append(el('h4', 'Version ' + r.version));
  const lines = [...r.changes.map(t => '✨ ' + t), ...r.fixes.map(t => '🐞 Fixed: ' + t)];
  newsBox.append(el('p', lines.join('\n')));
});
newsBox.append(button('Close', () => newsBox.close()));
document.body.append(newsBox);

function aboutButtons() {
  const wrap = el('div', '', 'aboutbtns');
  const report = button('🐞 Report a bug / Send feedback', () => { report.textContent = 'Coming soon'; });
  wrap.append(button('📖 How to play', () => guideBox.showModal()),
    button(`📝 What’s new (v${CHANGELOG[0].version})`, () => newsBox.showModal()), report);
  return wrap;
}

const aboutCard = el('div');
aboutCard.id = 'aboutcard';
aboutCard.append(el('h3', 'ℹ️ About'), aboutButtons());
// Play online and About sit side by side under the main menu.
const extras = el('div');
extras.id = 'extras';
const placeAbout = () => {
  const online = $('#netcard');
  if (!document.body.classList.contains('menu') || (extras.isConnected && online.parentNode === extras)) return;
  extras.append(online, aboutCard);
  $('#panel').append(extras);
};
new MutationObserver(placeAbout).observe($('#panel'), { childList: true });
placeAbout();

document.head.append(el('style', `
#extras{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:10px;align-items:stretch}
@media (max-width:600px){#extras{grid-template-columns:1fr}}
#extras>div{margin:0;padding:10px;min-width:0}
#extras h3{margin:0 0 6px;font:bold 19px Georgia,serif}
#extras .netrow{grid-template-columns:1fr;gap:4px}
#extras input,#extras button{margin:3px 0;padding:7px}
#aboutcard,dialog.guide{color:#fff;border:2px solid transparent;background:linear-gradient(160deg,#2a1b4a,#14182f) padding-box,linear-gradient(120deg,#4cc3ff,#8b5cf6,#ff5c8a,#ffd24a) border-box;box-shadow:0 10px 30px #0007,inset 0 0 30px #8b5cf633}
#aboutcard h3,dialog.guide h3{color:transparent;background:linear-gradient(90deg,#ffd24a,#ff7ab6,#6ad1ff,#ffd24a);background-size:300%;-webkit-background-clip:text;background-clip:text;animation:shimmer 5s linear infinite}
.aboutbtns button{width:100%;border:0;border-radius:12px;padding:9px;color:#fff;font-weight:bold;cursor:pointer;background:linear-gradient(135deg,#1fb6ff,#6d5cf6)}
.aboutbtns button:nth-child(2){background:linear-gradient(135deg,#f59e0b,#ef4477)}
.aboutbtns button:nth-child(3){background:linear-gradient(135deg,#10b981,#0ea5a4)}
dialog.guide[open]{animation:pop .35s cubic-bezier(.2,1.4,.4,1)}
dialog.guide::backdrop{background:#05071299;backdrop-filter:blur(4px)}
dialog.guide h3{font:bold 28px Georgia,serif;text-align:center;margin:0 0 14px}
dialog.guide h4{color:#ffd24a;margin:10px 0 0;padding:8px 12px 0;border-radius:12px 12px 0 0;background:#ffffff12;border-left:4px solid #ff5c8a}
dialog.guide p{margin:0;padding:4px 12px 10px;border-radius:0 0 12px 12px;background:#ffffff12;border-left:4px solid #ff5c8a}
dialog.guide>button{width:100%;margin-top:14px;padding:10px;border:0;border-radius:12px;color:#fff;font-weight:bold;cursor:pointer;background:linear-gradient(135deg,#ff5c8a,#8b5cf6)}
body.menu aside button,.aboutbtns button,dialog.guide>button,dialog.net button{position:relative;transition:transform .15s,box-shadow .2s,filter .2s}
body.menu aside button:not(:disabled):hover,body.menu aside button:not(:disabled):focus-visible,.aboutbtns button:hover,dialog.guide>button:hover,dialog.net button:not(:disabled):hover{transform:translateY(-2px) scale(1.04);filter:brightness(1.18);box-shadow:0 6px 18px #ffd24a66;z-index:1}
body.menu aside button:not(:disabled):active,.aboutbtns button:active{transform:scale(.96)}
@keyframes shimmer{to{background-position:300% 0}}
@keyframes pop{from{opacity:0;transform:scale(.85)}}
@media (prefers-reduced-motion:reduce){#aboutcard h3,dialog.guide,dialog.guide h3{animation:none!important}body.menu aside button,.aboutbtns button{transition:none}}
`));
