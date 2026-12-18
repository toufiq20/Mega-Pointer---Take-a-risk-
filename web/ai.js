// Computer players. Levels: easy (mostly random), normal (sensible), hard (plays for the double-risk and finishing blows).
const P = id => POWERS.find(w => w.id === id);
const chance = x => Math.random() < x;

function aiTarget(me, list, kind) {
  const r = list.find(q => q.id === me.risk);
  if (r && kind !== 'ice') return r; // killing your risk target doubles your cash
  const rank = q => G.mode === 'survival' ? 100 - q.lives * 10 + q.money / 1000 : q.money;
  return [...list].sort((a, b) => rank(b) - rank(a))[0];
}
function aiRisk(me, t) {
  if (me.money <= 0) return false;
  if (me.ai === 'easy') return chance(.3);
  if (me.bullets > 0) return chance(me.ai === 'hard' ? 1 : .9);
  if (me.ai === 'hard') return me.money >= 1100 && me.snipes < 2 && t.bullets === 0 && chance(.7);
  return chance(.35);
}
function aiPick(me, ok, kind) {
  const score = i => ({ C: 8, J: 10, U: me.bullets < 2 ? 6 : 2, D: 3, T: 2, X: 1, S: 0, R: 7, P: 5, M: 2, Z: 3, W: 2, B: -100, F: -100 })[MAP[i]] + Math.random() * 2;
  return [...MAP].map((_, i) => i).filter(ok).sort((a, b) => score(b) - score(a))[0];
}
// Swap Places: a swap trades squares, so take the spot with the fewest Bombs and Fires in the next 6 squares (the rival gets mine)
function aiSwap(me, list) {
  const danger = pos => { let d = 0; for (let k = 1; k <= 6; k++) if ('BF'.includes(MAP[(pos + k) % MAP.length])) d++; return d; };
  if (me.ai === 'easy') return chance(.5) ? list[Math.floor(Math.random() * list.length)] : null;
  const best = [...list].sort((a, b) => danger(a.pos) - danger(b.pos) || Math.random() - .5)[0];
  return danger(best.pos) < danger(me.pos) ? best : null;
}
function aiFreePower(me, list) {
  const has = id => list.some(w => w.id === id), riskT = me.risk !== null ? G.players[me.risk] : null, live = riskT && !riskT.out && !riskT.frozen;
  const order = [];
  if (live && has('snipe')) order.push('snipe');
  if (G.mode === 'survival' && me.lives <= 2) order.push('life');
  if (me.bullets === 0) order.push('ammo');
  if (live) order.push('big');
  if (G.mode === 'survival') order.push('life');
  order.push('ice', 'big', 'ammo');
  const id = me.ai === 'easy' ? list[Math.floor(Math.random() * list.length)].id : order.find(has) || list[0].id;
  return id;
}
function aiPower(p) {
  const ok = id => p.money >= P(id).cost && usable(p, P(id));
  const riskT = p.risk !== null ? G.players[p.risk] : null, live = riskT && !riskT.out && !riskT.frozen;
  if (p.ai === 'easy') {
    if (G.mode !== 'survival' || !chance(.12)) return null;
    const c = POWERS.filter(w => w.id !== 'jet' && ok(w.id)); return c.length ? c[Math.floor(Math.random() * c.length)] : null;
  }
  if (live && ok('snipe')) return P('snipe'); // costs $800 but doubles the cash
  if (G.mode === 'survival') {
    if (p.lives <= 1 && ok('life')) return P('life');
    if (p.bullets === 0 && ok('ammo') && p.money >= 1300) return P('ammo');
    const weak = G.players.some(q => q !== p && !q.out && !q.frozen && q.lives <= 1);
    if (weak && ok('snipe') && (p.ai === 'hard' || chance(.6))) return P('snipe');
    if (p.ai === 'hard' && ok('ice') && p.money >= 900 && chance(.25)) return P('ice');
  } else if (live && p.bullets === 0 && ok('ammo') && p.money >= 1300) return P('ammo');
  return null;
}

async function cpuTurn(p) {
  message = `${p.name} is thinking…`;
  render();
  await wait(S.anim === 'off' ? 200 : 900);
  if (p.bullets > 0) {
    const inRange = inFront(p);
    if (inRange.length && chance({ easy: .4, normal: .8, hard: 1 }[p.ai])) {
      const v = aiTarget(p, inRange);
      await shoot(p, v);
      render(); await wait(1000);
      if (G.over) return;
    }
  }
  const w = aiPower(p);
  if (w && await doBuy(w)) return; // that ended the turn
  render();
  await doRoll();
}
