/* All sounds are made here, there are no audio files. Nothing breaks when sound is not available. */
const Snd = (() => {
  let ac = null, out = null, last = 0;
  const NOTE = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24], hz = n => 392 * Math.pow(2, n / 12);
  function on() {
    try {
      if (!ac) {
        const C = self.AudioContext || self.webkitAudioContext; if (!C) return;
        ac = new C(); out = ac.createGain(); out.gain.value = .5;
        const c = ac.createDynamicsCompressor(); out.connect(c); c.connect(ac.destination);
      }
      if (ac.state !== 'running') ac.resume().catch(() => {});
    } catch (e) { ac = null; }
  }
  function tone(f, at = 0, d = .25, type = 'sine', v = .3, f2) {
    if (!ac || ac.state !== 'running' || !(f > 0)) return;
    const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + d);
    o.connect(g); g.connect(out); o.start(t); o.stop(t + d + .03);
  }
  const bell = (n, at, v = .22) => { tone(hz(n), at, .5, 'sine', v); tone(hz(n) * 2, at, .22, 'triangle', v * .35); };
  return {
    on, close() { if (ac && ac.state === 'running') ac.suspend().catch(() => {}); },
    pop: (i = 0) => tone(330 * Math.pow(2, NOTE[i % 11] / 12), 0, .13, 'sine', .35, 620 * Math.pow(2, NOTE[i % 11] / 12)),
    tick(i) { const n = self.performance.now(); if (n - last < 70) return; last = n; bell(NOTE[Math.max(0, i) % 11], 0, .12); },
    part() { [0, 4, 7].forEach((n, i) => bell(n + 5, i * .09)); },
    win() { [0, 4, 7, 12, 16].forEach((n, i) => bell(n, i * .1, .26)); },
    laugh(p = 1) { [0, 1, 2, 3].forEach(i => tone((520 + (i % 2) * 90) * p, .05 + i * .12, .1, 'triangle', .34, (400 + (i % 2) * 60) * p)); },
    hop: (p = 1) => tone(260 * p, 0, .22, 'triangle', .3, 620 * p),
    yum(i = 0) { bell(NOTE[i % 11], 0); tone(700, .03, .08, 'square', .05, 300); },
    knock() { tone(180, 0, .07, 'square', .12, 120); tone(180, .13, .07, 'square', .12, 120); },
    splash() { for (let i = 0; i < 5; i++) tone(900 - i * 120, i * .03, .09, 'sine', .14, 300); },
    toot() { tone(196, 0, .5, 'sawtooth', .1); tone(247, 0, .5, 'sawtooth', .08); },
    star(i) { const n = self.performance.now(); if (n - last < 70) return; last = n; bell(12 + NOTE[i % 8], 0, .16); }, rub: () => { const n = self.performance.now(); if (n - last < 90) return; last = n; tone(150, 0, .05, 'triangle', .1, 110); },
  };
})();
