// Blokkies: all sounds are made here, no files.
const Sound = (() => {
  let ac, out, on = true;
  const wake = () => { try { if (!ac) { ac = new (window.AudioContext || webkitAudioContext)(); out = ac.createGain(); out.gain.value = .5; out.connect(ac.destination); } if (ac.state !== 'running') ac.resume(); } catch { } };
  addEventListener('pointerdown', wake, true); addEventListener('pointerup', wake, true);
  function tone(f, d = .15, type = 'sine', v = .25, when = 0, to) { if (!on || !ac) return; const t = ac.currentTime + when, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g).connect(out); o.start(t); o.stop(t + d + .02); }
  function noise(d, f, v = .4, q = 1, when = 0) { if (!on || !ac) return; const n = Math.floor(ac.sampleRate * d), b = ac.createBuffer(1, n, ac.sampleRate), a = b.getChannelData(0); for (let i = 0; i < n; i++) a[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 2; const s = ac.createBufferSource(), l = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = b; l.type = 'bandpass'; l.frequency.value = f; l.Q.value = q; g.gain.value = v; s.connect(l).connect(g).connect(out); s.start(ac.currentTime + when); }
  const P = [523, 587, 659, 784, 880];
  return {
    // the higher you build, the higher the click sounds
    click: (y = 0) => { const i = Math.floor(y / 3); noise(.05, 2600, .9, 1.4); tone(P[i % 5] * 2 ** Math.min(2, Math.floor(i / 5)) / 1, .16, 'triangle', .2, .02); },
    pop: () => tone(520, .12, 'sine', .3, 0, 240), tap: () => noise(.03, 1800, .5), paint: () => tone(700, .1, 'sine', .2, 0, 1100), no: () => tone(190, .2, 'triangle', .3, 0, 130),
    note: i => { const f = 261.63 * 2 ** ([0, 2, 4, 5, 7, 9, 11][i % 7] / 12 + Math.floor(i / 7)); tone(f, .7, 'triangle', .34); tone(f * 2, .4, 'sine', .1); },
    zap: () => { tone(300, .35, 'sine', .28, 0, 1500); tone(450, .35, 'sine', .15, .06, 1900); }, whoosh: () => { noise(.5, 900, .8, .7); tone(220, .4, 'triangle', .2, 0, 700); }, puff: () => noise(.25, 500, .7, .8), whistle: () => tone(500, .6, 'sine', .16, 0, 1700), bang: () => { noise(.5, 300, 1.2, .5); for (let i = 0; i < 7; i++) noise(.05, 2500, .4, 2, .1 + i * .06); },
    boom: () => { noise(1.3, 110, 2.2, .5); noise(.5, 700, .8, .4); tone(110, .9, 'sine', .6, 0, 30); for (let i = 0; i < 14; i++) noise(.05, 1500 + Math.random() * 2200, .5, 2, .4 + Math.random() * 1.3); },
    jump: () => tone(300, .2, 'sine', .22, 0, 620), boing: () => tone(170, .45, 'triangle', .35, 0, 900), star: k => { tone(P[k % 5] * 2, .12, 'triangle', .22); tone(P[(k + 2) % 5] * 2, .3, 'triangle', .22, .09); },
    win: () => [0, 2, 3, 4, 3, 4].forEach((n, i) => tone(P[n] * (i > 3 ? 2 : 1), .34, 'triangle', .24, i * .12)),
    get on() { return on; }, set on(v) { on = v; }
  };
})();
