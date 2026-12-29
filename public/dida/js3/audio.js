/* All sound goes through Web Audio. Nothing starts before the first tap. */
(function () {
  'use strict';
  const SG = window.SG = window.SG || {}, src = name => (SG.snd && SG.snd[name]) || 'assets/audio/' + name + '.mp3'; // the one-file build puts sounds into SG.snd
  const LOOPS = { 'market-loop': { start: 0.4762, end: 30.9524, gain: 0.32 }, ambience: { start: 0.5, end: 18.5, gain: 0.2 } };
  const vol = { music: 1, fx: 1, voice: 1 }, buffers = {}, loops = {};
  let ctx = null, master, musicBus, fxBus, voiceBus, on = true, talking = null, tagVoice = null;
  function ready() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return false;
      try { ctx = new AC(); } catch (e) { return false; }
      master = ctx.createGain(); master.gain.value = on ? 1 : 0;
      const soft = ctx.createDynamicsCompressor(); soft.threshold.value = -14; soft.ratio.value = 5; master.connect(soft).connect(ctx.destination); // overlapping sounds never clip
      const bus = v => { const g = ctx.createGain(); g.gain.value = v; g.connect(master); return g; }; musicBus = bus(vol.music); fxBus = bus(vol.fx); voiceBus = bus(vol.voice);
    }
    if (on && ctx.state !== 'running') ctx.resume().catch(() => {});
    return true;
  }
  const bytes = url => (url.startsWith('data:') ? Promise.resolve().then(() => Uint8Array.from(atob(url.split(',')[1]), c => c.charCodeAt(0)).buffer) : fetch(url).then(r => { if (!r.ok) throw new Error('http'); return r.arrayBuffer(); }));
  // One request per sound; a failed one may be tried again.
  function load(name) {
    if (!buffers[name]) buffers[name] = bytes(src(name)).then(b => new Promise((ok, no) => { const p = ctx.decodeAudioData(b, ok, no); if (p && p.then) p.then(ok, no); })).catch(e => { delete buffers[name]; throw e; });
    return buffers[name];
  }
  function startLoop(name) {
    if (loops[name] || !on || !ctx) return; const L = LOOPS[name], me = loops[name] = {};
    load(name).then(b => {
      const s = me.node = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = b; s.loop = true; s.loopStart = L.start; s.loopEnd = Math.min(L.end, b.duration); g.gain.value = L.gain; s.connect(g).connect(musicBus); s.start(0, L.start);
    }).catch(() => { // opened straight from disk: fetch is blocked there, a plain audio tag still works
      const t = me.tag = new Audio(src(name)); t.loop = true; t.volume = L.gain * vol.music; if (on && !document.hidden) t.play().catch(() => { delete loops[name]; });
    });
  }
  const startMusic = () => Object.keys(LOOPS).forEach(startLoop), tags = () => Object.keys(loops).map(k => loops[k].tag).concat(tagVoice).filter(Boolean);
  // A recorded line or a bleat. A new voice line replaces the one still playing.
  function sample(name, bus, rate) {
    if (!on || !ctx) return; const voice = bus === 'voice';
    if (voice && talking) { try { talking.stop(); } catch (e) { /* already over */ } talking = null; }
    load(name).then(b => {
      if (!on || document.hidden) return; const s = ctx.createBufferSource(); s.buffer = b; s.playbackRate.value = rate || 1; s.connect(voice ? voiceBus : fxBus); s.start();
      if (voice) { talking = s; const g = musicBus.gain, t = ctx.currentTime; g.cancelScheduledValues(t); g.setTargetAtTime(vol.music * 0.45, t, 0.05); g.setTargetAtTime(vol.music, t + b.duration, 0.25); }
    }).catch(() => { const t = new Audio(src(name)); t.volume = voice ? vol.voice : vol.fx; if (voice) tagVoice = t; t.play().catch(() => {}); });
    log.push([name, performance.now()]); if (log.length > 40) log.shift();
  }
  const log = [];
  function tone(freq, dur, type, vol, to, delay) {
    if (!on || !ctx) return; const t = ctx.currentTime + (delay || 0), o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type || 'triangle'; o.frequency.setValueAtTime(freq, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(fxBus); o.start(t); o.stop(t + dur + 0.02);
  }
  function noise(dur, vol, freq, delay) {
    if (!on || !ctx) return; const n = Math.floor(ctx.sampleRate * dur), b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = b; f.type = 'bandpass'; f.frequency.value = freq; g.gain.value = vol;
    s.connect(f).connect(g).connect(fxBus); s.start(ctx.currentTime + (delay || 0));
  }
  SG.audio = {
    get on() { return on; }, get running() { return !!ctx && ctx.state === 'running'; }, get music() { const m = loops['market-loop']; return !!m && !!(m.node || m.tag); }, played: log, get volume() { return Object.assign({}, vol); },
    unlock() { if (ready()) startMusic(); },
    setVolume(k, v) { if (!(k in vol) || !Number.isFinite(v)) return; vol[k] = Math.min(1, Math.max(0, v)); const bus = { music: musicBus, fx: fxBus, voice: voiceBus }[k]; if (bus) { bus.gain.cancelScheduledValues(0); bus.gain.value = vol[k]; } if (k === 'music') Object.keys(loops).forEach(n => { if (loops[n].tag) loops[n].tag.volume = LOOPS[n].gain * vol.music; }); },
    voice(id, lang, rate) { sample('v_' + id + '_' + (lang ? 'en' : 'ua'), 'voice', rate); },
    // Muted means silent and idle: the audio engine itself is paused.
    set(v) { on = !!v; if (master) master.gain.value = on ? 1 : 0; if (on) { this.resume(); if (ctx) startMusic(); } else this.pause(); },
    pause() { if (ctx && ctx.state === 'running') ctx.suspend().catch(() => {}); tags().forEach(t => t.pause()); },
    resume() { if (!on || document.hidden) return; if (ctx) ctx.resume().catch(() => {}); tags().forEach(t => { if (t !== tagVoice) t.play().catch(() => {}); }); },
    // Every head is one note higher than the last: the ear knows the price without looking.
    rung(n) { const f = [392, 494, 587, 740, 880, 1175][n] || 392; tone(f, 0.16, 'triangle', 0.26); tone(f * 2, 0.1, 'sine', 0.1, null, 0.03); noise(0.05, 0.35, 700); if (n >= 3) tone(f * 1.5, 0.22, 'triangle', 0.12, null, 0.06); },
    creak(p) { noise(0.045, 0.22, 500 + 900 * p); tone(130 + 120 * p, 0.05, 'sawtooth', 0.035); },
    fling(p, big) { noise(0.22, 0.35, 1500); tone(big ? 180 : 260, 0.28, 'sine', 0.3, big ? 620 : 900 + 300 * p); tone(90, 0.12, 'triangle', 0.3, 50); },
    knock() { noise(0.05, 0.5, 420); tone(210, 0.06, 'sine', 0.2, 140); },
    thud(big) { noise(big ? 0.22 : 0.12, 0.9, 160); tone(big ? 110 : 150, big ? 0.3 : 0.16, 'sine', 0.45, 42); },
    crash() { [0, 0.05, 0.11].forEach(t => noise(0.12, 0.5, 4200 + t * 9000, t)); tone(1900, 0.2, 'square', 0.03, 700); },
    click() { noise(0.03, 0.5, 3200); noise(0.03, 0.4, 2400, 0.09); },
    count(n) { tone([0, 1046, 784, 659][n], n === 1 ? 0.3 : 0.1, 'square', 0.08); },
    accordion() { [330, 415, 494].forEach(f => tone(f, 0.22, 'sawtooth', 0.04, f * 1.12)); },
    drum() { for (let i = 0; i < 9; i++) noise(0.07, 0.3 + i * 0.05, 260, i * 0.075); tone(90, 0.3, 'sine', 0.5, 50, 0.7); noise(0.25, 0.4, 5000, 0.7); },
    coins(big) { [784, 988, 1319].concat(big ? [1568, 2093] : []).forEach((f, i) => tone(f, 0.2, 'triangle', 0.2, null, i * 0.065)); noise(0.08, 0.16, 5200, 0.02); if (big) noise(0.35, 0.12, 6500, 0.12); },
    sad() { tone(392, 0.22, 'sawtooth', 0.07, 370); tone(330, 0.22, 'sawtooth', 0.07, 311, 0.2); tone(262, 0.6, 'sawtooth', 0.08, 180, 0.4); },
    back() { noise(0.07, 0.6, 240); noise(0.07, 0.6, 240, 0.16); noise(0.07, 0.6, 240, 0.32); tone(150, 0.3, 'sine', 0.35, 420, 0.55); tone(420, 0.35, 'sine', 0.28, 130, 0.85); },
    goat(mood) { sample('goat_' + (mood || 'hi'), 'fx'); },
    crunch() { [0, 0.13, 0.27].forEach(t => noise(0.09, 0.7, 1500, t)); },
    up() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.16, 'square', 0.06, null, i * 0.08)); },
    event() { [659, 880].forEach((f, i) => tone(f, 0.18, 'triangle', 0.16, null, i * 0.11)); },
    award() { [784, 988, 1175, 1568].forEach((f, i) => tone(f, 0.22, 'triangle', 0.15, null, 0.25 + i * 0.09)); },
    tap() { tone(520, 0.05, 'triangle', 0.12); },
    zero() { [880, 1175, 1568, 2093].forEach((f, i) => tone(f, 0.12, 'square', 0.06, null, i * 0.05)); },
    stamp() { noise(0.09, 0.8, 180); tone(120, 0.12, 'sine', 0.4, 60); },
    fanfare() { [523, 523, 523, 698, 880, 1047].forEach((f, i) => tone(f, i > 3 ? 0.4 : 0.14, 'square', 0.08, null, [0, 0.14, 0.28, 0.42, 0.62, 0.82][i])); }
  };
})();
