// Music and effects are synthesised. Three short goat calls are samples made for our other game.
let ac = null, master, mus, fx, noiseB, on = { sound: true, music: true }, playing = false, step = 0, next = 0, timer = 0, heat = 0, bpm = 124, wantHeat = 0; const smp = {};
const hz = n => 440 * Math.pow(2, (n - 69) / 12);
export const Snd = {
  get state() { return ac ? ac.state : 'none'; },
  unlock() { try { if (!ac) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return; ac = new A(); master = ac.createDynamicsCompressor(); master.connect(ac.destination); mus = ac.createGain(); fx = ac.createGain(); mus.connect(master); fx.connect(master); this.set(on); const n = ac.sampleRate, b = noiseB = ac.createBuffer(1, n, n), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; for (const k of ['hi', 'mad', 'laugh']) fetch('assets/goat_' + k + '.mp3').then(r => r.arrayBuffer()).then(a => ac.decodeAudioData(a, q => (smp[k] = q), () => 0)).catch(() => 0); } if (ac.state !== 'running') { const p = ac.resume(); if (p && p.catch) p.catch(() => 0); } } catch (e) { ac = null; } },
  set(o) { on = { ...on, ...o }; if (!ac) return; mus.gain.setTargetAtTime(on.music ? 0.32 : 0, ac.currentTime, 0.05); fx.gain.setTargetAtTime(on.sound ? 0.75 : 0, ac.currentTime, 0.02); },
  suspend() { if (ac && ac.state === 'running') { const p = ac.suspend(); if (p && p.catch) p.catch(() => 0); } },
  music(p) { playing = p; if (p && ac) { next = Math.max(next, ac.currentTime + 0.06); if (!timer) timer = setInterval(tickMusic, 60); } else if (!p && timer) { clearInterval(timer); timer = 0; step = 0; } },
  heat(v, speed) { wantHeat = v; bpm = 122 + Math.min(1, Math.max(0, (speed - 11) / 13)) * 26; },
  goat(k, rate = 1, v = 0.9) { if (!ac || !on.sound || !smp[k]) return; const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = smp[k]; s.playbackRate.value = rate; g.gain.value = v; s.connect(g).connect(fx); s.start(); },
  play(n, a = 0) { if (!ac || !on.sound || ac.state !== 'running') return; const t = ac.currentTime; (FX[n] || (() => 0))(t, a); }
};
function tone(out, t, f, d, v, type = 'triangle', f2 = 0, at = 0.005) { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + at); g.gain.exponentialRampToValueAtTime(0.0008, t + d); o.connect(g).connect(out); o.start(t); o.stop(t + d + 0.02); return o; }
function hiss(out, t, d, v, f, q = 1, f2 = 0, type = 'bandpass') { const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noiseB; s.loop = true; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f, t); if (f2) b.frequency.exponentialRampToValueAtTime(f2, t + d); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0008, t + d); s.connect(b).connect(g).connect(out); s.start(t, Math.random() * 0.8); s.stop(t + d + 0.02); }
const PENT = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];
const FX = {
  cab(t, i) { const f = hz(72 + PENT[Math.min(10, i)]); tone(fx, t, f, 0.11, 0.2, 'triangle', f * 1.02); tone(fx, t, f * 2, 0.06, 0.07, 'sine'); hiss(fx, t, 0.04, 0.09, 3200, 1.5); },
  gold(t) { [79, 83, 86, 91].forEach((n, i) => tone(fx, t + i * 0.055, hz(n), 0.22, 0.17, 'triangle')); },
  jump(t, b) { tone(fx, t, b ? 180 : 240, b ? 0.34 : 0.2, 0.24, 'sine', b ? 900 : 620); hiss(fx, t, 0.16, 0.1, 700, 0.8, 1800); },
  land(t) { tone(fx, t, 130, 0.12, 0.34, 'sine', 55); hiss(fx, t, 0.08, 0.13, 420, 0.7); },
  slide(t) { hiss(fx, t, 0.42, 0.24, 1700, 0.7, 500); }, lane(t) { hiss(fx, t, 0.11, 0.13, 900, 1, 2200); }, hoof(t, i) { hiss(fx, t, 0.035, 0.09, i ? 520 : 680, 2.5); },
  near(t, c) { tone(fx, t, hz(76 + c), 0.09, 0.16, 'square', hz(83 + c)); }, edge(t) { tone(fx, t, 150, 0.08, 0.2, 'triangle', 110); },
  stumble(t) { tone(fx, t, 300, 0.32, 0.26, 'sawtooth', 90); hiss(fx, t, 0.2, 0.38, 500, 0.7); tone(fx, t + 0.08, 620, 0.18, 0.12, 'square', 300); },
  smash(t) { hiss(fx, t, 0.28, 0.5, 900, 0.6, 180); tone(fx, t, 180, 0.2, 0.3, 'square', 50); }, bucket(t) { [820, 1270, 2210].forEach(f => tone(fx, t, f, 0.5, 0.12, 'square')); hiss(fx, t, 0.1, 0.3, 2600); },
  caught(t) { [67, 66, 65, 60].forEach((n, i) => tone(fx, t + i * 0.17, hz(n), i === 3 ? 0.7 : 0.19, 0.21, 'sawtooth', i === 3 ? hz(n - 2) : 0)); hiss(fx, t, 0.3, 0.4, 700, 0.6, 200); },
  power(t) { [67, 71, 74, 79, 83].forEach((n, i) => tone(fx, t + i * 0.045, hz(n), 0.26, 0.15, 'square')); }, powerEnd(t) { tone(fx, t, 500, 0.22, 0.13, 'triangle', 250); }, revive(t) { [60, 67, 72, 76].forEach((n, i) => tone(fx, t + i * 0.07, hz(n), 0.3, 0.18)); },
  bell(t) { for (let i = 0; i < 4; i++) tone(fx, t + i * 0.07, i % 2 ? 2100 : 2500, 0.16, 0.12, 'sine'); }, horn(t) { for (const d of [0, 0.3]) for (const f of [311, 392]) tone(fx, t + d, f, 0.23, 0.13, 'sawtooth', 0, 0.02); }, geese(t) { for (let i = 0; i < 3; i++) tone(fx, t + i * 0.13, 420 + i * 40, 0.11, 0.12, 'sawtooth', 300); }, bale(t) { hiss(fx, t, 0.6, 0.2, 200, 0.8, 120, 'lowpass'); },
  tap(t) { tone(fx, t, 520, 0.06, 0.18, 'triangle', 700); }, buy(t) { [72, 76, 79, 84].forEach((n, i) => tone(fx, t + i * 0.05, hz(n), 0.2, 0.17)); }, no(t) { tone(fx, t, 200, 0.14, 0.2, 'square', 150); }, mission(t) { [74, 78, 81, 86, 81, 86].forEach((n, i) => tone(fx, t + i * 0.075, hz(n), 0.22, 0.15, 'triangle')); }, tick(t, i) { tone(fx, t, i ? 1040 : 700, 0.12, 0.2, 'triangle'); }, record(t) { [67, 72, 76, 79, 76, 79, 84].forEach((n, i) => tone(fx, t + i * 0.08, hz(n), 0.25, 0.17, 'square')); }
};
// A village dance in D minor, 16 bars, sixteenth steps. Written for this game.
const MEL = ['74 . 77 76 74 . 69 .', '74 . 77 79 81 . 77 .', '79 . 82 81 79 . 76 .', '77 76 74 76 77 . 74 .', '74 . 77 76 74 . 69 .', '74 76 77 79 81 . 86 .', '84 82 81 79 77 76 74 73', '74 . 74 . 74 . . .', '81 . 81 82 81 79 77 .', '79 . 79 81 79 77 76 .', '77 . 77 79 77 76 74 .', '76 74 73 74 76 . 69 .', '81 . 81 82 84 82 81 .', '82 . 82 84 86 . 82 .', '81 79 77 76 77 79 76 73', '74 . 86 . 74 . . .'].map(s => s.split(' ').map(x => (x === '.' ? 0 : +x)));
const CH = ['Dm', 'Dm', 'Gm', 'A', 'Dm', 'Dm', 'A', 'Dm', 'F', 'C', 'Dm', 'A', 'F', 'B', 'A', 'Dm'], NOTES = { Dm: [38, 62, 65, 69], Gm: [43, 62, 67, 70], A: [45, 61, 64, 69], F: [41, 60, 65, 69], C: [36, 60, 64, 67], B: [46, 62, 65, 70] };
function tickMusic() {
  if (!ac || ac.state !== 'running' || !playing) return; if (next < ac.currentTime - 0.3) next = ac.currentTime + 0.05;
  while (next < ac.currentTime + 0.18) { const st = 60 / bpm / 4 * 2, t = next, bar = Math.floor(step / 8) % 16, i = step % 8, c = NOTES[CH[bar]], loop = Math.floor(step / 128) % 3; heat += (wantHeat - heat) * 0.2;
    if (on.music) { if (i % 4 === 0) { tone(mus, t, hz(c[0] + (i === 4 ? 7 : 0)), 0.24, 0.5, 'triangle'); tone(mus, t, 110, 0.12, 0.6, 'sine', 45); } if (i % 4 === 2) { for (const n of c.slice(1)) tone(mus, t, hz(n), 0.11, 0.1, 'sawtooth', 0, 0.01); hiss(mus, t, 0.09, 0.26, 1800, 0.8); } if (i % 2 === 1 || heat > 0.4) hiss(mus, t, 0.03, 0.12, 7500, 1, 0, 'highpass');
      const m = MEL[bar][i]; if (m) { const d = MEL[bar][(i + 1) % 8] ? 0.16 : 0.27; if (loop !== 1) { const o = tone(mus, t, hz(m), d, 0.24, 'square'); tone(mus, t, hz(m + 12), d * 0.8, 0.09, 'sine'); o.detune.setValueAtTime(0, t); } else { tone(mus, t, hz(m - 12), d, 0.2, 'sawtooth'); tone(mus, t, hz(m), d, 0.14, 'triangle'); } if (heat > 0.5) tone(mus, t, hz(m + 7 - 12), d, 0.08, 'sawtooth'); } }
    step++; next += st / 1; }
}
