// Full 3D board (Three.js). Exposes B3; game.js calls B3.sync() from drawBoard().
const B3 = (() => {
  const api = { ok: false };
  const TW = 1, TD = 1.18, H = .3, COLS = 16, ROWS = 9;
  const cont = document.getElementById('board');
  let renderer, scene, camera, controls, floor, slab, raycaster, partPoints;
  const tiles = [], tokens = new Map(), flights = new Map(), anims = [];
  let players = null, curId = -1, pickOk = null, pickCb = null, hover = -1, shake = 0, lastT = 0, pDown = null;
  let built = 'square', pieces = []; // the map the 3D scene is laid out for
  const tilePos = i => { const [r, c] = cellOf(i); return new THREE.Vector3((c - 8.5) * TW, 0, (r - 5) * TD); };
  const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim() || '#888';
  const TYPE_COL = { J:'#8a6100', D:'#6d28d9', T:'#0f766e', U:'#4b5563', F:'#c2410c', B:'#b91c1c', X:'#334155', S:'#1d4ed8', C:'#15803d', R:'#d97706', P:'#4f46e5', M:'#0284c7', Z:'#9f1239', W:'#c026d3' };
  const EMOJI_FONT = '"Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif';
  const emojiTex = {};

  function tex(canvas) { const t = new THREE.CanvasTexture(canvas); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
  function emoji(ch) {
    if (emojiTex[ch]) return emojiTex[ch];
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const g = c.getContext('2d'); g.font = `92px ${EMOJI_FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    if (ch === '✕') g.fillStyle = '#fff';
    g.fillText(ch, 64, 70);
    return emojiTex[ch] = tex(c);
  }
  function drawTop(t) {
    const c = t.canvas, g = c.getContext('2d'), W = c.width, Hh = c.height, type = t.c;
    g.fillStyle = css('--tile'); g.fillRect(0, 0, W, Hh);
    const grad = g.createLinearGradient(0, 0, 0, Hh); grad.addColorStop(0, '#fff2'); grad.addColorStop(1, '#0003');
    g.fillStyle = grad; g.fillRect(0, 0, W, Hh);
    g.strokeStyle = css('--line'); g.lineWidth = 6; g.strokeRect(3, 3, W - 6, Hh - 6);
    const pad = g.createRadialGradient(W / 2, 118, 6, W / 2, 118, 86);
    pad.addColorStop(0, TYPE_COL[type] + 'ee'); pad.addColorStop(1, TYPE_COL[type] + '00');
    g.fillStyle = pad; g.beginPath(); g.arc(W / 2, 118, 86, 0, 7); g.fill();
    g.fillStyle = css('--ink'); g.font = 'bold 32px "Segoe UI",sans-serif'; g.textAlign = 'center';
    g.fillText(INFO[type][1] || '', W / 2, Hh - 22);
    t.tex.needsUpdate = true;
  }

  function init() {
    const canvas = document.createElement('canvas');
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    renderer.setClearColor(0, 0);
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    canvas.id = 'gl';
    cont.prepend(canvas);
    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(36, 1, .1, 100);
    scene.add(new THREE.HemisphereLight(0xffffff, 0x445566, 1.25));
    const sun = new THREE.DirectionalLight(0xffffff, 2.2);
    sun.position.set(-5, 12, 8); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 8, bottom: -8, near: 1, far: 40 }); sun.shadow.bias = -.0004;
    scene.add(sun);
    // slab under everything + shadow-catching floor
    slab = new THREE.Mesh(new THREE.BoxGeometry(COLS * TW + .5, .5, ROWS * TD + .5), new THREE.MeshStandardMaterial({ roughness: .6, metalness: .2 }));
    slab.position.y = -.25; slab.receiveShadow = true; scene.add(slab);
    inner = new THREE.Mesh(new THREE.PlaneGeometry((COLS - 2) * TW, (ROWS - 2) * TD), new THREE.MeshStandardMaterial({ roughness: .9 }));
    inner.rotation.x = -Math.PI / 2; inner.position.y = .003; inner.receiveShadow = true; scene.add(inner);
    floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.ShadowMaterial({ opacity: .35 }));
    floor.rotation.x = -Math.PI / 2; floor.position.y = -.5; floor.receiveShadow = true; scene.add(floor);

    const boxGeo = new THREE.BoxGeometry(TW * .94, H, TD * .94), arrowGeo = new THREE.ConeGeometry(.17, .42, 16);
    MAP.split('').forEach((c, i) => {
      const cv = document.createElement('canvas'); cv.width = 256; cv.height = 302;
      const t = { c, i, canvas: cv, tex: tex(cv), pos: tilePos(i), lift: 0, fl: 0, em: 0, bumpT: -9, glowOn: false, pick: false, turn: false };
      const side = new THREE.MeshStandardMaterial({ roughness: .7 });
      t.top = new THREE.MeshStandardMaterial({ map: t.tex, roughness: .45, metalness: .05, emissive: new THREE.Color('#ffffff'), emissiveIntensity: 0 });
      t.side = side;
      t.mesh = new THREE.Mesh(boxGeo, [side, side, t.top, side, side, side]);
      t.mesh.position.set(t.pos.x, H / 2, t.pos.z); t.mesh.castShadow = t.mesh.receiveShadow = true; t.mesh.userData.i = i;
      scene.add(t.mesh);
      if (c === 'S') {
        const k = [0, 15, 23, 38].indexOf(i), dir = [[1,0],[0,1],[-1,0],[0,-1]][k];
        t.arrow = new THREE.Mesh(arrowGeo, new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#ffffff', emissiveIntensity: .4 }));
        if (dir[0]) t.arrow.rotation.z = -Math.PI / 2 * dir[0]; else t.arrow.rotation.x = Math.PI / 2 * dir[1];
        t.dir = dir; t.arrow.castShadow = true; scene.add(t.arrow);
      } else {
        t.spr = new THREE.Sprite(new THREE.SpriteMaterial({ map: emoji(INFO[c][0]), transparent: true, depthWrite: false }));
        t.spr.scale.set(.78, .78, 1); scene.add(t.spr);
      }
      tiles.push(t);
    });
    // particles
    const N = 300, geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(N * 3), 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(N * 3), 3));
    partPoints = new THREE.Points(geo, new THREE.PointsMaterial({ size: .16, vertexColors: true, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
    partPoints.frustumCulled = false; partPoints.userData = { N, vel: new Float32Array(N * 3), life: new Float32Array(N), col: new Float32Array(N * 3), next: 0 };
    scene.add(partPoints);

    controls = new THREE.OrbitControls(camera, canvas);
    Object.assign(controls, { enablePan: false, enableDamping: true, dampingFactor: .08, rotateSpeed: .6 });
    Object.assign(controls, { minPolarAngle: .15, maxPolarAngle: 1.2, minAzimuthAngle: -.8, maxAzimuthAngle: .8 });
    raycaster = new THREE.Raycaster();
    canvas.addEventListener('pointermove', onMove);
    canvas.addEventListener('pointerdown', e => { pDown = [e.clientX, e.clientY]; });
    canvas.addEventListener('pointerup', onUp);
    canvas.addEventListener('dblclick', () => { if (fpOn) look = 0; else fit(); });
    let lastX = null;
    canvas.addEventListener('pointerdown', e => { lastX = e.clientX; });
    canvas.addEventListener('pointerup', () => { lastX = null; });
    canvas.addEventListener('pointercancel', () => { lastX = null; });
    canvas.addEventListener('pointermove', e => { if (fpOn && e.buttons && lastX !== null) { look += (e.clientX - lastX) * .006; lastX = e.clientX; } }); // drag to look around (mouse and touch)
    fpBtn = document.createElement('button');
    fpBtn.id = 'fpview'; fpBtn.textContent = '👁 First person'; fpBtn.title = 'See the board from your pawn (V)';
    fpBtn.onclick = toggleFirst; cont.append(fpBtn);
    const reset = document.createElement('button');
    reset.id = 'resetview'; reset.textContent = '⟲ View'; reset.title = 'Reset camera (or double-click the board)'; reset.onclick = () => { if (fpOn) look = 0; else fit(); };
    cont.append(reset);
    new ResizeObserver(resize).observe(canvas);
    retheme();
    requestAnimationFrame(tick);
  }
  let inner;

  function resize() {
    const w = renderer.domElement.clientWidth, h = renderer.domElement.clientHeight;
    if (w < 10 || h < 10 || !renderer) return;
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); fit();
  }
  let home = null, followUntil = 0; // camera position to return to after following a move
  const focus = new THREE.Vector3();
  function follow(now, dt) {
    const moving = S.anim !== 'off' && [...flights.keys()][0];
    if (moving) {
      home = home || { p: camera.position.clone(), t: controls.target.clone() };
      focus.copy(moving.grp.position); followUntil = now + 700;
    }
    if (!home) return;
    const on = now < followUntil, t = on ? home.t.clone().lerp(focus, .6) : home.t;
    const p = on ? home.p.clone().sub(home.t).multiplyScalar(.72).add(t) : home.p;
    const k = 1 - Math.exp(-dt * 4);
    camera.position.lerp(p, k); controls.target.lerp(t, k);
    controls.enabled = false;
    if (!on && camera.position.distanceTo(p) < .03) { camera.position.copy(p); controls.target.copy(t); home = null; controls.enabled = true; }
  }
  function fit() {
    home = null; controls.enabled = true;
    const vt = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)), a = camera.aspect;
    const d = Math.max((COLS * TW / 2 + .5) / (vt * a), (ROWS * TD / 2 + .4) / vt * .92) * 1.12;
    const ph = .8;
    controls.minDistance = d * .5; controls.maxDistance = d * 1.4;
    controls.target.set(0, 0, .25);
    camera.position.set(0, d * Math.cos(ph), d * Math.sin(ph) + .25);
    controls.update();
  }
  let logLines = [], logKey = '';
  function fitText(g, s, w) { if (g.measureText(s).width <= w) return s; while (s.length > 1 && g.measureText(s + '…').width > w) s = s.slice(0, -1); return s + '…'; }
  function drawFloor() {
    const tile = new THREE.Color(css('--tile')), bg = new THREE.Color(css('--bg'));
    inner.material.color.set('#ffffff');
    const fc = document.createElement('canvas'); fc.width = 1024; fc.height = 600; const g = fc.getContext('2d');
    const gr = g.createRadialGradient(512, 300, 40, 512, 300, 560); gr.addColorStop(0, '#' + bg.clone().lerp(tile, .9).getHexString()); gr.addColorStop(1, '#' + bg.getHexString());
    g.fillStyle = gr; g.fillRect(0, 0, 1024, 600);
    g.strokeStyle = css('--line'); g.lineWidth = 3; g.globalAlpha = .35; g.strokeRect(24, 24, 976, 552); g.globalAlpha = 1;
    g.textAlign = 'center';
    if (!logLines.length) {
      g.fillStyle = css('--hi'); g.globalAlpha = .9; g.font = 'bold 120px Georgia,serif'; g.fillText('Mega Pointer', 512, 320);
      g.globalAlpha = .6; g.font = `64px ${EMOJI_FONT}`; g.fillText('🎲  💣  🔫', 512, 440);
    } else {
      g.fillStyle = css('--hi'); g.font = 'bold 34px Georgia,serif'; g.fillText('MOVE HISTORY', 512, 78);
      g.fillStyle = css('--line'); g.fillRect(250, 92, 524, 3);
      const rows = logLines.slice(-9).reverse();
      rows.forEach((r, i) => {
        const y = 118 + i * 54;
        g.globalAlpha = Math.max(.25, 1 - i * .085);
        if (i === 0) { g.fillStyle = css('--hi'); g.globalAlpha = .22; g.beginPath(); g.roundRect(46, y - 4, 932, 50, 12); g.fill(); g.globalAlpha = 1; }
        g.fillStyle = r.color; g.beginPath(); g.arc(84, y + 21, 20, 0, 7); g.fill();
        g.strokeStyle = '#fff'; g.lineWidth = 3; g.stroke();
        g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = `bold 22px ${EMOJI_FONT}`; g.fillText(r.glyph, 84, y + 30);
        g.textAlign = 'left'; g.fillStyle = css('--ink'); g.font = 'bold 28px "Segoe UI",sans-serif';
        const nm = fitText(g, r.name, 200); g.fillText(nm, 120, y + 31);
        const nx = 120 + g.measureText(nm).width + 12;
        g.font = `28px "Segoe UI",system-ui,sans-serif,${EMOJI_FONT.replace(/^"Segoe UI Emoji",/, '"Segoe UI Emoji",')}`; g.fillText(fitText(g, r.text, 970 - nx), nx, y + 31);
        g.globalAlpha = 1;
      });
    }
    if (inner.material.map) inner.material.map.dispose();
    inner.material.map = tex(fc); inner.material.needsUpdate = true;
  }
  function retheme() {
    if (!renderer) return;
    const tile = new THREE.Color(css('--tile')), bg = new THREE.Color(css('--bg')), line = new THREE.Color(css('--line'));
    tiles.forEach(t => { drawTop(t); t.side.color.copy(tile).multiplyScalar(.55); t.hi = new THREE.Color(css('--hi')); });
    slab.material.color.copy(line).multiplyScalar(.6);
    drawFloor();
    tokens.forEach(k => k.ring.material.color.set(css('--hi')));
  }

  // ----- tokens -----
  function glyphTex(p) {
    const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
    g.fillStyle = p.color; g.beginPath(); g.arc(64, 64, 56, 0, 7); g.fill();
    g.strokeStyle = '#fff'; g.lineWidth = 8; g.stroke();
    g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `bold 66px ${EMOJI_FONT}`;
    g.fillText(glyph(p), 64, 70);
    return tex(c);
  }
  function makeToken(p) {
    const grp = new THREE.Group();
    const pts = [[0,0],[.27,0],[.27,.05],[.2,.1],[.12,.3],[.11,.4],[.17,.46],[.0,.46]].map(([x, y]) => new THREE.Vector2(x, y));
    const mat = new THREE.MeshStandardMaterial({ color: p.color, roughness: .3, metalness: .25 });
    const body = new THREE.Mesh(new THREE.LatheGeometry(pts, 28), mat), head = new THREE.Mesh(new THREE.SphereGeometry(.17, 24, 18), mat);
    head.position.y = .58; body.castShadow = head.castShadow = true;
    const label = new THREE.Sprite(new THREE.SpriteMaterial({ map: glyphTex(p), transparent: true, depthTest: false }));
    label.scale.set(.46, .46, 1); label.position.y = 1.1; label.renderOrder = 5;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(.36, .035, 8, 40), new THREE.MeshBasicMaterial({ color: css('--hi') }));
    ring.rotation.x = Math.PI / 2; ring.position.y = .03;
    grp.add(body, head, label, ring); scene.add(grp);
    return { grp, label, ring, tile: -1, p, mat };
  }
  function slot(i, n, k) {
    const b = tilePos(i), y = H;
    if (n < 2) return new THREE.Vector3(b.x, y, b.z + .1);
    const a = Math.PI * 2 * k / n + .6;
    return new THREE.Vector3(b.x + Math.cos(a) * .27, y, b.z + .1 + Math.sin(a) * .27);
  }
  const speed = () => (S.anim === 'off' ? 1000 : S.speed || 1);
  function moveTo(k, to, hop) {
    const from = k.grp.position.clone(), t0 = performance.now(), dur = (hop ? 300 : 800) / speed(), arc = hop ? .5 : 2.2;
    let done; const pr = new Promise(r => done = r);
    flights.set(k, pr);
    anims.push(now => {
      const u = Math.min(1, (now - t0) / dur), e = u < .5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
      k.grp.position.lerpVectors(from, to, e); k.grp.position.y = from.y + (to.y - from.y) * e + Math.sin(Math.PI * u) * arc;
      const sq = 1 + Math.sin(Math.PI * u) * .15; k.grp.scale.set(1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq));
      if (u >= 1) { k.grp.scale.set(1, 1, 1); if (k.charred) { k.mat.color.set(k.p.color); k.charred = false; } flights.delete(k); done(); return true; }
    });
    return pr;
  }

  // ----- landing effects -----
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const tween = (dur, fn) => new Promise(res => { const t0 = performance.now(); anims.push(now => { const u = Math.min(1, (now - t0) / dur); fn(u); if (u >= 1) { res(); return true; } }); });
  const easeOutBack = u => 1 + 2.70158 * Math.pow(u - 1, 3) + 1.70158 * Math.pow(u - 1, 2);
  const drop = m => { scene.remove(m); m.geometry && m.geometry.dispose(); m.material && m.material.dispose && m.material.dispose(); };
  function ring(c, color, dur, r1) {
    const m = new THREE.Mesh(new THREE.TorusGeometry(1, .05, 8, 48), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: .9, depthWrite: false }));
    m.rotation.x = Math.PI / 2; m.position.set(c.x, H + .06, c.z); scene.add(m);
    return tween(dur, u => { const s = .2 + (r1 - .2) * (1 - Math.pow(1 - u, 2)); m.scale.set(s, s, s); m.material.opacity = .9 * (1 - u); }).then(() => drop(m));
  }
  function ball(c, color, dur, r1) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: .9, depthWrite: false }));
    m.position.set(c.x, H + .35, c.z); scene.add(m);
    return tween(dur, u => { const s = .3 + (r1 - .3) * (1 - Math.pow(1 - u, 3)); m.scale.set(s, s, s); m.material.opacity = .9 * (1 - u); }).then(() => drop(m));
  }
  function beam(c, color, dur) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(.55, 6, .55), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: .55, depthWrite: false, blending: THREE.AdditiveBlending }));
    m.position.set(c.x, H + 3, c.z); scene.add(m);
    return tween(dur, u => { m.scale.set(1 - u * .7, 1, 1 - u * .7); m.material.opacity = .55 * (1 - u); }).then(() => drop(m));
  }
  function popIcon(c, ch, size, dur) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: emoji(ch), transparent: true, depthTest: false })); s.renderOrder = 6; scene.add(s);
    return tween(dur, u => { const k = u < .25 ? easeOutBack(u / .25) : 1; s.scale.set(size * k, size * k, 1); s.position.set(c.x, H + .9 + u * 1.1, c.z); s.material.opacity = u > .6 ? 1 - (u - .6) / .4 : 1; })
      .then(() => { scene.remove(s); s.material.dispose(); });
  }
  function debris(k, p0, n) {
    const bits = [];
    for (let i = 0; i < n; i++) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(.11, .11, .11), new THREE.MeshStandardMaterial({ color: i % 3 ? k.p.color : '#222' }));
      m.position.copy(p0); m.position.y += .3; m.castShadow = true; scene.add(m);
      const a = Math.random() * 6.283, s = 1.5 + Math.random() * 2.5;
      bits.push({ m, v: new THREE.Vector3(Math.cos(a) * s, 3 + Math.random() * 3.5, Math.sin(a) * s), r: new THREE.Vector3(Math.random() * 12, Math.random() * 12, Math.random() * 12) });
    }
    return tween(1300, u => {
      const t = u * 1.3;
      bits.forEach(({ m, v, r }) => {
        m.position.set(p0.x + v.x * t, Math.max(H + .05, p0.y + .3 + v.y * t - 4.5 * t * t), p0.z + v.z * t);
        m.rotation.set(r.x * t, r.y * t, r.z * t); m.scale.setScalar(u > .75 ? 1 - (u - .75) * 4 : 1);
      });
    }).then(() => bits.forEach(({ m }) => drop(m)));
  }
  function emit(x, y, z, color, n, spread, up) {
    const d = partPoints.userData, pos = partPoints.geometry.attributes.position, col = new THREE.Color(color);
    for (let q = 0; q < n; q++) {
      const j = d.next = (d.next + 1) % d.N, a = Math.random() * 6.283, s = Math.random() * spread;
      pos.setXYZ(j, x, y, z);
      d.vel[j * 3] = Math.cos(a) * s; d.vel[j * 3 + 1] = up * (.6 + Math.random() * .8); d.vel[j * 3 + 2] = Math.sin(a) * s;
      d.col[j * 3] = col.r; d.col[j * 3 + 1] = col.g; d.col[j * 3 + 2] = col.b; d.life[j] = .8 + Math.random() * .4;
    }
  }
  const reset = (k, p0) => { const g = k.grp; g.position.copy(p0); g.rotation.set(0, 0, 0); g.scale.set(1, 1, 1); g.visible = true; k.mat.emissive.setRGB(0, 0, 0); };
  async function fxBomb(k) {
    const g = k.grp, p0 = g.position.clone(), m = k.mat;
    await tween(520, u => { const s = 1 + .55 * u * u; g.scale.set(s, s, s); g.position.x = p0.x + Math.sin(u * 70) * .045 * (1 + u * 2); m.emissive.setRGB(u * 1.5, u * .2, 0); });
    reset(k, p0); g.visible = false;
    const c = new THREE.Vector3(p0.x, 0, p0.z);
    api.burst(k.tile, '#ff9a2a', 100, 1.7); api.burst(k.tile, '#ffe08a', 50, 2.3); api.shake(1);
    ring(c, '#ffb347', 700, 2.6); ring(c, '#ff4a1a', 520, 1.7); ball(c, '#ff8a1a', 600, 1.6); debris(k, p0, 16);
    await sleep(650);
    g.visible = true; m.color.set('#1a1512'); k.charred = true;
    await tween(260, u => { const s = easeOutBack(u); g.scale.set(s, s, s); });
  }
  async function fxFire(k) {
    const g = k.grp, p0 = g.position.clone(), m = k.mat, c0 = new THREE.Color(k.p.color), dark = new THREE.Color('#1a1512');
    let last = 0;
    ring(new THREE.Vector3(p0.x, 0, p0.z), '#ff6a1a', 600, 1.4);
    await tween(1500, u => {
      m.color.copy(c0).lerp(dark, Math.min(1, u * 1.4));
      m.emissive.setRGB((.9 + .3 * Math.sin(u * 55)) * (1 - u * .5), (.35 + .2 * Math.sin(u * 37)) * (1 - u * .5), 0);
      g.position.y = p0.y + Math.abs(Math.sin(u * Math.PI * 8)) * .2; g.rotation.z = Math.sin(u * 45) * .14;
      const now = performance.now();
      if (now - last > 35) { last = now; for (const col of ['#ff5a1a', '#ffb02a', '#ffe36a']) emit(g.position.x + (Math.random() - .5) * .3, g.position.y + .25 + Math.random() * .4, g.position.z + (Math.random() - .5) * .3, col, 1, .5, 2.4); }
    });
    reset(k, p0); k.charred = true; m.color.copy(dark);
  }
  async function fxJackpot(k) {
    const g = k.grp, p0 = g.position.clone(), m = k.mat, c = new THREE.Vector3(p0.x, 0, p0.z);
    api.burst(k.tile, '#ffd24a', 90, 1.2); ring(c, '#ffd24a', 750, 2.1); ring(c, '#fff2a8', 520, 1.3); beam(c, '#ffe27a', 950); popIcon(c, '🎁', 1.3, 1100);
    await tween(950, u => { const s = Math.sin(u * Math.PI); g.position.y = p0.y + Math.abs(Math.sin(u * Math.PI * 2)) * .75; g.rotation.y = u * Math.PI * 4; m.emissive.setRGB(s, .8 * s, .1 * s); });
    reset(k, p0);
  }
  async function fxBullet(k) {
    const g = k.grp, p0 = g.position.clone(), c = new THREE.Vector3(p0.x, 0, p0.z);
    api.burst(k.tile, '#ffe9a0', 26, .7); ring(c, '#d0d6e0', 500, 1.3); popIcon(c, '🔫', 1.1, 900);
    await tween(500, u => { g.rotation.y = u * Math.PI * 2; g.position.y = p0.y + Math.sin(u * Math.PI) * .4; });
    reset(k, p0);
  }
  async function fxRisk(k) {
    const g = k.grp, p0 = g.position.clone(), m = k.mat, c = new THREE.Vector3(p0.x, 0, p0.z);
    ring(c, '#a35cff', 600, 1.8); setTimeout(() => ring(c, '#d9b8ff', 500, 1.2), 200); popIcon(c, '🎲', 1.5, 900);
    await tween(700, u => { const s = Math.sin(u * Math.PI); g.position.x = p0.x + Math.sin(u * 50) * .04 * s; m.emissive.setRGB(.5 * s, .1 * s, .9 * s); });
    reset(k, p0);
  }
  async function fxTpOut(k) {
    const g = k.grp, p0 = g.position.clone(), c = new THREE.Vector3(p0.x, 0, p0.z);
    ring(c, '#4ff', 600, 1.6); setTimeout(() => ring(c, '#bff', 500, 1), 150); api.burst(k.tile, '#4ff', 50);
    await tween(560, u => { const s = Math.max(.001, 1 - u); g.scale.set(s, 1 + u * .8, s); g.rotation.y = u * Math.PI * 6; g.position.y = p0.y + u * .9; });
    g.rotation.set(0, 0, 0); g.position.copy(p0); g.scale.setScalar(.001); k.noFly = true;
  }
  function appear(k) {
    const g = k.grp, c = new THREE.Vector3(g.position.x, 0, g.position.z); g.visible = true;
    ring(c, '#4ff', 600, 1.8); api.burst(k.tile, '#4ff', 50);
    const pr = tween(520, u => { const s = Math.max(.001, easeOutBack(u)); g.scale.set(s, s, s); g.rotation.y = (1 - u) * Math.PI * 4; })
      .then(() => { g.rotation.y = 0; g.scale.set(1, 1, 1); flights.delete(k); });
    flights.set(k, pr);
  }
  async function fxX(k) {
    const g = k.grp, y = g.position.y;
    api.burst(k.tile, '#9aa0aa', 14, .5);
    await tween(300, u => { const s = Math.sin(u * Math.PI); g.scale.set(1 + .15 * s, 1 - .2 * s, 1 + .15 * s); });
    g.scale.set(1, 1, 1);
  }
  async function fxTurbo(k) {
    const g = k.grp, p0 = g.position.clone(), c = new THREE.Vector3(p0.x, 0, p0.z);
    api.burst(k.tile, '#fbbf24', 60, 1.4); ring(c, '#fbbf24', 600, 2); ring(c, '#fff3b0', 450, 1.2); popIcon(c, '⚡', 1.4, 900);
    await tween(600, u => { g.position.y = p0.y + Math.sin(u * Math.PI) * .5; g.rotation.y = u * Math.PI * 4; });
    reset(k, p0);
  }
  async function fxPhase(k) {
    const g = k.grp, p0 = g.position.clone(), m = k.mat, c = new THREE.Vector3(p0.x, 0, p0.z);
    ring(c, '#a5b4fc', 650, 1.7); api.burst(k.tile, '#c7d2fe', 40, .9); popIcon(c, '👻', 1.4, 900);
    await tween(700, u => { const s = Math.sin(u * Math.PI); g.position.y = p0.y + s * .3; m.emissive.setRGB(.35 * s, .35 * s, .9 * s); });
    reset(k, p0);
  }
  async function fxMirror(k) {
    const g = k.grp, p0 = g.position.clone(), c = new THREE.Vector3(p0.x, 0, p0.z);
    ring(c, '#38bdf8', 600, 1.7); setTimeout(() => ring(c, '#bae6fd', 450, 1.1), 150); api.burst(k.tile, '#7dd3fc', 36, 1); popIcon(c, '🔁', 1.4, 900);
    await tween(650, u => { g.rotation.y = u * Math.PI * 2; });
    reset(k, p0);
  }
  async function fxSabo(k) {
    const g = k.grp, p0 = g.position.clone(), m = k.mat, c = new THREE.Vector3(p0.x, 0, p0.z);
    ring(c, '#f43f5e', 650, 1.9); api.burst(k.tile, '#fb7185', 50, 1.1); popIcon(c, '💀', 1.4, 1000); api.shake(.6);
    await tween(600, u => { const s = Math.sin(u * Math.PI); g.position.x = p0.x + Math.sin(u * 60) * .05 * s; m.emissive.setRGB(.9 * s, .05 * s, .2 * s); });
    reset(k, p0);
  }
  async function fxSwap(k) {
    const g = k.grp, p0 = g.position.clone(), c = new THREE.Vector3(p0.x, 0, p0.z);
    ring(c, '#e879f9', 600, 1.7); api.burst(k.tile, '#f0abfc', 44, 1.1); popIcon(c, '🔀', 1.4, 900);
    await tween(600, u => { g.position.y = p0.y + Math.sin(u * Math.PI) * .45; g.rotation.y = u * Math.PI * 2; });
    reset(k, p0);
  }
  async function fxStart(k) { ring(new THREE.Vector3(k.grp.position.x, 0, k.grp.position.z), '#5b8dff', 600, 1.5); }
  api.fx = (type, pid) => {
    const k = tokens.get(pid);
    if (!k || !renderer || S.anim === 'off' || document.documentElement.dataset.view !== 'full') return Promise.resolve();
    const f = { B: fxBomb, F: fxFire, J: fxJackpot, U: fxBullet, D: fxRisk, Tout: fxTpOut, X: fxX, S: fxStart, C: fxStart, R: fxTurbo, P: fxPhase, M: fxMirror, Z: fxSabo, W: fxSwap }[type];
    return f ? f(k) : Promise.resolve();
  };

  // a glowing bullet from one square to another
  api.shot = async (from, to) => {
    if (!renderer || !tiles[from] || !tiles[to]) return;
    const a = tilePos(from), b = tilePos(to), m = new THREE.Mesh(new THREE.SphereGeometry(.14, 12, 12), new THREE.MeshBasicMaterial({ color: '#ffe066' }));
    scene.add(m);
    api.burst(from, '#ffb347', 18, .5);
    await tween(450, u => m.position.set(a.x + (b.x - a.x) * u, H + .5, a.z + (b.z - a.z) * u));
    scene.remove(m); m.geometry.dispose(); m.material.dispose();
    api.burst(to, '#ff4d3d', 45, 1); api.shake(.25);
  };

  // moves the squares, table and history panel onto the chosen map
  function arrange() {
    if (!tiles.length || built === BOARD) return;
    built = BOARD;
    const m = MAPS[BOARD], wx = c => (c - 8.5) * TW, wz = r => (r - 5) * TD;
    const box = (c1, c2, r1, r2) => ({ w: (c2 - c1 + 1) * TW, d: (r2 - r1 + 1) * TD, x: wx((c1 + c2) / 2), z: wz((r1 + r2) / 2) });
    tiles.forEach(t => {
      t.pos = tilePos(t.i); t.mesh.position.set(t.pos.x, H / 2, t.pos.z);
      if (!t.arrow) return;
      const d = tilePos((t.i + 1) % tiles.length).sub(t.pos).normalize();
      t.dir = [d.x, d.z]; t.arrow.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d);
    });
    pieces.forEach(p => { scene.remove(p); p.geometry.dispose(); });
    slab.visible = false;
    pieces = m.rects.map((r, i) => {
      const b = box(...r), p = new THREE.Mesh(new THREE.BoxGeometry(b.w + .5, .5, b.d + .5), slab.material);
      p.position.set(b.x, -.25 - i * .002, b.z); p.receiveShadow = true; scene.add(p);
      return p;
    });
    const b = box(...m.inner);
    inner.geometry.dispose(); inner.geometry = new THREE.PlaneGeometry(b.w, b.d);
    inner.position.set(b.x, .003, b.z);
    tokens.forEach(k => { k.tile = -1; });
  }

  // ----- public: called every drawBoard -----
  // ----- first person: the camera rides at the eyes of your pawn, facing the way you move -----
  let first = false, fpOn = false, look = 0, fpBtn = null;
  const FLAT = .04; // height of a square that lies flat (the one you stand on and the one in front of you)
  const meTok = () => tokens.get((typeof mySeatId === 'function' ? mySeatId() : null) ?? curId);
  const eye = new THREE.Vector3(), ahead = new THREE.Vector3();
  function toggleFirst() {
    first = !first; look = 0;
    fpBtn.textContent = first ? '🗺 Overhead' : '👁 First person';
  }
  addEventListener('keydown', e => {
    if (fpBtn && e.code === 'KeyV' && !e.repeat && !e.ctrlKey && !e.target.closest('input, textarea, select, dialog') && document.documentElement.dataset.view === 'full') toggleFirst();
  });
  function setFov(f) { camera.fov = f; camera.updateProjectionMatrix(); }
  function firstPerson(dt) {
    const me = meTok();
    // while a square has to be clicked (Jetpack, TP), go overhead so every square can be seen
    const on = first && !pickOk && !!me && me.tile >= 0 && !me.p.out;
    tokens.forEach(k => { k.grp.visible = !k.p.out && !(on && k === me); });
    if (!on) {
      if (fpOn) { fpOn = false; setFov(36); fit(); }
      return false;
    }
    const at = me.grp.position, dir = tilePos((me.tile + 1) % MAP.length).sub(tilePos(me.tile)).normalize();
    if (!fpOn) { fpOn = true; home = null; controls.enabled = false; setFov(68); ahead.copy(dir); eye.copy(at); }
    const k = 1 - Math.exp(-dt * 6);
    eye.lerp(at, k); ahead.lerp(dir, k).normalize();
    const d = ahead.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), -look);
    camera.position.set(eye.x - d.x * .7, eye.y + 1.5, eye.z - d.z * .7);
    camera.lookAt(eye.x + d.x * 2.7, H + .15, eye.z + d.z * 2.7);
    return true;
  }

  api.sync = (G, cur, ok, cb) => {
    api.ensure();
    if (!renderer) return;
    arrange();
    pickOk = ok; pickCb = cb;
    const list = G ? G.players : null;
    if (list !== players) {
      tokens.forEach(k => scene.remove(k.grp)); tokens.clear(); flights.clear(); players = list;
      if (list) list.forEach(p => tokens.set(p.id, makeToken(p)));
    }
    curId = G && cur ? cur.id : -1;
    const by = {};
    if (list) list.forEach(p => { if (!p.out) (by[p.pos] = by[p.pos] || []).push(p); });
    tokens.forEach((k, pid) => {
      const p = k.p; k.grp.visible = !p.out;
      const grp = by[p.pos] || [], to = slot(p.pos, grp.length, grp.indexOf(p));
      if (k.tile < 0) { k.grp.position.copy(to); k.tile = p.pos; }
      else if (k.tile !== p.pos && k.noFly) { k.noFly = false; k.tile = p.pos; k.grp.position.copy(to); appear(k); }
      else if (k.tile !== p.pos) {
        const hop = ((p.pos - k.tile + MAP.length) % MAP.length) === 1; k.tile = p.pos;
        k.target = to; moveTo(k, to, hop);
      } else if (!flights.has(k)) { k.target = to; if (k.grp.position.distanceTo(to) > .01) moveTo(k, to, true); }
      k.ring.visible = pid === curId;
    });
    tiles.forEach(t => { t.pick = !!(ok && ok(t.i)); t.turn = !!(list && cur && cur.pos === t.i && !cur.out); });
  };
  // A real die thrown onto the middle of the 3D board; face n ends on top.
  let thrown = null;
  api.throwDie = (n, ms) => {
    api.ensure();
    if (!renderer) return false;
    const fp = fpOn ? meTok() : null; // first person: the die rolls out over the board in front of your pawn
    if (thrown) scene.remove(thrown);
    const face = v => {
      const c = document.createElement('canvas'); c.width = c.height = 128;
      const g = c.getContext('2d'); g.fillStyle = '#f4f1ea'; g.fillRect(0, 0, 128, 128);
      g.strokeStyle = '#b9b3a6'; g.lineWidth = 8; g.strokeRect(0, 0, 128, 128); g.fillStyle = '#161616';
      PIPS[v].forEach(p => { g.beginPath(); g.arc(30 + (p - 1) % 3 * 34, 30 + Math.floor((p - 1) / 3) * 34, 13, 0, 7); g.fill(); });
      return new THREE.MeshStandardMaterial({ map: tex(c), roughness: .35 });
    };
    const size = fp ? .8 : 1.3, die = thrown = new THREE.Mesh(new THREE.BoxGeometry(size, size, size), [3, 4, 1, 6, 2, 5].map(face));
    die.castShadow = true; scene.add(die);
    const up = new THREE.Vector3(0, 1, 0), normal = { 1:[0,1,0], 6:[0,-1,0], 3:[1,0,0], 4:[-1,0,0], 2:[0,0,1], 5:[0,0,-1] }[n];
    const Q = die.quaternion.constructor; // the bundle does not export Quaternion
    const end = new Q().setFromAxisAngle(up, .5).multiply(new Q().setFromUnitVectors(new THREE.Vector3(...normal), up));
    const axis = new THREE.Vector3(1, .4, .8).normalize(), start = performance.now();
    let fwd, side, rest;
    if (fp) {
      const a = tilePos((fp.tile + 1) % MAP.length).sub(tilePos(fp.tile)).normalize();
      fwd = a.clone().applyAxisAngle(up, -look); side = new THREE.Vector3(fwd.z, 0, -fwd.x);
      rest = fp.grp.position.clone().add(new THREE.Vector3(fwd.x * 1.05, 0, fwd.z * 1.05)); // lands on the flat square in front
    }
    const step = () => {
      if (die !== thrown) return;
      const u = ms ? Math.min(1, (performance.now() - start) / ms) : 1, left = (1 - u) ** 2;
      if (fp) { // rolls in from the far right of the board and settles on the square ahead
        const hi = FLAT + size / 2 + (H - FLAT) * Math.min(1, left * 4);
        die.position.set(rest.x + (fwd.x * 3.2 + side.x * 1.4) * left, hi + 1.8 * left * Math.abs(Math.cos(u * Math.PI * 2.5)), rest.z + (fwd.z * 3.2 + side.z * 1.4) * left);
      } else die.position.set(5 * left, size / 2 + 4 * left * Math.abs(Math.cos(u * Math.PI * 2.5)), 1.2 + 2.5 * left);
      die.quaternion.setFromAxisAngle(axis, left * Math.PI * 7).multiply(end);
      if (u < 1) requestAnimationFrame(step);
    };
    step();
    setTimeout(() => { if (thrown === die) thrown = null; scene.remove(die); die.geometry.dispose(); die.material.forEach(m => { m.map.dispose(); m.dispose(); }); }, ms + (fp ? 800 : 1500));
    return true;
  };
  api.uncharr = pid => { const k = tokens.get(pid); if (k && k.charred) { k.mat.color.set(k.p.color); k.charred = false; } }; // survived a hit: back to normal colour
  api.settled = () => Promise.all([...flights.values()]);
  api.glow = (c, on) => tiles.forEach(t => { if (t.c === c) t.glowOn = on; });
  api.bump = i => { if (tiles[i]) tiles[i].bumpT = performance.now(); };
  api.retheme = retheme;
  api.remap = () => {
    if (!tiles.length) return;
    arrange();
    tiles.forEach(t => { t.c = MAP[t.i]; if (t.spr) t.spr.material.map = emoji(INFO[t.c][0]); });
    retheme();
  };
  api.setLog = lines => {
    const last = lines[lines.length - 1], key = lines.length + '|' + (last ? last.name + last.text : '');
    if (key === logKey) return;
    logKey = key; logLines = lines.slice(-9);
    if (renderer) drawFloor();
  };
  api.burst = (i, color, n = 40, power = 1) => {
    if (!partPoints || !tiles[i] || S.anim === 'off') return;
    const d = partPoints.userData, pos = partPoints.geometry.attributes.position, col = new THREE.Color(color), p = tilePos(i);
    for (let k = 0; k < n; k++) {
      const j = d.next = (d.next + 1) % d.N, a = Math.random() * 6.283, s = (.8 + Math.random() * 2.2) * power;
      pos.setXYZ(j, p.x, H + .2, p.z);
      d.vel[j * 3] = Math.cos(a) * s; d.vel[j * 3 + 1] = 2 + Math.random() * 3.5 * power; d.vel[j * 3 + 2] = Math.sin(a) * s;
      d.col[j * 3] = col.r; d.col[j * 3 + 1] = col.g; d.col[j * 3 + 2] = col.b; d.life[j] = 1;
    }
  };
  api.shake = a => { if (S.anim !== 'off') shake = a; };

  // ----- picking -----
  function rayTile(e) {
    const r = renderer.domElement.getBoundingClientRect();
    raycaster.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), camera);
    const hit = raycaster.intersectObjects(tiles.map(t => t.mesh))[0];
    return hit ? hit.object.userData.i : -1;
  }
  function onMove(e) { hover = rayTile(e); renderer.domElement.style.cursor = hover >= 0 && tiles[hover].pick ? 'pointer' : ''; }
  function onUp(e) {
    if (!pDown || Math.hypot(e.clientX - pDown[0], e.clientY - pDown[1]) > 6) return;
    const i = rayTile(e);
    if (i >= 0 && tiles[i].pick && pickCb) pickCb(i);
  }

  // ----- frame loop -----
  function tick(now) {
    requestAnimationFrame(tick);
    if (renderer.domElement.clientWidth < 10 || document.documentElement.dataset.view !== 'full') return;
    const dt = Math.min(.05, (now - lastT) / 1000 || .016); lastT = now;
    const T = now / 1000, idle = S.anim === 'full' && S.icons;
    for (let i = anims.length - 1; i >= 0; i--) if (anims[i](now)) anims.splice(i, 1);
    const meK = fpOn ? meTok() : null, flatA = meK && meK.tile >= 0 ? meK.tile : -1, flatB = flatA < 0 ? -1 : (flatA + 1) % MAP.length;
    tiles.forEach(t => {
      const bu = Math.min(1, (now - t.bumpT) / 450), bump = bu < 1 ? Math.sin(bu * Math.PI) * .2 : 0;
      const target = (t.glowOn ? .28 : 0) + (t.pick ? .1 + (hover === t.i ? .22 : 0) : 0) + bump;
      t.lift += (target - t.lift) * Math.min(1, dt * 12);
      // first person: the square under your pawn and the one right in front of it lie flat, all others stay raised
      t.fl += ((flatA === t.i || flatB === t.i ? 1 : 0) - t.fl) * Math.min(1, dt * 9);
      const sy = 1 - t.fl * (1 - FLAT / H);
      const emT = t.glowOn ? .6 : t.pick ? (hover === t.i ? .75 : .25 + .2 * Math.sin(T * 5)) : t.turn ? .22 : 0;
      t.em += (emT - t.em) * Math.min(1, dt * 10);
      t.top.emissive.copy(t.hi); t.top.emissiveIntensity = t.em;
      t.mesh.scale.y = sy; t.mesh.position.y = H * sy / 2 + t.lift;
      const y0 = H * sy + t.lift;
      if (t.arrow) {
        const o = idle ? (.5 + .5 * Math.sin(T * 6.3)) * .16 : 0;
        t.arrow.position.set(t.pos.x + t.dir[0] * (o - .02), y0 + .3, t.pos.z + t.dir[1] * (o - .02) * TD);
      } else if (t.spr) {
        const ph = t.i * .41, s = t.spr, m = s.material; let y = .55, rot = 0, sc = .78, op = 1, dx = 0;
        if (idle) switch (t.c) {
          case 'J': y += Math.sin(T * 3.9 + ph) * .09; rot = Math.sin(T * 3.9 + ph) * .12; break;
          case 'F': sc *= 1 + .12 * Math.abs(Math.sin(T * 6 + ph * 3)); y += .03 * Math.sin(T * 9 + ph); break;
          case 'B': rot = Math.sin(T * 5 + ph) * .18; sc *= 1 + .06 * Math.sin(T * 5 + ph); break;
          case 'T': rot = T * 1.8; break;
          case 'U': { const o = Math.pow(Math.max(0, Math.sin(T * 2.9 + ph)), 8); dx = -.14 * o; rot = -o * .5; break; }
          case 'D': { const k = (T / 2.6 + ph) % 1; if (k > .6 && k < .8) { const u = (k - .6) / .2; rot = u * 6.283; y += Math.sin(u * Math.PI) * .22; } break; }
          case 'X': op = .35 + .65 * (.5 + .5 * Math.sin(T * 2.1 + ph)); break;
          case 'R': { const o = Math.pow(Math.max(0, Math.sin(T * 3.2 + ph)), 6); sc *= 1 + .25 * o; rot = o * .3; break; }
          case 'P': y += Math.sin(T * 2 + ph) * .1; op = .55 + .45 * (.5 + .5 * Math.sin(T * 2.4 + ph)); break;
          case 'M': { const q = (T / 3 + ph) % 1; if (q > .7) rot = (q - .7) / .3 * 6.283; break; }
          case 'Z': rot = Math.sin(T * 9 + ph) * .14; sc *= 1 + .05 * Math.sin(T * 7 + ph); break;
          case 'W': dx = Math.sin(T * 2.6 + ph) * .12; rot = Math.sin(T * 2.6 + ph) * .2; break;
        }
        s.position.set(t.pos.x + dx, y0 + y, t.pos.z); s.scale.set(sc, sc, 1); m.rotation = rot; m.opacity = op;
      }
    });
    tokens.forEach(k => { // pawns standing on a flat square sit lower
      if (flights.has(k) || k.tile < 0) return;
      const yt = H - (H - FLAT) * tiles[k.tile].fl;
      k.grp.position.y += (yt - k.grp.position.y) * Math.min(1, dt * 12);
    });
    tokens.forEach(k => {
      k.label.position.y = 1.1 + (idle ? Math.sin(T * 3 + k.p.id) * .05 : 0);
      if (k.ring.visible) { const s = 1 + (idle ? .08 * Math.sin(T * 4) : 0); k.ring.scale.set(s, s, 1); }
    });
    if (partPoints) {
      const d = partPoints.userData, pos = partPoints.geometry.attributes.position, col = partPoints.geometry.attributes.color;
      for (let j = 0; j < d.N; j++) {
        if (d.life[j] <= 0) { col.setXYZ(j, 0, 0, 0); continue; }
        d.life[j] -= dt * 1.1; d.vel[j * 3 + 1] -= 9 * dt;
        pos.setXYZ(j, pos.getX(j) + d.vel[j * 3] * dt, Math.max(H, pos.getY(j) + d.vel[j * 3 + 1] * dt), pos.getZ(j) + d.vel[j * 3 + 2] * dt);
        const l = Math.max(0, d.life[j]); col.setXYZ(j, d.col[j * 3] * l, d.col[j * 3 + 1] * l, d.col[j * 3 + 2] * l);
      }
      pos.needsUpdate = col.needsUpdate = true;
    }
    if (shake > 0.002) { shake *= .9; renderer.domElement.style.transform = `translate(${(Math.random() - .5) * shake * 24}px,${(Math.random() - .5) * shake * 24}px)`; }
    else if (shake) { shake = 0; renderer.domElement.style.transform = ''; }
    if (!firstPerson(dt)) { follow(now, dt); controls.update(); }
    renderer.render(scene, camera);
  }

  let failed = false;
  try { const c = document.createElement('canvas'); api.ok = !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { api.ok = false; }
  api.ensure = () => {
    if (renderer || failed || !api.ok) return;
    try { init(); } catch (err) { failed = true; api.ok = false; console.warn('3D unavailable, using flat board:', err); applySettings(); drawBoard(); }
  };
  return api;
})();
