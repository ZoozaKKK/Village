// The game loop: simulation at a fixed 60 Hz, pictures in between, camera, Grandpa, sound and screens.
import * as THREE from '../vendor/three.module.min.js';
import { DT, LANE, KINDS, BIOME_LEN, CONTINUE_COST } from './config.js'; import { Sim } from './sim.js'; import { Bot } from './bot.js'; import { biomeAt } from './gen.js'; import { hashSeed } from './rng.js';
import { U } from './mats.js'; import { World } from './world.js'; import { Goat, Dida } from './actors.js'; import { prize } from './props.js'; import { Snd } from './audio.js'; import { TXT } from './i18n.js'; import { UI } from './ui.js';
import * as Store from './store.js';
const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), mix = (a, b, t) => a + (b - a) * t, V = new THREE.Vector3(), pick = a => a[Math.random() * a.length | 0];
const Q = new URLSearchParams(location.search), TEST = Q.has('test'), web = /^https?:$/.test(location.protocol);
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

class Game {
  constructor() {
    this.save = Store.load(); this.snd = Snd; this.state = 'load'; this.sim = null; this.acc = 0; this.hold = 0; this.t = 0; this.shake = 0; this.kick = 0; this.runs = 0; this.adEl = null; this.lock = false; this.dpr = 0; this.slow = 0; this.frames = 0;
    this.applyOpt(true); this.ui = new UI(this);
    const cv = this.cv = document.getElementById('cv');
    try { this.r = new THREE.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance', stencil: false }); } catch (e) { this.state = 'nogl'; UI.fallback(this.lang); return; }
    this.r.outputColorSpace = THREE.LinearSRGBColorSpace; this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(62, 1, 0.3, 320); this.r.info.autoReset = false;
    this.w = new World(this.scene); this.goat = new Goat(this.scene, this.save.skin); this.dida = new Dida(this.scene); this.w.still = this.calm;
    this.prize = this.w.pool('prize', prize, 1, true); this.capQ = [2, 1.5, 1.25, 1]; this.qi = 0; this.resize(); new ResizeObserver(() => this.resize()).observe(document.documentElement); addEventListener('orientationchange', () => setTimeout(() => this.resize(), 200));
    this.inputs(); this.life(); this.home(); this.warmI = 0;
    this.last = performance.now(); if (!Q.has('freeze')) this.r.setAnimationLoop(n => this.frame(n));
  }
  get t18() { return TXT[this.lang]; }
  applyOpt(first) { const o = this.save.opt; this.lang = o.lang || (/^(uk|ru|be)/i.test(navigator.language || 'uk') ? 'ua' : 'en'); this.calm = o.motion === null ? matchMedia('(prefers-reduced-motion:reduce)').matches : o.motion; document.documentElement.lang = this.lang === 'ua' ? 'uk' : 'en'; document.body.classList.toggle('calm', this.calm); document.title = this.t18.title1 + ' ' + this.t18.title2; document.getElementById('rot').textContent = this.t18.rotate; Snd.set({ sound: o.sound, music: o.music }); if (this.w) this.w.still = this.calm; }
  store() { if (!this.isDemo) Store.save(this.save); }
  touchAudio() { Snd.unlock(); }
  resize() { const w = innerWidth, h = innerHeight; if (!w || !h) return; this.W = w; this.H = h; this.r.setPixelRatio(Math.min(devicePixelRatio || 1, this.capQ[this.qi])); this.r.setSize(w, h, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); if (this.sim && (this.state === 'run' || this.state === 'count') && getComputedStyle(document.getElementById('rot')).display !== 'none') this.pause(); }
  wear(id) { this.goat.skin(id); }
  portrait(c) { // goat's face for the shop, drawn by the same renderer
    const g = this.pg || (this.pg = (() => { const s = new THREE.Scene(), a = new Goat(s, 'bodia'), cam = new THREE.PerspectiveCamera(19, 1, 0.1, 50), rt = new THREE.WebGLRenderTarget(108, 108, { samples: 4 }); cam.position.set(1.7, 1.95, -3.7); cam.lookAt(0, 1.4, -0.6); return { s, a, cam, rt, buf: new Uint8Array(108 * 108 * 4), done: {} }; })());
    const k = c.dataset.skin; if (!g.done[k]) { g.a.skin(k); for (let i = 0; i < 3; i++) g.a.pose(0.016, { mode: 'idle', y: 0 }); const cc = this.r.getClearColor(new THREE.Color()), al = this.r.getClearAlpha(); U.uCam.value.copy(g.cam.position); const n = U.uNight.value; U.uNight.value = 0; this.r.setRenderTarget(g.rt); this.r.setClearColor('#ffe7ab', 1); this.r.clear(); this.r.render(g.s, g.cam); this.r.readRenderTargetPixels(g.rt, 0, 0, 108, 108, g.buf); this.r.setRenderTarget(null); this.r.setClearColor(cc, al); U.uNight.value = n; const im = new ImageData(108, 108); for (let y = 0; y < 108; y++) im.data.set(g.buf.subarray((107 - y) * 432, (108 - y) * 432), y * 432); g.done[k] = im; }
    c.getContext('2d').putImageData(g.done[k], 0, 0);
  }
  dailyBest() { const d = this.save.daily; return d.day === today() ? d.best : 0; }
  // ------------------------------------------------------------ states
  reset(seed, opt) { this.sim = new Sim(seed, opt); this.bank = 0; this.acc = 0; this.pd = 0; this.px = 0; this.py = 0; this.vd = 0; this.gx = 0; this.gap = -0.4; this.gapT = 3; this.dx = -1.5; this.sideD = -1; this.johnsT = 0; this.bubT = 0; this.cabN = 0; this.cabT = 0; this.doneM = {}; this.recShown = false; this.w.slot = null; this.w.ps.forEach(p => (p.life = 0)); this.bot = null; this.biome = 0; this.hoofP = 0; this.bells = new Set(); this.shake = 0; this.hold = 0; this.hintK = ''; this.over = null; this.goat.trick = 0; this.goat.spin = 0; this.goat.spinZ = 0; this.goat.lookT = 0; this.camx = 0; this.camy = 4.6; this.camlx = 0; this.dragD = 0; }
  home(quit) { if (quit && this.sim) this.finish(true); this.isDemo = false; this.daily = false; this.reset(7, { intro: true }); this.state = 'ready'; this.stT = 0; this.goT = -1; this.ui.hud(false); this.ui.count(0); this.ui.start(); Snd.music(true); Snd.heat(0, 11); document.body.dataset.state = 'ready'; }
  begin(daily) { if (this.lock || this.state === 'nogl') return; this.daily = !!daily; this.start(undefined, true); }
  restart() { if (this.lock) return; this.start(); }
  start(seed, cine) {
    if (this.state === 'nogl') return;
    const S = this.save, first = S.runs < 2 && !this.daily, kind = S.runs < 3 && !this.daily; if (this.daily) seed = hashSeed('koza ' + today()); else if (seed === undefined) seed = first ? 7 + S.runs : (Math.random() * 4294967296) >>> 0;
    this.reset(seed, { intro: first, kind, daily: this.daily, up: S.up, mult: Store.multOf(S) }); this.seed = seed; this.state = 'run'; this.goT = 0; this.cine = cine ? 1 : 0; this.isDemo = false; this.ui.hide(); this.ui.hud(true); this.ui.count(0); this.runMis = Store.missions(S.set); Snd.unlock(); Snd.music(true); Snd.goat('hi', 1, 0.8); Snd.play('jump');
    this.say('start', 1.9, 0.35); this.w.burst(0, 0.5, -1, 16, ['#a6e052', '#5fae2a', '#d7f58a'], { v: 4 }); this.goat.squash(-4); this.gapT = 2.7; this.gap = cine ? -0.2 : 3; document.body.dataset.state = 'run'; document.activeElement && document.activeElement.blur();
  }
  demo(seed = 5) { if (this.state === 'nogl') return; this.daily = false; this.start(seed); this.reset(seed, { mult: 1 }); this.gap = 2.6; this.bot = new Bot(this.sim); this.isDemo = true; this.state = 'run'; this.goT = 1; }
  pause() { if (this.state === 'run' || this.state === 'count') { this.ui.count(0); this.state = 'pause'; this.sim.q.length = 0; this.ui.pause(); Snd.play('tap'); Snd.heat(0, 11); this.partial(); document.body.dataset.state = 'pause'; } }
  resume() { if (this.state !== 'pause') return; this.ui.hide(); this.state = 'count'; this.cT = 1.8; this.cN = 0; document.body.dataset.state = 'count'; }
  partial() { // cabbages and record survive a killed tab
    if (!this.sim || this.isDemo || this.state === 'ready') return; const s = this.sim, S = this.save; S.cabs += s.cabs - this.bank; this.bank = s.cabs; if (this.daily) { if (S.daily.day !== today()) S.daily = { day: today(), best: 0 }; S.daily.best = Math.max(S.daily.best, s.dist); } else { S.best = Math.max(S.best, s.dist); S.bestScore = Math.max(S.bestScore, s.score); } this.store();
  }
  finish(quiet) { // counts the run once, also after a bribe
    const s = this.sim, S = this.save; if (!s || this.counted === s || this.isDemo || this.state === 'ready') return; this.partial(); this.counted = s; S.runs++; this.runs++;
    if (!this.daily) { const M = Store.missions(S.set); S.prog = M.map((m, i) => Store.progress(S, m, i, s, true)); if (M.every((m, i) => S.prog[i] >= m.n)) { S.set++; S.done += 3; S.prog = [0, 0, 0]; if (!quiet) { this.ui.toast(this.t18.setDone(Store.multOf(S)), 'pl', 2600); Snd.play('mission'); } } }
    this.store();
  }
  bribe() { const S = this.save, s = this.sim; if (this.lock || !s || !s.over || s.continued || S.cabs < CONTINUE_COST || this.daily) return; S.cabs -= CONTINUE_COST; this.store(); s.revive(); this.ev(); this.ui.hide(); this.ui.hud(true); this.state = 'count'; this.cT = 1.8; this.cN = 0; this.gap = 5; this.gapT = 0; this.vd = s.d; this.pd = s.d; this.say('bribe', 2); Snd.play('revive'); document.body.dataset.state = 'count'; }
  gameOver() {
    const s = this.sim, S = this.save, t = this.t18, old = this.oldBest; this.ui.flash(); this.ui.hud(false); const before = this.ui.nearest(s, true); this.state = 'over'; this.dragD = 0; this.hold = 0; this.w.ps.forEach(p => (p.life = 0)); this.w.burst(0, 1.6, -s.d - 0.8, 22, ['#a6e052', '#5fae2a', '#ffd23a'], { v: 4, life: 1.2 });
    if (this.isDemo) { this.w.stage = false; this.demo((this.seed = (Math.random() * 1e9) | 0)); return; }
    const can = !this.daily && !s.continued; this.partial(); if (!can || S.cabs < CONTINUE_COST) this.finish(); else this.pend = true;
    if (this.pend) { this.finish(); this.pend = false; }
    const H = t.head, title = pick(Math.random() < 0.72 && H[s.over.kind] ? H[s.over.kind] : H.any).replace('[m]', s.dist); this.lastTitle = title; this.lastPic = this.photo(); const nr = !this.daily && s.dist > old;
    if (web && /^\/(koza|dida)\//.test(location.pathname) && window.BabaiAds && !this.adEl) this.adEl = window.BabaiAds.slot(this.lang === 'en');
    this.ui.over({ title, best: this.daily ? 0 : Math.max(old, s.dist), dist: s.dist, score: s.score, cabs: s.cabs, newRec: nr, toRec: this.daily ? 0 : Math.max(0, old - s.dist), mis: this.daily ? '' : before, bribe: can && S.cabs >= CONTINUE_COST ? CONTINUE_COST : 0, daily: this.daily }); if (nr) Snd.play('record'); Snd.heat(0, 11); document.body.dataset.state = 'over';
    if (this.adEl && window.BabaiAds && this.runs >= 2) { const sim = s; setTimeout(() => { if (this.state !== 'over' || this.sim !== sim) return; this.lock = true; Promise.resolve(window.BabaiAds.popup(this.lang === 'en')).catch(() => 0).then(() => (this.lock = false)); }, 800); }
  }
  photo() { const c = document.createElement('canvas'), k = this.cv; c.width = 640; c.height = 330; this.stagePlace(0.016); try { this.render(); let sw = Math.min(k.width, k.height * 0.8), sh = sw * 330 / 640; V.set(0, 1.4, -this.sim.d).project(this.cam); c.getContext('2d').drawImage(k, (k.width - sw) / 2, clamp((1 - V.y) / 2 * k.height - sh / 2, 0, k.height - sh), sw, sh, 0, 0, 640, 330); } catch (e) { /* no picture then */ } return c; }
  async share() {
    const t = this.t18, c = document.createElement('canvas'), W = 1080, H = 1350, x = c.getContext('2d'), m = this.dailyBest(); c.width = W; c.height = H; x.fillStyle = '#ffc928'; x.fillRect(0, 0, W, H); x.fillStyle = '#fffaf0'; x.strokeStyle = '#3a2415'; x.lineWidth = 12; x.beginPath(); x.rect(60, 60, W - 120, H - 120); x.fill(); x.stroke(); x.fillStyle = '#3a2415'; x.textAlign = 'center'; const T = (s, y, z, col = '#3a2415', f = 'Dela') => { x.fillStyle = col; let q = z; do x.font = `${q}px ${f}, Rub, sans-serif`; while (x.measureText(s).width > W - 200 && (q -= 2) > 20); x.fillText(s, W / 2, y); };
    T(t.paper, 160, 64); T(today().split('-').reverse().join('.'), 215, 36, '#3a2415', 'Rub'); if (this.lastPic) { x.drawImage(this.lastPic, 110, 250, 860, 443); x.lineWidth = 8; x.strokeRect(110, 250, 860, 443); } const words = this.lastTitle.split(' '); let l = '', y = 775; x.font = '48px Dela, sans-serif'; for (const w of words) { if (x.measureText(l + w).width > 840) { T(l.trim(), y, 48); y += 60; l = ''; } l += w + ' '; } T(l.trim(), y, 48); T(m + ' ' + t.m, 1110, 150, '#e0312f'); T(t.title1 + ' ' + t.title2 + ': ' + t.dailyT.toLowerCase(), 1195, 46); T('selo1gryvnia.com/koza', 1255, 34, '#1c559a', 'Rub');
    const b = await new Promise(r => c.toBlob(r, 'image/png')), f = new File([b], 'koza.png', { type: 'image/png' }), text = t.shareT(m); try { if (navigator.canShare && navigator.canShare({ files: [f] })) { await navigator.share({ files: [f], text }); return; } } catch (e) { if (e && e.name === 'AbortError') return; } const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'koza.png'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); this.ui.toast(t.shared);
  }
  // ------------------------------------------------------------ input
  cmd(c) {
    if (this.lock) return; if (this.state === 'ready' && this.ui.name === 'start') { this.begin(); return; } if (this.state === 'caught') { if (this.cT2 > 0.4) this.gameOver(); return; } if (this.state !== 'run' || this.isDemo) return; this.sim.input(c); if (this.hintK && (c === this.hintK || (this.hintK === 'L' && c === 'R'))) { this.save.taught[this.hintK] = 1; this.hintK = ''; this.ui.hint(''); }
  }
  inputs() {
    // One stroke, one command, sent after 24 px. Without lifting, the next one needs 40 px along the other axis (left, then up).
    const cv = this.cv, T = 24, T2 = 40; let id = null, axis = '', path = [];
    const down = (a, b) => { axis = ''; path = [[a, b]]; }, move = (a, b) => {
      if (path.length > 90) path.splice(0, 30); path.push([a, b]);
      if (!axis) { const dx = a - path[0][0], dy = b - path[0][1]; if (Math.max(Math.abs(dx), Math.abs(dy)) < T) return; axis = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y'; path = [[a, b]]; this.cmd(axis === 'x' ? (dx < 0 ? 'L' : 'R') : dy < 0 ? 'U' : 'D'); return; }
      for (const [px, py] of path) { const dx = a - px, dy = b - py, n = axis === 'x' ? dy : dx, o = axis === 'x' ? dx : dy; if (Math.abs(n) < T2 || Math.abs(n) < 2 * Math.abs(o)) continue; axis = axis === 'x' ? 'y' : 'x'; path = [[a, b]]; this.cmd(axis === 'x' ? (n < 0 ? 'L' : 'R') : n < 0 ? 'U' : 'D'); return; }
    };
    cv.addEventListener('touchstart', e => { e.preventDefault(); const t = e.changedTouches[0]; id = t.identifier; down(t.clientX, t.clientY); if (this.state === 'caught') this.cmd(''); }, { passive: false });
    cv.addEventListener('touchmove', e => { e.preventDefault(); for (let i = 0; i < e.changedTouches.length; i++) { const t = e.changedTouches[i]; if (t.identifier === id) move(t.clientX, t.clientY); } }, { passive: false });
    cv.addEventListener('touchend', () => { id = null; Snd.unlock(); }); cv.addEventListener('touchcancel', () => (id = null));
    for (const n of ['gesturestart', 'dblclick']) document.addEventListener(n, e => e.preventDefault(), { passive: false }); // no zoom in Safari
    let m = false; cv.addEventListener('mousedown', e => { m = true; Snd.unlock(); down(e.clientX, e.clientY); if (this.state === 'caught') this.cmd(''); }); addEventListener('mousemove', e => { if (m) move(e.clientX, e.clientY); }); addEventListener('mouseup', () => (m = false));
    const K = { ArrowLeft: 'L', KeyA: 'L', ArrowRight: 'R', KeyD: 'R', ArrowUp: 'U', KeyW: 'U', Space: 'U', ArrowDown: 'D', KeyS: 'D' };
    addEventListener('keydown', e => { if (this.lock || e.ctrlKey || e.metaKey || e.altKey) return; const c = K[e.code], bt = document.activeElement && document.activeElement.tagName === 'BUTTON'; if (e.code === 'Escape' || e.code === 'KeyP') { if (this.state === 'run' || this.state === 'count') this.pause(); else if (this.ui.name === 'pause') this.resume(); else if (['shop', 'mis', 'day', 'set'].includes(this.ui.name)) this.ui.act('back'); return; } if (e.code === 'KeyM' && !e.repeat) { this.save.opt.sound = this.save.opt.music = !(this.save.opt.sound || this.save.opt.music); this.applyOpt(); this.store(); return; }
      if (this.state === 'over' && this.ui.name === 'over' && !e.repeat && (e.code === 'Enter' || e.code === 'Space') && !bt) { e.preventDefault(); this.restart(); return; } if (this.state === 'ready' && this.ui.name === 'start' && !e.repeat && ((c && !(bt && e.code === 'Space')) || (e.code === 'Enter' && !bt))) { e.preventDefault(); Snd.unlock(); this.begin(); return; } if (!c || (this.state !== 'run' && this.state !== 'caught')) return; e.preventDefault(); if (e.repeat) return; Snd.unlock(); this.cmd(c); });
  }
  life() {
    const away = () => { if (this.state === 'run' || this.state === 'count') this.pause(); else this.partial(); Snd.suspend(); this.acc = 0; }; document.addEventListener('visibilitychange', () => { if (document.hidden) away(); else { this.last = performance.now(); if (Snd.state === 'suspended') Snd.unlock(); } }); addEventListener('pagehide', away); addEventListener('blur', () => { if (this.state === 'run' && !TEST && !this.isDemo) this.pause(); });
    this.cv.addEventListener('webglcontextlost', e => { e.preventDefault(); this.lostGL = true; if (this.state === 'run' || this.state === 'count') this.pause(); const was = this.ui.name; clearTimeout(this.lt); this.lt = setTimeout(() => { if (this.lostGL) { this.wasUI = was; this.ui.message(this.t18.lost, `<button class="yel" type="button" data-a="reload">${this.t18.reload}</button>`); } }, 5000); }); this.cv.addEventListener('webglcontextrestored', () => { this.lostGL = false; clearTimeout(this.lt); if (this.pg) { this.pg = null; } if (this.ui.name === 'msg') this.ui.show(this.wasUI || (this.state === 'pause' ? 'pause' : 'start')); });
  }
  // ------------------------------------------------------------ what happened in the simulation
  say(k, dur = 1.8, wait = 0) { const a = this.t18.say[k]; if (!a || (this.bubT > 0.4 && k !== 'stumble' && k !== 'bribe')) return; const s = pick(a); this.bubWait = wait; this.bubS = s; this.bubT = dur; if (!wait) this.ui.bubble(s); }
  buzz(ms) { if (this.save.opt.vibro && !this.isDemo && navigator.vibrate) try { navigator.vibrate(ms); } catch (e) { /* not allowed */ } }
  scr(x, y, z) { V.set(x, y, z); const q = Math.max(0, this.cam.position.z - z); V.y -= U.uDrop.value * q * q; V.x += U.uBend.value * q * q; V.project(this.cam); return [(V.x + 1) / 2 * this.W, (1 - V.y) / 2 * this.H]; }
  ev() {
    const s = this.sim, w = this.w, g = this.goat, z = -s.d, x = s.x, y = s.y, calm = this.calm; const dustC = ['#f4d9a4', '#f0d29c', '#f8dc9c', '#eed3b8', '#c8b4d8', '#ffffff'][biomeAt(s.d)];
    for (const { type, a, b } of s.ev) switch (type) {
      case 'cab': this.cabN = this.t - this.cabT < 0.45 ? this.cabN + 1 : 0; this.cabT = this.t; Snd.play('cab', this.cabN % 11); w.burst(a.x, a.y, z - 0.6, 3, ['#a6e052', '#e2f9a8'], { v: 2.6, fwd: s.v * 0.7, life: 0.4, s: 0.12 }); break;
      case 'gold': { Snd.play('gold'); w.burst(a.x, a.y, z - 0.6, 14, ['#ffd23a', '#fff3a0'], { v: 4.5, fwd: s.v * 0.8, k: 2, s: 0.17 }); const p = this.scr(a.x, a.y + 0.6, z - 1); this.ui.pop('+' + b, p[0], p[1], '#ffd23a'); break; }
      case 'jump': Snd.play('jump', a ? 1 : 0); g.squash(3.2); w.dust(x, y, z + 0.2, 6, dustC); if (a || Math.random() < 0.22) g.flip(a ? 1 + (Math.random() * 3 | 0) : Math.random() < 0.6 ? 1 : 3); break;
      case 'land': Snd.play('land'); g.squash(-3.4); w.dust(x, y, z, 8, dustC, 1.8); if (!calm) this.kick = 0.1; break;
      case 'slide': Snd.play('slide'); break; case 'lane': Snd.play('lane'); if (s.ground) w.dust(x - a * 0.3, y, z + 0.3, 3, dustC); break; case 'edge': Snd.play('edge'); g.squash(-1.5); break;
      case 'near': { Snd.play('near', b); if (b === 1 || b % 3 === 0) Snd.goat('hi', 1.1 + b * 0.04, 0.55); const p = this.scr(x, y + 1.9, z); this.ui.pop(b > 1 ? this.t18.combo(b) : this.t18.near, p[0], p[1], ['#fff', '#fff', '#ffe27a', '#ffc928', '#ff9a3a', '#ff7a5a'][Math.min(5, b)]); g.side = Math.random() < 0.5 ? -1 : 1; if (b % 2) g.glance(0.45); break; }
      case 'over': if (a.kind === 'geese') { Snd.play('geese'); this.say('geese', 1.4); w.burst((a.lane - 1) * LANE, 0.6, z, 8, ['#ffffff', '#e4ecf4'], { v: 2.6, g: 3, life: 0.9 }); } break;
      case 'under': if (a.kind === 'line' && this.gap < 6) { this.johnsT = 6; this.say('johns', 1.6); } break; case 'pass': if (a.kind === 'bike' && this.gap < 8) this.say('bike', 1.5); break;
      case 'power': Snd.play('power'); w.burst(x, y + 0.9, z - 0.5, 18, ['#ffffff', '#ffd23a', '#ff7a5a', '#7fd0f7'], { v: 5, k: 2, fwd: s.v * 0.8, s: 0.18 }); this.ui.toast(this.t18.power[a], '', 1300); if (a === 'moto' || a === 'bucket' || a === 'borsch') this.say(a, 1.6); if (a === 'moto') { Snd.play('horn'); g.squash(4); } break; case 'powerEnd': Snd.play('powerEnd'); if (a === 'moto') w.dust(x, y, z, 14, '#ffffff', 2.5); break;
      case 'smash': Snd.play('smash'); this.boom(a, z); this.buzz(12); break; case 'bucketHit': Snd.play('bucket'); this.boom(a, z); this.hold = 0.06; this.buzz(20); if (!calm) this.shake = 0.5; w.burst(x, y + 1.4, z, 10, ['#cfdbe6', '#9fb4c6'], { v: 5, k: 0, s: 0.1 }); break;
      case 'stumble': Snd.play('stumble'); Snd.goat('mad', 1, 0.8); if (a.gone !== false) this.boom(a, z, 0.5); this.hold = 0.06; if (!calm) this.shake = 0.7; this.buzz(15); g.squash(-5); g.side = this.sideD; g.glance(1.5); w.burst(x, y + 1.6, z, 8, ['#ffd23a', '#ffffff'], { v: 2.6, k: 2, g: 2, s: 0.16, life: 0.9, fwd: s.v * 0.7 }); this.gapT = 1.9; this.gap = Math.min(this.gap, 6.5); this.say('stumble', 1.6); break;
      case 'lost': this.gapT = 14; this.say('lost', 2); break;
      case 'caught': this.state = 'caught'; this.oldBest = this.save.best; this.cT2 = 0; this.hold = this.calm ? 0 : 0.08; Snd.play('caught'); Snd.play('smash'); Snd.goat('mad', 0.85, 1); this.boom(a, z); if (!calm) this.shake = 1; this.buzz(40); g.squash(-7); this.bubT = 0; this.dragV = Math.min(9, s.v * 0.55); this.ui.hud(false); this.ui.clear(); document.body.dataset.state = 'caught'; break;
    } s.ev.length = 0;
  }
  boom(o, z, k = 1) { const C = { tractor: ['#2f7fd6', '#ffc928', '#e0312f'], haystack: ['#ffd057', '#eab036'], bale: ['#ffd057', '#eab036'], snowman: ['#fff', '#e6f3ff'], sled: ['#e0312f', '#7fd0f5'], pumpkins: ['#ff8a1f', '#ffc928'], puddle: ['#58b6ec', '#a8dcff'], fire: ['#ff5a1a', '#ffc52a'], geese: ['#fff', '#e4ecf4'], line: ['#fff', '#e0312f'], garland: ['#fff', '#e0312f'] }[o.kind] || ['#c98a4e', '#7c4725', '#ffc928']; const x = Sim.ox(o, -z); this.w.burst(x, 0.8, z - 0.9, Math.round(22 * k), C, { v: 7, k: o.kind === 'puddle' ? 0 : 1, s: 0.24, fwd: 5, life: 0.8 }); this.w.dust(x, 0.3, z - 0.9, 8, '#fff4dc', 2.5); }
  // ------------------------------------------------------------ one frame
  frame(now) {
    let dt = (now - this.last) / 1000; this.last = now; if (this.lostGL) return; if (dt > 0.1) dt = 0.1; if (dt <= 0) return; this.advance(dt); this.render();
    if (this.warmI < 6 && this.state === 'ready' && this.frames++ > 20) { if (this.frames % 4 === 0) this.warmStep(); }
    if (this.state === 'run' && this.warmI >= 6 && !this.fixQ) this.adapt(dt);
  }
  adapt(dt) { // fewer pixels when frames are late; back again if that did not help (Low Power Mode caps at 30 anyway)
    this.aT = (this.aT || 0) + dt; this.aN = (this.aN || 0) + 1; if (this.aT < 2) return; const avg = this.aT / this.aN; this.aT = this.aN = 0;
    if (this.wasAvg) { const gain = this.wasAvg / avg; this.wasAvg = 0; if (gain < 1.08) { this.qi = this.oldQ; this.fixQ = true; this.resize(); return; } }
    if (avg > 0.02 && this.qi < 3) { this.oldQ = this.qi; this.wasAvg = avg; const was = this.r.getPixelRatio(); while (this.qi < 3 && this.capQ[this.qi] >= was) this.qi++; this.w.quality = this.qi > 1 ? 0.5 : 1; this.resize(); }
  }
  warmStep() { if (!this.warmL) { this.warmL = 0; } this.w.warm(this.warmI++); for (const k in this.w.pools) { const p = this.w.pools[k]; if (!p.up) { p.up = 1; p.m.count = 1; } } }
  advance(dt) {
    this.t += dt; const s = this.sim; if (this.state === 'pause') return;
    if (this.state === 'count') { this.cT -= dt; const n = Math.ceil(this.cT / 0.6); if (n !== this.cN) { this.cN = n; this.ui.count(Math.max(0, n)); Snd.play('tick', n === 0 ? 1 : 0); } if (this.cT <= 0) { this.ui.count(0); this.state = 'run'; this.acc = 0; document.body.dataset.state = 'run'; } }
    let sdt = dt; if (this.hold > 0) { this.hold -= dt; sdt = 0; }
    if (this.state === 'run') { this.goT += dt; this.acc += sdt; while (this.acc >= DT) { this.acc -= DT; this.pd = s.d; this.px = s.x; this.py = s.y; if (this.bot) this.bot.step(); s.step(); if (s.ev.length) this.ev(); if (this.state !== 'run') { this.acc = 0; this.pd = s.d; this.px = s.x; this.py = s.y; break; } } }
    const al = this.acc / DT; let d = mix(this.pd, s.d, al), x = mix(this.px, s.x, al), y = mix(this.py, s.y, al);
    if (this.state === 'caught') { this.cT2 += sdt; this.drag = (this.drag || 0); this.dragV *= Math.exp(-sdt * 1.6); this.dragD = (this.dragD || 0) + this.dragV * sdt; y = Math.max(0, y - this.cT2 * 5); if (this.cT2 > 1.6) { d += this.dragD; this.vd = d; this.place(dt, sdt, d, x, y); this.gameOver(); return; } } else this.dragD = 0; if (this.state === 'over') return this.idle(dt);
    d += this.dragD; this.vd = d; this.place(dt, sdt, d, x, y); if (this.state === 'run') this.coach(d);
  }
  idle(dt) { this.stagePlace(dt); }
  stagePlace(dt) { // after the catch: both of them face you between the newspaper and the card
    const w = this.w, d = this.sim.d, z = -d, g = this.goat, D = this.dida, C = this.cam, por = C.aspect < 0.8; w.shN = 0; w.stage = true; w.close = false; w.wide = 0; w.tan = 0.5 * C.aspect; g.g.visible = D.g.visible = true; g.r.mat.uniforms.uHit.value = 0;
    g.pose(dt, { mode: 'idle', y: 0 }); g.g.position.set(-0.62, 0, z); g.g.rotation.y = 2.85; D.pose(dt, { mode: 'proud' }); D.g.position.set(0.6, 0, z - 0.35); D.g.rotation.y = 3.3; w.shadow(-0.62, z, 1.2, 1.9, 0.34); w.shadow(0.6, z - 0.35, 1.25, 1.1, 0.34); this.prize.end();
    const sw = this.calm ? 0 : Math.sin(this.t * 0.6) * 0.15; C.position.set(sw, 1.75, z + (por ? 7.1 : 7)); V.set(0, por ? 0.82 : 0.95, z); C.lookAt(V); const f = por ? 48 : 44; if (C.fov !== f) { C.fov = f; C.updateProjectionMatrix(); }
    w.setLook(d); w.scenery(d); w.things(this.sim, d, dt, 0); w.ground.position.z = z; w.sky.position.copy(C.position); for (const h of w.hills) h.position.set(C.position.x, C.position.y - 4.6, C.position.z); w.weather(dt, d, 0, this.calm ? 0.35 : 1); w.update(dt, d, C.position.z - 0.6); U.uCam.value.copy(C.position);
  }
  place(dt, sdt, d, x, y) {
    const s = this.sim, st = this.state, w = this.w, g = this.goat, D = this.dida, run = st === 'run', calm = this.calm; w.shN = 0; w.stage = false; const lanev = (x - this.gx) / Math.max(dt, 0.001); this.gx = x; const z = -d;
    // goat
    if (st === 'ready' || (this.cine && this.goT < 0.42)) { const u = st === 'ready' ? 0 : clamp(this.goT / 0.42, 0, 1), e = u * u * (3 - 2 * u); g.pose(dt, u ? { mode: 'run', v: 14, y: y + Math.sin(u * 3.14) * 0.8, vy: 4 - 8 * u, ground: false, slide: 0, lanev: 0, stumble: 0 } : { mode: 'idle', y: 0 }); g.g.rotation.y += mix(2.72, 0, e); }
    else if (st === 'caught') { const u = this.cT2; g.pose(sdt || 0.0001, { mode: 'held', v: 14, y: y + (u < 0.3 ? 0 : 0.05 * Math.abs(Math.sin(u * 20))), vy: 0, ground: true, slide: 0, lanev: 0, stumble: u < 0.35 ? 1 - u * 2 : 0, mouth: true, scared: true }); g.g.rotation.x += 0; }
    else g.pose(run ? sdt || 0.0001 : 0.0001, { mode: 'run', v: s.v, y, vy: s.vy, ground: s.ground, slide: s.slide, lanev: run ? lanev : 0, stumble: s.stumbleT, boots: s.pow.boots > 0, bucket: s.pow.bucket > 0, moto: s.pow.moto > 0, scared: s.chase > 0, mouth: this.t - this.cabT < 0.09 });
    g.g.position.x = x; g.g.position.z = z; g.g.visible = true; const guard = s.safe > 0 && !(s.pow.moto > 0) && (run || st === 'count'); g.r.mat.uniforms.uHit.value = guard ? (calm ? 0.25 : 0.25 + 0.17 * Math.sin(this.t * 25)) * Math.min(1, s.safe * 5) : 0;
    if (guard) for (let i = 0; i < 3; i++) { const a = (calm ? 0 : this.t * 7) + i * 2.094; w.emit({ x: x + Math.cos(a) * 0.5, y: y + (s.slide > 0 ? 0.95 : 1.95) + 0.06 * Math.sin(a * 2), z: z - 0.5 + Math.sin(a) * 0.4, life: dt * 1.9, s: 0.15, k: 2, r: a, c: i ? '#ffd23a' : '#ffffff' }); }
    const sy = s.ground ? y : w.top = this.under(d, x); w.shadow(x, z + 0.05, clamp(1.0 - (y - sy) * 0.16, 0.5, 1.2), clamp(1.5 - (y - sy) * 0.25, 0.7, 1.8), 0.32, s.ground ? y : sy);
    // Grandpa
    this.gapT -= run ? dt : 0; if (st === 'ready') { D.g.position.set(-1.75, 0, z - 2.2); D.pose(dt, { mode: 'idle' }); D.g.rotation.y = 2.5; D.g.visible = true; w.shadow(-1.75, z - 2.2, 1.2, 1.1, 0.4); }
    else if (st === 'caught') { const u = clamp(this.cT2 / 0.3, 0, 1), gp = mix(Math.min(this.gap, 5), 1.35, u); this.gap = gp; this.dx += (0 - this.dx) * Math.min(1, dt * 14); D.g.visible = true; D.g.position.set(x + this.dx * (1 - u), 0, z + gp); D.pose(sdt || 0.0001, { mode: u < 1 ? 'run' : 'ski', v: 18, grab: 1, johns: this.johnsT > 0 }); D.g.rotation.y = 0; w.shadow(D.g.position.x, z + gp, 1.2, 1.3, 0.4); if (u >= 1 && sdt) for (const k of [-0.2, 0.2]) w.dust(x + k, 0, z + gp - 0.4, 1, '#fff0d0', 1.6); }
    else { const want = s.chase > 0 ? 2.25 + 0.2 * Math.sin(this.t * 3) : this.gapT > 0 ? 2.75 : 11; this.gap += (want - this.gap) * (1 - Math.exp(-dt * (want > this.gap ? 0.9 : 4.5))); if (Math.abs(x) > 1.2) this.sideD = x > 0 ? -1 : 1; const tx = clamp(x + this.sideD * 1.2, -2.7, 2.7); this.dx += (tx - this.dx) * (1 - Math.exp(-dt * 5)); this.johnsT -= dt; const vis = this.gap < 7.5; D.g.visible = vis; if (vis) { const u = this.cine ? clamp(this.goT / 0.75, 0, 1) : 1, e = u * u * (3 - 2 * u); const hop = Math.abs(Math.sin(this.t * 5)) * 0.02; D.g.position.set(mix(-1.75, this.dx, e), hop, z + mix(-2.2 + d, this.gap, e)); D.pose(run ? sdt || 0.0001 : 0.0001, { mode: this.gapT < -1.4 && s.chase <= 0 && this.gap > 5.5 ? 'puff' : 'run', v: s.v, johns: this.johnsT > 0, grab: s.chase > 0 ? 0.4 : 0 }); D.g.rotation.y = mix(2.5, clamp((x - this.dx) * -0.12, -0.3, 0.3), e); w.shadow(D.g.position.x, D.g.position.z, 1.15, 1.1, 0.4); if (run && Math.random() < dt * 12) w.dust(this.dx, 0, z + this.gap + 0.3, 1, '#fff0d0'); } }
    if (st === 'ready' || (this.cine && this.goT < 0.1)) { const b = 1 + 0.04 * Math.sin(this.t * 9); this.prize.put(0.42, 0, z + 1.05, 0.6, 1.25 * b); w.shadow(0.42, z + 1.05, 1.1, 0.9, 0.34); if (Math.random() < dt * 5) w.burst(0.25, 0.85, z + 0.95, 1, ['#a6e052', '#e2f9a8'], { v: 1.6, life: 0.7 }); } this.prize.end();
    // hooves, slide dust, speed lines
    if (run && s.ground) { if (s.slide > 0) { if (Math.random() < dt * 50) w.dust(x, y, z + 0.4, 2, '#fff0d0', 2); } else if (!(s.pow.moto > 0)) { const h = Math.floor(g.ph / Math.PI); if (h !== this.hoofP) { this.hoofP = h; Snd.play('hoof', h & 1); w.dust(x, y, z + 0.5, 3, '#fff1d0', 0.8); } } else if (Math.random() < dt * 40) w.dust(x, y + 0.2, z + 1, 1, '#ffffff', 1.5); }
    if (run && !calm && (s.v > 20 || s.pow.moto > 0) && Math.random() < dt * (s.pow.moto > 0 ? 40 : (s.v - 19) * 4)) { const a = Math.random() < 0.5 ? -1 : 1; w.emit({ x: x + a * (2.4 + Math.random() * 3), y: 0.6 + Math.random() * 4, z: z - 12 - Math.random() * 10, vz: 14, life: 0.5, s: 0.035, st: 1, k: 3, r: 0, c: '#ffffff', a: 0.75 }); }
    if (run || st === 'ready') { w.weather(dt, d, x, calm ? 0.35 : 1); }
    // camera
    const top = clamp((s.v - 11) / 15, 0, 1.3), por = this.cam.aspect < 0.8; let cx = x * 0.6, cy = 4.6 + y * 0.32, cz = 6.8, lx = x * 0.72, ly = 0.55 + y * 0.42, lz = -7, fov = calm ? 63 : 62 + top * 8 + (s.pow.moto > 0 ? 5 : 0); if (!por) { cy = 4.1 + y * 0.32; cz = 6.6; fov -= 6; }
    if (st === 'ready' || (this.cine && this.goT < 0.8)) { const u = st === 'ready' ? 0 : clamp(this.goT / 0.8, 0, 1), e = u * u * (3 - 2 * u), sw = calm ? 0 : Math.sin(this.t * 0.5) * 0.12, a = por ? [0.35 + sw, 1.75, 5.2, -0.32, por ? 1.12 : 0.9, 0, 50] : [0.5 + sw, 1.7, 6.2, -0.35, 1.5, 0, 46]; cx = mix(a[0], cx, e); cy = mix(a[1], cy, e); cz = mix(a[2], cz, e); lx = mix(a[3], lx, e); ly = mix(a[4], ly, e); lz = mix(a[5], lz, e); fov = mix(a[6], fov, e); }
    if (st === 'caught') { const u = clamp(this.cT2 / 0.7, 0, 1), e = u * (2 - u); cx = mix(cx, x + (x > 0.5 ? -3.9 : 3.9), e); cy = mix(cy, 1.75, e); cz = mix(cz, por ? 3.7 : 2.6, e); lx = mix(lx, x, e); ly = mix(ly, por ? 1.15 : 0.95, e); lz = mix(lz, 0.62, e); fov = mix(fov, por ? 62 : 48, e); }
    this.kick *= Math.exp(-dt * 12); this.shake *= Math.exp(-dt * 7); const C = this.cam, sh = this.shake * 0.28; if (st === 'run' && !(this.cine && this.goT < 0.8)) { const k = 1 - Math.exp(-dt * 11); this.camx = mix(this.camx, cx, k); this.camy = mix(this.camy, cy, k); this.camlx = mix(this.camlx, lx, k); } else { this.camx = cx; this.camy = cy; this.camlx = lx; }
    C.position.set(this.camx + sh * Math.sin(this.t * 71), this.camy - this.kick + sh * Math.sin(this.t * 83), z + cz); V.set(this.camlx, ly - this.kick, z + lz); C.lookAt(V); if (!calm && st === 'run') C.rotateZ(clamp(-lanev * 0.0022, -0.03, 0.03)); if (Math.abs(C.fov - fov) > 0.01) { C.fov = fov; C.updateProjectionMatrix(); }
    // world
    w.close = st === 'caught'; w.wide = w.close ? (x > 0.5 ? -1 : 1) : 0; w.tan = Math.tan(Math.min(75, fov + 5) * Math.PI / 360) * C.aspect; w.setLook(d); w.scenery(d); w.things(s, d, dt, this.daily || this.isDemo || st === 'ready' ? 0 : this.save.best); w.ground.position.z = z; w.sky.position.copy(C.position); for (const h of w.hills) h.position.set(C.position.x, C.position.y - 4.6, C.position.z); w.update(dt, d, C.position.z - 0.6); U.uCam.value.copy(C.position);
    // warnings, places, records, missions, bubble
    if (run) { for (const o of s.obs) { if (!KINDS[o.kind].k || o.gone || this.bells.has(o.id)) continue; if (Sim.at(o, d) - d < s.v * 1.9 * (1 + KINDS[o.kind].k)) { this.bells.add(o.id); Snd.play({ bike: 'bell', tractor: 'horn', bale: 'bale' }[o.kind]); } }
      const b = Math.floor(d / BIOME_LEN); if (b !== this.biome) { this.biome = b; this.ui.toast(this.t18.biome[b % 6], 'pl', 1700); Snd.play('power'); w.burst(x, 3, z - 6, 26, ['#ffd23a', '#e0312f', '#fff', '#7fd0f7'], { v: 6, fwd: s.v, life: 1.1, s: 0.2 }); }
      if (!this.daily && !this.isDemo) { if (!this.recShown && this.save.best > 60 && d > this.save.best) { this.recShown = true; this.ui.toast(this.t18.rec, 'pl', 2200); Snd.play('record'); Snd.goat('laugh', 1, 0.8); w.burst(x, 2, z - 4, 40, ['#ffd23a', '#e0312f', '#fff', '#7fd0f7'], { v: 8, fwd: s.v, life: 1.3, s: 0.2 }); this.gap = Math.min(this.gap, 6); this.gapT = 2.4; this.say('record', 2); } if ((s.tick & 31) === 0) this.runMis.forEach((m, i) => { if (!this.doneM[i] && this.save.prog[i] < m.n && Store.progress(this.save, m, i, s, false) >= m.n) { this.doneM[i] = 1; this.ui.toast(this.t18['m_' + m.k](m.n), 'ok', 2300); Snd.play('mission'); } }); } this.ui.tick(s); Snd.heat(s.chase > 0 || s.pow.moto > 0 ? 1 : 0, s.v); }
    if (this.bubT > 0) { if (this.bubWait > 0) { this.bubWait -= dt; if (this.bubWait <= 0) this.ui.bubble(this.bubS); } else { this.bubT -= dt; const vis = D.g.visible; const p = vis ? this.scr(D.g.position.x, 2.35, D.g.position.z) : [this.W / 2, this.H - 24]; this.ui.bubbleAt(p[0], p[1], this.W, this.H); if (this.bubT <= 0) this.ui.bubble(''); } }
  }
  under(d, x) { let h = 0; for (const o of this.sim.obs) { const K = KINDS[o.kind]; if (o.d0 > d + 1) break; if (K.stand && !o.gone && d > o.d0 && d < o.d1 && Math.abs(x - (o.lane - 1) * LANE) < K.hw) h = Math.max(h, (K.ramp ? Math.min(1, (d - o.d0) / K.ramp) : 1) * K.y1); } return h; }
  coach(d) { // the ghost hoof shows each move once
    const S = this.save; if (this.isDemo || this.daily || (S.taught.L && S.taught.U && S.taught.D)) return; let k = ''; const s = this.sim; if (!S.taught.L && s.time > 2.2 && s.time < 5) k = 'L'; else for (const o of s.obs) { const c = Sim.at(o, d) - d; if (c < 0.5 || c > s.v * 1.5 || o.lane !== s.lane || o.gone) continue; const q = { J: 'U', S: 'D', B: 'L' }[KINDS[o.kind].cls]; if (q && !S.taught[q]) { k = q; break; } } if (k !== this.hintK) { this.hintK = k; this.ui.hint(k); }
  }
  render() { this.r.info.reset(); this.w.flush(); this.r.render(this.scene, this.cam); }
}
function ads() { if (!web || !/^\/(koza|dida)\//.test(location.pathname)) return; const s = document.createElement('script'); s.src = '../ads.js?3'; s.async = true; s.onerror = () => s.remove(); document.head.append(s); }
const boot = () => { const G = new Game(); window.KOZA = { get state() { return G.state; }, get sim() { return G.sim; }, start: s => G.start(s), demo: s => G.demo(s) }; if (TEST) Object.assign(window.KOZA, { G, THREE, info: () => ({ calls: G.r.info.render.calls, tris: G.r.info.render.triangles, geo: G.r.info.memory.geometries, tex: G.r.info.memory.textures, prog: G.r.info.programs.length }), warp(d) { const b = G.bot || new Bot(G.sim); while (G.sim.d < d && !G.sim.over) { b.step(); G.sim.step(); G.sim.ev.length = 0; } G.pd = G.sim.d; G.px = G.sim.x; G.py = G.sim.y; G.biome = Math.floor(G.sim.d / BIOME_LEN); G.gapT = 0; G.gap = 11; G.recShown = true; }, tick(sec, draw = true) { for (let i = 0; i < Math.round(sec * 60); i++) G.advance(1 / 60); if (draw) G.render(); } }); document.body.dataset.ready = '1'; ads(); };
if (document.fonts && document.fonts.load) Promise.race([Promise.all([document.fonts.load('20px Dela', 'Ко'), document.fonts.load('700 16px Rub', 'Ко')]), new Promise(r => setTimeout(r, 1500))]).then(boot, boot); else boot();
