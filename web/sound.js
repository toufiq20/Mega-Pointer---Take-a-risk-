// Mega Pointer sound engine: every sound is synthesized with Web Audio, so there are no audio files.
const Snd = (() => {
  let ctx, master, sfxBus, musBus, noiseBuf, timer = null, nextT = 0, step = 0;
  const cfg = { master: .8, sfx: .8, music: .35, musicOn: true, mute: false, hover: true };
  const rnd = (a, b) => a + Math.random() * (b - a);

  function make() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain(); sfxBus = ctx.createGain(); musBus = ctx.createGain();
    const comp = ctx.createDynamicsCompressor();
    sfxBus.connect(master); musBus.connect(master); master.connect(comp); comp.connect(ctx.destination);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    vol(true);
  }
  function vol(instant) {
    if (!ctx) return;
    const t = ctx.currentTime, k = instant ? 0.001 : 0.03;
    master.gain.setTargetAtTime(cfg.mute ? 0 : cfg.master, t, k);
    sfxBus.gain.setTargetAtTime(cfg.sfx, t, k);
    musBus.gain.setTargetAtTime(cfg.musicOn ? cfg.music * .5 : 0, t, .08);
  }
  function unlock() {
    if (!ctx) make();
    if (ctx && ctx.state === 'suspended') ctx.resume();
    if (cfg.musicOn) startMusic();
  }
  function set(c) {
    Object.assign(cfg, { master: c.master, sfx: c.sfx, music: c.music, musicOn: c.musicOn, mute: c.mute, hover: c.hover });
    vol();
    if (ctx) cfg.musicOn ? startMusic() : stopMusic();
  }

  function tone(f, d, o = {}) {
    if (!ctx) return;
    const t = ctx.currentTime + (o.at || 0), osc = ctx.createOscillator(), g = ctx.createGain();
    osc.type = o.type || 'sine';
    osc.frequency.setValueAtTime(f, t);
    if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to, t + d);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(o.vol || .3, t + (o.atk || .008));
    g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    osc.connect(g); g.connect(o.bus || sfxBus);
    osc.start(t); osc.stop(t + d + .03);
  }
  function noise(d, o = {}) {
    if (!ctx) return;
    d = Math.min(d, .95);
    const t = ctx.currentTime + (o.at || 0), src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    src.buffer = noiseBuf;
    f.type = o.ft || 'lowpass';
    f.frequency.setValueAtTime(o.f || 1000, t);
    if (o.to) f.frequency.exponentialRampToValueAtTime(o.to, t + d);
    g.gain.setValueAtTime(o.vol || .3, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    src.connect(f); f.connect(g); g.connect(o.bus || sfxBus);
    src.start(t); src.stop(t + d + .03);
  }

  const SFX = {
    click:   () => tone(700, .07, { type: 'triangle', to: 1000, vol: .25 }),
    hover:   () => cfg.hover && tone(1500, .03, { vol: .05 }),
    ping:    () => { tone(880, .09, { type: 'triangle', vol: .15 }); tone(1175, .14, { type: 'triangle', at: .07, vol: .15 }); },
    pop:     () => tone(420, .12, { to: 760, vol: .2 }),
    turn:    () => { tone(660, .18, { type: 'triangle' }); tone(880, .3, { type: 'triangle', at: .12 }); },
    tick:    () => { tone(rnd(300, 800), .03, { type: 'square', vol: .07 }); noise(.03, { ft: 'highpass', f: 3000, vol: .1 }); },
    diceLand:() => { noise(.08, { ft: 'bandpass', f: 2500, vol: .25 }); tone(180, .12, { to: 100, vol: .4 }); tone(260, .08, { at: .09, vol: .25 }); },
    hop:     i => { const k = Math.min(i || 0, 8) * 40; tone(280 + k, .1, { to: 520 + k, vol: .3 }); },
    land:    () => { tone(140, .18, { to: 60, vol: .45 }); noise(.05, { f: 400, vol: .2 }); },
    bomb:    () => { noise(.9, { f: 1800, to: 80, vol: .7 }); tone(110, .8, { to: 28, vol: .7 }); },
    fire:    () => { for (let k = 0; k < 10; k++) noise(rnd(.04, .1), { ft: 'bandpass', f: rnd(2000, 5000), vol: .15, at: k * .05 }); noise(.6, { f: 900, to: 300, vol: .25 }); },
    bullet:  () => { tone(1400, .05, { type: 'square', vol: .12 }); tone(2100, .1, { at: .06, type: 'square', vol: .12 }); },
    shoot:   () => { noise(.14, { ft: 'highpass', f: 1500, vol: .6 }); tone(900, .2, { to: 70, type: 'sawtooth', vol: .3 }); },
    teleport:() => { tone(250, .45, { to: 1800, vol: .3 }); tone(260, .45, { to: 1900, type: 'triangle', vol: .15, at: .02 }); tone(2400, .2, { to: 800, at: .4, vol: .12 }); },
    jackpot: () => { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, .3, { type: 'triangle', at: i * .08, vol: .3 })); noise(.5, { ft: 'highpass', f: 5000, vol: .08, at: .3 }); },
    coin:    () => { tone(988, .08, { type: 'square', vol: .12 }); tone(1319, .35, { type: 'square', at: .07, vol: .12 }); },
    die:     () => tone(330, .5, { to: 80, type: 'sawtooth', vol: .3 }),
    freeze:  () => { [2093, 2637, 3136].forEach((f, i) => tone(f, .35, { type: 'triangle', vol: .1, at: i * .05 })); noise(.3, { ft: 'highpass', f: 6000, vol: .1 }); },
    risk:    () => { tone(196, .3, { type: 'sawtooth', vol: .2 }); tone(185, .5, { type: 'sawtooth', vol: .2, at: .25 }); },
    turbo:   () => { tone(300, .35, { to: 1500, type: 'sawtooth', vol: .2 }); tone(600, .3, { to: 2400, type: 'triangle', at: .08, vol: .15 }); noise(.25, { ft: 'highpass', f: 4000, vol: .1, at: .05 }); },
    phase:   () => { tone(900, .5, { to: 200, type: 'sine', vol: .2 }); tone(1350, .45, { to: 300, type: 'triangle', at: .05, vol: .1 }); },
    mirror:  () => { tone(1568, .25, { type: 'triangle', vol: .18 }); tone(1175, .25, { type: 'triangle', at: .1, vol: .18 }); tone(784, .3, { type: 'triangle', at: .2, vol: .18 }); },
    sabo:    () => { tone(140, .45, { to: 60, type: 'sawtooth', vol: .3 }); noise(.3, { f: 700, to: 150, vol: .25 }); },
    swap:    () => { tone(500, .2, { to: 900, type: 'triangle', vol: .2 }); tone(900, .2, { to: 500, type: 'triangle', at: .15, vol: .2 }); },
    load:    () => tone(200, 1.8, { to: 900, vol: .1, atk: .3 }),
    win:     () => { [523, 659, 784, 1047].forEach((f, i) => tone(f, .35, { type: 'triangle', at: i * .14, vol: .3 })); [523, 659, 784, 1047].forEach(f => tone(f, 1.2, { type: 'triangle', at: .6, vol: .15 })); }
  };
  function play(name, arg) { if (ctx && !cfg.mute && SFX[name]) SFX[name](arg); }

  // Soft generative background loop: arpeggio over Am - F - C - G
  const CHORDS = [[110, [0,3,7,12]], [87.31, [0,4,7,12]], [130.81, [0,4,7,12]], [98, [0,4,7,12]]];
  const PATTERN = [0,1,2,3,2,1,2,3], STEP = .3;
  function musicStep(time, n) {
    const [root, ch] = CHORDS[Math.floor(n / 8) % 4], i = n % 8, at = time - ctx.currentTime;
    if (i === 0) {
      tone(root, 2.2, { at, bus: musBus, vol: .5, atk: .05 });
      ch.slice(0, 3).forEach(s => tone(root * 2 * 2 ** (s / 12), 2.2, { at, bus: musBus, type: 'triangle', vol: .12, atk: .4 }));
    }
    if (i === 4) tone(root, .5, { at, bus: musBus, vol: .35 });
    if (Math.random() > .15) tone(root * 4 * 2 ** (ch[PATTERN[i]] / 12), .28, { at, bus: musBus, type: 'triangle', vol: .22 });
  }
  function sched() { while (nextT < ctx.currentTime + .4) { musicStep(nextT, step++); nextT += STEP; } }
  function startMusic() { if (!ctx || timer) return; nextT = ctx.currentTime + .1; timer = setInterval(sched, 100); }
  function stopMusic() { clearInterval(timer); timer = null; }

  addEventListener('pointerdown', unlock, true);
  addEventListener('keydown', unlock, true);
  document.addEventListener('visibilitychange', () => {
    if (!ctx) return;
    document.hidden ? ctx.suspend() : ctx.resume();
  });
  return { play, set, unlock };
})();
