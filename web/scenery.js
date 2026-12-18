// Animated backdrop behind the whole game, one scene per theme
(() => {
  const box = document.createElement('div');
  box.id = 'scenery'; box.setAttribute('aria-hidden', 'true');
  document.body.prepend(box);
  const add = (cls, style = '') => { const e = document.createElement('i'); e.className = cls; e.style.cssText = style; box.append(e); return e; };
  const many = (cls, n, make) => { for (let i = 0; i < n; i++) add(cls, make(i)); };
  const r = (a, b) => a + Math.random() * (b - a);
  const spot = (top, size, dur) => `left:${r(0, 100)}%;top:${r(...top)}%;--s:${r(...size)}px;--d:${r(...dur)}s;--w:${-r(0, 30)}s`;
  // a ridge line across the screen: hills, or pine trees when jag is true
  function ridge(color, height, peaks, jag) {
    let d = 'M0 100';
    for (let i = 0; i <= peaks; i++) {
      const x = i * 1000 / peaks, step = 1000 / peaks;
      d += jag ? ` L${x} ${r(65, 85)} L${x + step / 2} ${r(5, 40)}` : ` L${x} ${r(10, 70)}`;
    }
    add('ridge', `height:${height}vh`).innerHTML = `<svg viewBox="0 0 1000 100" preserveAspectRatio="none"><path fill="${color}" d="${d} L1000 100Z"/></svg>`;
  }
  const SCENES = {
    night() { many('star', 90, () => spot([0, 75], [1, 3], [2, 5])); add('orb moon'); many('meteor', 2, i => `left:${30 + i * 40}%;top:${8 + i * 10}%;--w:${i * -4.5}s`);
      ridge('#2a2545', 30, 9); ridge('#17142a', 18, 13); },
    paper() { add('orb day'); many('cloud', 7, () => spot([2, 80], [90, 220], [50, 110]));
      ridge('#b7c6dc', 24, 8); ridge('#9db3c9', 14, 12); },
    forest() { add('orb moon'); ridge('#1d4534', 40, 22, true); ridge('#12301f', 28, 16, true); ridge('#081a12', 17, 11, true);
      many('firefly', 35, () => spot([35, 95], [3, 6], [5, 11])); },
    neon() { many('star', 50, () => spot([0, 50], [1, 3], [1.5, 4])); add('orb synth'); add('horizon'); add('grid3d'); },
    sunset() { add('orb dusk'); many('cloud', 5, () => spot([5, 45], [110, 240], [60, 120]));
      ridge('#7a2f55', 34, 7); ridge('#4a1a3c', 23, 10); ridge('#1f0a1c', 12, 14); }
  };
  let shown;
  function draw() {
    const t = SCENES[document.documentElement.dataset.theme] ? document.documentElement.dataset.theme : 'night';
    if (t === shown) return;
    shown = t; box.className = t; box.replaceChildren(); SCENES[t]();
  }
  new MutationObserver(draw).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  draw();
})();
