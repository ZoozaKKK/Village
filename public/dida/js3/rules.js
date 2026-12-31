/* Продай діда 6: політ. Rules and physics, no DOM, no clock. 1 unit = 1 metre, y grows up, fixed 120 Hz.
   Grandpa is flung out of the village; every head he bounces on raises the price; whoever he lands next to buys him. */
(function (root) {
  'use strict';
  const SG = root.SG = root.SG || {}, DT = 1 / 120, GOAL = 1000000;
  const T = { g: 24, v0: 20, drag: 0.015, rest: 0.38, fr: 0.72, stop: 3.2, slide: 11, head: 11.5, headVx: 1, dive: 34, perfect: 1.18, boostY: 11, boostX: 5, vmax: 62 };
  // Six lands. rate: hryvnias for a metre there.
  const ZONES = [
    { id: 'village', from: 0, rate: 1, who: ['n_farmer', 's24', 's31', 's33'] },
    { id: 'field', from: 250, rate: 1.6, who: ['s34', 'farmer', 'n_khrystia', 's43'] },
    { id: 'market', from: 600, rate: 2.6, who: ['edik', 'n_mayor', 'n_farmer', 'n_khrystia'] },
    { id: 'city', from: 1200, rate: 4.2, who: ['olesia', 'n_city', 's42', 'tourist'] },
    { id: 'hills', from: 2200, rate: 7, who: ['colonel', 'seer', 'postman', 'farmer'] },
    { id: 'sea', from: 3600, rate: 12, who: ['rich', 'tourist', 's42', 'n_city'] }
  ];
  const zoneAt = x => { let k = 0; ZONES.forEach((z, i) => { if (x >= z.from) k = i; }); return k; };
  // What lies on the way. w: weight on the ground, hw: half width, h: height of the top.
  const KINDS = { person: { h: 2.5, hw: 1.15 }, goat: { h: 2.1, hw: 1.2 }, sofa: { h: 1.5, hw: 1.7 }, tractor: { h: 2.4, hw: 2 }, cow: { h: 2.2, hw: 1.6 }, pond: { h: 0, hw: 2.4 }, hay: { h: 1.6, hw: 1.5 }, goose: { r: 1.5 }, borscht: { r: 1.6 }, coin: { r: 1.5 }, rocket: { r: 1.9 } };
  const UPS = { // five things to buy, twelve levels each
    sling: { base: 25, k: 2.05 }, bounce: { base: 35, k: 2.08 }, borscht: { base: 45, k: 2.08 }, beard: { base: 50, k: 2.05 }, talk: { base: 40, k: 2.08 }
  };
  const MAX = 12, cost = (id, lv) => (lv >= MAX ? 0 : Math.round(UPS[id].base * Math.pow(UPS[id].k, lv) / 5) * 5);
  const charges = lv => 1 + Math.floor((lv + 1) / 3); // 1, 1, 2, 2, 2, 3 ...
  function rng(a) { return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

  class Flight {
    constructor(seed, up) {
      this.r = rng(seed); this.up = Object.assign({ sling: 0, bounce: 0, borscht: 0, beard: 0, talk: 0 }, up);
      this.x = 0; this.y = 3; this.vx = 0; this.vy = 0; this.t = 0; this.phase = 'ready'; this.ev = []; this.obj = []; this.gx = 13; this.ax = 24; this.id = 1; this.last = '';
      this.fuel = charges(this.up.borscht); this.diving = false; this.heads = 0; this.row = 0; this.bestRow = 0; this.coins = 0; this.top = 0; this.zone = 0; this.ride = 0; this.touches = 0; this.n = { goat: 0, goose: 0, perfect: 0, sofa: 0, tractor: 0, coin: 0, rocket: 0, pond: 0, cow: 0, hay: 0 }; this.lastWho = null;
      this.fill();
    }
    emit(type, o) { this.ev.push(Object.assign({ type, x: this.x, y: this.y }, o)); }
    get dist() { return Math.max(0, Math.floor(this.x)); }
    // Price now: metres by their land, times heads, times Grandpa's tongue, plus coins.
    get mult() { return Math.min(4, 1 + this.heads * 0.1); }
    get price() { let s = 0; for (let i = 0; i < ZONES.length; i++) { const a = ZONES[i].from, b = i + 1 < ZONES.length ? ZONES[i + 1].from : 1e9; if (this.x > a) s += (Math.min(this.x, b) - a) * ZONES[i].rate; } return Math.max(1, Math.round((s * 0.35 * this.mult + this.coins) * (1 + 0.22 * this.up.talk))); }
    fill() {
      const r = this.r;
      while (this.gx < this.x + 130) {
        const z = zoneAt(this.gx), q = r(); let kind = q < 0.5 ? 'person' : q < 0.62 ? 'goat' : q < 0.71 ? 'sofa' : q < 0.78 ? 'cow' : q < 0.86 ? 'tractor' : q < 0.93 ? 'pond' : 'hay';
        if (this.gx < 30) kind = 'person'; else if (kind === this.last && kind !== 'person') kind = 'person'; this.last = kind;
        const o = { id: this.id++, kind, x: this.gx, y: 0, hit: false }; if (kind === 'person') o.who = ZONES[z].who[Math.floor(r() * ZONES[z].who.length)]; this.obj.push(o);
        this.gx += KINDS[kind].hw + 4.2 + r() * (6 + Math.min(6, this.gx / 500));
      }
      while (this.ax < this.x + 130) { // things in the air
        const q = r(), y = 5 + r() * (8 + Math.min(24, this.up.sling * 1.6 + this.up.bounce)); 
        if (q < 0.62) { const n = 4 + Math.floor(r() * 4), up = r() < 0.5 ? 1 : -1; for (let i = 0; i < n; i++) this.obj.push({ id: this.id++, kind: 'coin', x: this.ax + i * 1.9, y: Math.max(3.5, y + up * Math.sin(i / (n - 1) * 3.14) * 2.4), hit: false }); this.ax += n * 1.9; }
        else this.obj.push({ id: this.id++, kind: q < 0.82 ? 'goose' : q < 0.95 || this.ax < 150 ? 'borscht' : 'rocket', x: this.ax, y, hit: false });
        this.ax += 9 + r() * 13;
      }
      if (this.obj.length > 140 || this.obj[0] && this.obj[0].x < this.x - 60) this.obj = this.obj.filter(o => o.x > this.x - 45);
    }
    launch(angle, power) { // power 0..1
      if (this.phase !== 'ready') return; const v = T.v0 * (0.45 + 0.55 * power) * (1 + 0.085 * this.up.sling); this.vx = Math.cos(angle) * v; this.vy = Math.sin(angle) * v; this.phase = 'fly'; this.emit('launch', { power });
    }
    speedFor(angle, power) { const v = T.v0 * (0.45 + 0.55 * power) * (1 + 0.085 * this.up.sling); return [Math.cos(angle) * v, Math.sin(angle) * v]; }
    dive() { if (this.phase !== 'fly' || this.diving || this.ride > 0 || this.y < 2.6) return false; this.diving = true; this.vy = Math.min(this.vy, 0) - T.dive * 0.6; this.emit('dive'); return true; }
    boost() { if (this.phase !== 'fly' || this.fuel < 1 || this.ride > 0) return false; this.fuel--; this.diving = false; this.sliding = false; const k = 1 + 0.05 * this.up.borscht; this.vy = Math.max(this.vy, 0) * 0.35 + T.boostY * k; this.vx += T.boostX * k; this.emit('boost'); return true; }
    step() {
      if (this.phase !== 'fly') return; this.t += DT;
      if (this.ride > 0) { this.ride -= DT; this.vx = Math.max(this.vx, 30); this.vy = 5; if (this.ride <= 0) this.emit('rideEnd'); }
      else { if (!this.sliding) this.vy -= T.g * DT * (this.vy < 0 && !this.diving ? 1 - 0.028 * this.up.beard : 1); if (this.diving) this.vy = Math.max(this.vy - 40 * DT, -T.dive); this.vx *= 1 - T.drag * (1 - 0.055 * this.up.beard) * this.vx * DT * 0.35; }
      this.vx = Math.min(T.vmax, this.vx); const py = this.y; this.x += this.vx * DT; this.y += this.vy * DT; if (this.y > this.top) this.top = this.y;
      const z = zoneAt(this.x); if (z > this.zone) { this.zone = z; this.emit('zone', { z }); }
      for (const o of this.obj) { if (o.hit || o.x < this.x - 6) continue; const K = KINDS[o.kind], dx = Math.abs(o.x - this.x);
        if (K.r) { if (dx < K.r && Math.abs(o.y - this.y - 1) < K.r + 0.5) this.air(o); }
        else if (dx < K.hw + 0.5 && this.vy <= 0 && this.ride <= 0) { if (o.kind === 'pond') { if (this.y <= 0.05) this.touch(o); } else if (this.y <= K.h && py >= K.h - 1.3 && !this.sliding) this.touch(o); else if (this.sliding && this.y < 0.1 && o.kind !== 'pond') this.touch(o); } }
      if (this.y <= 0) this.ground();
      if (this.sliding) { this.vx -= T.slide * DT * (1 - 0.03 * this.up.bounce); if (this.vx < 0.4) return this.finish(); }
      if ((++this.k & 31) === 0 || !this.k) { this.k = this.k || 1; this.fill(); }
    }
    ground() {
      this.y = 0; if (this.sliding) { this.vy = 0; return; }
      const hard = this.diving, lv = this.up.bounce; if (this.row) this.emit('rowEnd', { row: this.row }); this.row = 0; this.diving = false;
      const up = -this.vy * Math.min(0.72, T.rest + 0.02 * lv) * (hard ? 0.62 : 1); this.vx *= Math.min(0.93, T.fr + 0.013 * lv) * (hard ? 0.86 : 1);
      this.emit('ground', { hard: Math.min(1, -this.vy / 30) }); if (up < T.stop) { this.vy = 0; this.sliding = true; } else this.vy = up;
    }
    touch(o) {
      const lv = this.up.bounce, p = this.diving, k = (p ? T.perfect : 1) * (1 + 0.05 * lv), tire = 1 / (1 + this.touches * 0.035), keep = Math.min(0.97, 0.84 + 0.011 * lv + (p ? 0.05 : 0)) - 0.12 * (1 - tire); this.touches++; o.hit = true; o.at = this.t;
      if (o.kind === 'pond') { this.n.pond++; this.vx *= 0.62; this.vy = 6; this.diving = false; this.sliding = false; this.row = 0; this.emit('pond', { o }); return; }
      if (o.kind === 'hay') { this.n.hay++; this.vx *= 0.66; this.vy = 9; this.y = 1.6; this.diving = false; this.sliding = false; this.emit('hay', { o }); return; }
      this.sliding = false; this.diving = false; this.y = Math.max(this.y, KINDS[o.kind].h); if (p) this.n.perfect++;
      if (o.kind === 'person') { this.heads++; this.row++; this.lastWho = o.who; this.vy = T.head * k; this.vx = this.vx * keep + T.headVx * k * tire; }
      else if (o.kind === 'goat') { this.n.goat++; this.vy = 10 * k; this.vx += 6 * k * tire; }
      else if (o.kind === 'sofa') { this.n.sofa++; this.vy = 17 * k; this.vx *= keep; }
      else if (o.kind === 'cow') { this.n.cow++; this.vy = 13 * k; this.vx = this.vx * keep + 3 * k * tire; }
      else if (o.kind === 'tractor') { this.n.tractor++; this.vy = 11 * k; this.vx = Math.max(this.vx + 1.5 * tire, 15 * (1 + 0.06 * lv) * (0.5 + 0.5 * tire)); }
      this.bestRow = Math.max(this.bestRow, this.row); this.emit('hit', { o, perfect: p });
    }
    air(o) {
      o.hit = true; o.at = this.t;
      if (o.kind === 'coin') { this.n.coin++; this.coins += [1, 2, 4, 7, 12, 22][zoneAt(o.x)]; this.emit('coin', { o }); }
      else if (o.kind === 'goose') { this.n.goose++; this.diving = false; this.vy = Math.max(this.vy, 8); this.vx += 2.5; this.emit('goose', { o }); }
      else if (o.kind === 'borscht') { this.fuel = Math.min(9, this.fuel + 1); this.emit('borscht', { o }); }
      else if (o.kind === 'rocket') { this.n.rocket++; this.ride = 1.7; this.diving = false; this.emit('rocket', { o }); }
    }
    finish() { // the nearest person buys him; if nobody stands near, somebody from this land runs up
      this.vx = 0; this.phase = 'done'; let b = null; for (const o of this.obj) if (o.kind === 'person' && Math.abs(o.x - this.x) < 9 && (!b || Math.abs(o.x - this.x) < Math.abs(b.x - this.x))) b = o;
      const W = ZONES[this.zone].who; this.buyer = b ? b.who : this.lastWho && W.includes(this.lastWho) ? this.lastWho : W[Math.floor(this.r() * W.length)]; this.buyerObj = b; this.emit('done');
    }
  }
  // One small order at a time. Done in one flight or over several.
  const TASKS = [['heads', 3, 0], ['dist', 120, 0], ['goat', 1, 1], ['coin', 20, 1], ['perfect', 3, 1], ['row', 3, 0], ['dist', 300, 0], ['goose', 3, 1], ['top', 25, 0], ['tractor', 3, 1], ['heads', 10, 0], ['dist', 700, 0], ['rocket', 1, 1], ['perfect', 12, 1], ['row', 6, 0], ['cow', 6, 1], ['dist', 1300, 0], ['top', 50, 0], ['coin', 200, 1], ['heads', 25, 0], ['goat', 15, 1], ['dist', 2300, 0], ['row', 10, 0], ['rocket', 6, 1], ['perfect', 60, 1], ['dist', 3700, 0], ['heads', 50, 0], ['top', 90, 0], ['dist', 6000, 0]];
  const reward = i => Math.round(25 * Math.pow(1.42, i) / 5) * 5, taskValue = (k, f) => (k === 'heads' ? f.heads : k === 'dist' ? f.dist : k === 'row' ? f.bestRow : k === 'top' ? Math.floor(f.top) : f.n[k] || 0);
  SG.rules = { DT, GOAL, T, ZONES, KINDS, UPS, MAX, TASKS, cost, charges, zoneAt, reward, taskValue, Flight };
})(typeof window !== 'undefined' ? window : globalThis);
