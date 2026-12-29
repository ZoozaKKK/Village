// The game without pictures: fixed 60 Hz steps, no DOM, no Math.random. Same seed and inputs give the same run.
import {
  DT, LANE, V0, LANE_T, G, JUMP_V, BOOT_V, SLIDE_T, SLAM_T, COYOTE, BUFFER, HX, HD, H_STAND, H_SLIDE,
  KINDS, GRACE, GRACE_KIND, pace, CHASE_T, LATE, POWER_T, MAD_NEAR, MAD_T, SLIP_T, SLIP_BONUS, VISITS, GIFT, WORD, WORD_PRIZE, WORD_MAX
} from './config.js';
import { Gen } from './gen.js';

export class Sim {
  // opt: intro (first runs), daily, up {power: level}, mult score multiplier, vscale for tests
  constructor(seed, opt = {}) {
    this.seed = seed >>> 0; this.opt = opt; this.gen = new Gen(this.seed, opt);
    this.up = opt.daily ? {} : (opt.up || {}); this.mult = opt.daily ? 1 : (opt.mult || 1);
    this.tick = 0; this.time = 0; this.s = 0; this.d = 0; this.v = V0; this.vk = 1;
    this.lane = 1; this.fromLane = 1; this.x = 0; this.x0 = 0; this.lt = 1; this.px = 0; this.leftAt = -9; this.leftLane = -1;
    this.y = 0; this.vy = 0; this.ground = true; this.coyote = 0; this.slide = 0; this.slam = false; this.buf = ''; this.bufT = 0;
    this.obs = []; this.items = []; this.q = []; this.ev = [];
    this.pow = { magnet: 0, boots: 0, bucket: 0, borsch: 0, moto: 0 };
    this.powMax = { magnet: 1, boots: 1, bucket: 1, borsch: 1, moto: 1 };
    this.safe = 0; this.stumbleT = 0; this.chase = 0; this.hits = 0; this.over = null; this.continued = false;
    this.cabs = 0; this.golds = 0; this.bonus = 0; this.combo = 0; this.comboT = 0; this.maxCombo = 0; this.clean = 0; this.cleanMax = 0;
    this.n = { jump: 0, slide: 0, near: 0, power: 0, smash: 0, geese: 0, stumble: 0, tractor: 0, top: 0, slip: 0, mad: 0, gift: 0 };
    this.mad = 0; this.nearRow = 0; this.slip = null; this.slipIn = 0; this.visit = 0;
    this.topT = 0; this.letters = 0; this.words = 0;
    this.fill();
  }
  get score() { return Math.floor(this.d) * this.mult + this.bonus; }
  get dist() { return Math.floor(this.d); }
  fill() {
    const g = this.gen; g.upTo(this.d + 170); g.forget(this.d);
    for (const o of g.obs) { o.hit = false; o.done = false; o.gone = false; this.obs.push(o); } g.obs.length = 0;
    for (const o of g.items) this.items.push(o); g.items.length = 0;
  }
  emit(type, a, b) { this.ev.push({ type, a, b }); }
  input(c) { if (!this.over) this.q.push(c); } // L R U D
  // Live position of an obstacle depends on the goat's distance only, never on the clock.
  static at(o, d) { const K = KINDS[o.kind]; return K.k ? o.D + K.k * Math.max(-60, o.D - d) : o.mid; }
  static ox(o, d) { const K = KINDS[o.kind]; return (o.lane - 1) * LANE + (K.roll ? o.side * K.roll * (o.D - d) : 0); }
  surface(d, x) { // height of whatever she can stand on
    let h = 0;
    for (const o of this.obs) {
      const K = KINDS[o.kind];
      if (o.d0 > d + 1) break;
      if (!K.stand || o.gone || d < o.d0 - 0.2 || d > o.d1 + 0.25 || Math.abs(x - (o.lane - 1) * LANE) > K.hw + 0.2) continue;
      const t = K.ramp ? Math.min(1, Math.max(0, (d - o.d0) / K.ramp)) * K.y1 : K.y1;
      if (this.y >= t - 0.45 || (K.ramp && this.ground && d - o.d0 < K.ramp && this.y >= t - 0.6)) h = Math.max(h, t);
    }
    return h;
  }
  act(c) {
    if (c === 'L' || c === 'R') {
      const n = this.lane + (c === 'L' ? -1 : 1);
      if (n < 0 || n > 2) { this.emit('edge', c === 'L' ? -1 : 1); return true; }
      if (this.lt >= 1) this.fromLane = this.lane;
      this.leftLane = this.lane; this.leftAt = this.time;
      this.lane = n; this.x0 = this.x; this.lt = 0; this.emit('lane', c === 'L' ? -1 : 1); return true;
    }
    if (c === 'U') {
      if (this.ground || this.coyote > 0) {
        this.vy = this.pow.boots > 0 ? BOOT_V : JUMP_V; this.ground = false; this.coyote = 0; this.slide = 0; this.slam = false;
        this.emit('jump', this.pow.boots > 0); return true;
      }
      return false;
    }
    if (c === 'D') {
      if (this.ground) { this.slide = SLIDE_T; this.emit('slide'); }
      else { this.slam = true; this.vy = Math.min(this.vy, -(this.y / SLAM_T)); this.emit('slam'); }
      return true;
    }
  }
  step() {
    this.tick++;
    if (this.over) return;
    this.time += DT;
    // speed follows distance, so the road ahead always matches the speed it was made for
    const nom = V0 + this.s;
    const want = this.pow.moto > 0 ? 1.4 : this.mad > 0 ? 1.12 : this.stumbleT > 0 ? 0.8 : 1;
    this.vk += (want - this.vk) * 0.12;
    this.v = nom * this.vk * (this.opt.vscale || 1);
    const pd = this.d, step = this.v * DT;
    this.d += step; this.s += pace(this.s) * (step / nom); this.clean += step;
    for (const k in this.pow) if (this.pow[k] > 0) { this.pow[k] -= DT; if (this.pow[k] <= 0) { this.pow[k] = 0; this.emit('powerEnd', k); if (k === 'moto') this.safe = Math.max(this.safe, 1); } }
    if (this.mad > 0 && (this.mad -= DT) <= 0) { this.mad = 0; this.safe = Math.max(this.safe, 1); this.emit('madEnd'); }
    if (this.safe > 0) this.safe -= DT;
    if (this.stumbleT > 0) this.stumbleT -= DT;
    if (this.chase > 0 && (this.chase -= DT) <= 0) this.emit('lost');
    if (this.comboT > 0 && (this.comboT -= DT) <= 0) this.combo = 0;
    if (this.coyote > 0) this.coyote -= DT;
    // inputs, all at once in order, one waiting in the buffer
    for (const c of this.q) if (!this.act(c)) { this.buf = c; this.bufT = BUFFER; }
    this.q.length = 0;
    if (this.bufT > 0) { this.bufT -= DT; if (this.act(this.buf)) this.bufT = 0; }
    // sideways
    this.px = this.x;
    if (this.lt < 1) {
      this.lt = Math.min(1, this.lt + DT / LANE_T);
      const u = 1 - this.lt; this.x = this.x0 + ((this.lane - 1) * LANE - this.x0) * (1 - u * u);
    }
    // up and down
    const sh = this.surface(this.d, this.x);
    if (this.ground) {
      if (sh < this.y - 0.3) { this.ground = false; this.vy = 0; this.coyote = COYOTE; }
      else this.y = sh;
    }
    if (!this.ground) {
      this.y += this.vy * DT - 0.5 * G * DT * DT; this.vy -= G * DT;
      if (this.vy <= 0 && this.y <= sh) {
        this.y = sh; this.vy = 0; this.ground = true; this.emit('land', this.slam);
        if (this.slam) { this.slam = false; this.slide = SLIDE_T; this.emit('slide'); }
      }
    }
    if (this.slide > 0 && this.ground) this.slide -= DT;
    if (this.ground && this.y > 0.9) this.topT += DT;
    this.collide(pd);
    this.collect();
    this.grandpa();
    if ((this.tick & 15) === 0) this.fill();
  }
  grandpa() { // his visits and his slipper: jokes and a bonus, they never end a run
    if (this.over) return;
    if (this.visit < VISITS.length && this.d >= VISITS[this.visit] && !(this.mad > 0)) { this.visit++; this.emit('visit', this.visit); this.slipIn = 1.4; }
    if (this.slipIn > 0 && (this.slipIn -= DT) <= 0 && !(this.mad > 0) && !(this.pow.moto > 0)) { this.slip = { t: SLIP_T, lane: this.lane }; this.emit('slipThrow', this.lane); }
    const q = this.slip; if (!q || (q.t -= DT) > 0) return; this.slip = null;
    if (Math.abs(this.x - (q.lane - 1) * LANE) < 1 && !(this.slide > 0) && this.y < 1) { this.emit('slipHit'); return; }
    this.n.slip++; const b = SLIP_BONUS * this.mult; this.bonus += b; this.emit('slipDodge', b);
  }
  collide(pd) {
    const top = this.y + (this.slide > 0 ? H_SLIDE : H_STAND);
    let w = 0;
    for (let i = 0; i < this.obs.length; i++) {
      const o = this.obs[i], K = KINDS[o.kind], c = Sim.at(o, this.d), pc = Sim.at(o, pd), h = K.len / 2;
      if (c + h < this.d - 14) continue; // far behind: drop
      this.obs[w++] = o;
      if (o.gone || o.hit || this.over) continue;
      if (this.mad > 0 && c + h > this.d - HD && c - h < this.d + 7 && Math.abs(Sim.ox(o, this.d) - this.x) < K.hw + 0.6 && !(K.stand && this.y > 0.5)) { this.bump(o, K, false, false); continue; } // Grandpa runs in front and clears the way with his forehead
      if (!o.done && c + h < this.d - HD) { o.done = true; this.pass(o); continue; }
      if (c - h > this.d + HD && pc - h > pd + HD) continue;
      if (c + h < this.d - HD) continue;
      const ox = Sim.ox(o, this.d), dx = Math.abs(this.x - ox), pen = K.hw + HX - dx;
      if (pen <= 0) continue;
      let y1 = K.y1;
      if (K.ramp) y1 = Math.min(1, Math.max(0, (this.d - o.d0) / K.ramp)) * K.y1;
      if (K.stand && this.y >= y1 - 0.45) continue;         // on top or landing on it
      if (this.y >= y1 || top <= K.y0) continue;
      if (this.pow.boots > 0 && !this.ground && !K.hard) continue;
      const wasX = K.hw + HX - Math.abs(this.px - Sim.ox(o, pd)) > 0;
      const wasD = pc - h <= pd + HD;
      this.bump(o, K, (!wasX && wasD) || pen < 0.3, (y1 - this.y < 0.28 && K.cls === 'J') || (K.cls === 'S' && this.time < LATE)); // cloth over the horns or a clipped toe: a stumble, not the end
    }
    this.obs.length = w;
  }
  bump(o, K, side, toe) {
    if (this.pow.moto > 0 || this.mad > 0 || this.safe > 0) {
      o.gone = true;
      if (this.pow.moto > 0 || this.mad > 0) { this.n.smash++; this.bonus += 15 * this.mult; }
      this.emit('smash', o); return;
    }
    if (this.pow.bucket > 0) { this.pow.bucket = 0; o.gone = true; this.safe = 0.9; this.emit('bucketHit', o); return; }
    const kind = this.opt.kind, first = this.hits < (kind ? 2 : 1) && this.time < (kind ? GRACE_KIND : GRACE); this.hits++;
    if (first || ((side || toe) && this.chase <= 0)) { // an early hit is forgiven and hardly brings Grandpa closer
      this.n.stumble++; this.chase = first ? 2.5 : CHASE_T + Math.min(22, Math.max(0, this.time - LATE) / 6); this.slipIn = first ? 0 : 2.2; this.nearRow = 0; this.stumbleT = 1; this.cleanMax = Math.max(this.cleanMax, this.clean); this.clean = 0; this.combo = 0; this.safe = 0.55;
      if (side && this.lane !== this.nearLane(o)) this.back(this.nearLane(o)); else if (!side) o.gone = true; else o.hit = true;
      if (side) o.hit = true;
      this.emit('stumble', o, side); return;
    }
    this.over = { kind: o.kind, side, t: this.time }; this.emit('caught', o);
  }
  nearLane(o) { // the lane she came from, away from the obstacle
    const ox = Sim.ox(o, this.d), l = Math.round(ox / LANE) + 1;
    const n = this.x > ox ? l + 1 : l - 1;
    return Math.max(0, Math.min(2, n < 0 || n > 2 ? this.fromLane : n));
  }
  back(l) { this.lane = l; this.x0 = this.x; this.lt = 0; }
  pass(o) {
    const K = KINDS[o.kind], same = o.lane === this.lane;
    if (same && this.y > 0.3 && K.cls === 'J') { this.n.jump++; if (o.kind === 'geese') this.n.geese++; this.emit('over', o); }
    if (same && K.cls === 'S' && this.y < 0.5) { this.n.slide++; this.emit('under', o); }
    if (o.kind === 'tractor') this.n.tractor++;
    const late = this.leftLane === o.lane && this.time - this.leftAt < 0.15 + (K.len + 0.9) / this.v + 0.12;
    const slim = same && K.cls === 'J' && this.y > 0 && this.y - K.y1 < 0.28 && this.pow.boots <= 0;
    if (late || slim) {
      this.combo = Math.min(9, this.combo + 1); this.comboT = 6; this.maxCombo = Math.max(this.maxCombo, this.combo);
      this.n.near++; const b = 10 * this.combo * this.mult; this.bonus += b; this.emit('near', b, this.combo);
      if (++this.nearRow >= MAD_NEAR && !(this.pow.moto > 0) && !(this.mad > 0)) { this.nearRow = 0; this.mad = MAD_T; this.chase = 0; this.slip = null; this.slipIn = 0; this.n.mad++; this.emit('mad'); }
    } else this.emit('pass', o);
  }
  collect() {
    const mag = this.pow.magnet > 0 ? 6 : this.pow.moto > 0 || this.mad > 0 ? 4 : 0, gy = this.y + (this.slide > 0 ? 0.35 : 0.7);
    let w = 0;
    for (let i = 0; i < this.items.length; i++) {
      const t = this.items[i];
      if (t.got || t.d < this.d - 10) continue;
      this.items[w++] = t;
      if (t.d > this.d + 9) continue;
      if (mag && t.type !== 'power' && !t.pull && Math.abs(t.d - this.d) < mag && Math.abs(t.x - this.x) < 5) t.pull = 0.001;
      if (t.pull) {
        t.pull = Math.min(1, t.pull + DT / 0.24); const u = t.pull * t.pull;
        t.x += (this.x - t.x) * u; t.y += (gy - t.y) * u; t.d += (this.d - t.d) * u;
      }
      if (t.pull >= 1 || (Math.abs(t.d - this.d) < 0.55 + this.v * DT && Math.abs(t.x - this.x) < 0.95 && t.y > this.y - 0.5 && t.y < this.y + 1.9)) {
        t.got = true;
        if (t.type === 'letter') {
          this.emit('letter', t, this.letters); this.letters++;
          if (this.letters === WORD) { this.letters = 0; const p = Math.min(WORD_MAX, WORD_PRIZE + 25 * this.words); this.words++; this.cabs += p; this.emit('word', p); if (!(this.pow.moto > 0) && !(this.mad > 0)) { this.mad = MAD_T; this.chase = 0; this.slip = null; this.slipIn = 0; this.n.mad++; this.emit('mad'); } }
        }
        else if (t.type === 'power') { this.take(t.kind); this.emit('power', t.kind, t); }
        else {
          const n = (t.type === 'gold' ? (t.who ? GIFT : 10) : 1) * (this.pow.borsch > 0 ? 2 : 1);
          this.cabs += n; if (t.type === 'gold') { this.golds++; if (t.who) this.n.gift++; } this.emit(t.type, t, n);
        }
      }
    }
    this.items.length = w;
  }
  take(k) {
    const T = POWER_T[k] * (1 + 0.15 * (this.up[k] || 0));
    this.pow[k] = T; this.powMax[k] = T; this.n.power++;
  }
  revive() { // after a bribe: Grandpa counts cabbages, the road ahead is cleared
    if (!this.over) return false;
    this.over = null; this.continued = true; this.slip = null; this.slipIn = 0; this.mad = 0; this.nearRow = 0; this.safe = 2.5; this.chase = 0; this.stumbleT = 0; this.y = 0; this.vy = 0;
    this.ground = true; this.slide = 0; this.q.length = 0; this.bufT = 0;
    for (const o of this.obs) if (Sim.at(o, this.d) < this.d + this.v * 1.6) o.gone = true;
    this.emit('revive'); return true;
  }
  hash() {
    let h = 2166136261; const f = n => { h = Math.imul(h ^ Math.round(n * 10000), 16777619); };
    [this.tick, this.d, this.x, this.y, this.v, this.lane, this.cabs, this.bonus, this.chase, this.mad, this.nearRow, this.slipIn, this.gen.r.s | 0, this.over ? 1 : 0].forEach(f);
    for (const o of this.obs) { f(o.d0); f(o.lane); }
    for (const o of this.items) { f(o.d); f(o.x); }
    return h >>> 0;
  }
}
