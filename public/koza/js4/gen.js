// Seeded road generator with a solver. Every lane a careful player can reach must lead on: no traps.
import { Rng } from './rng.js';
import { V0, pace, gapT, KINDS, BIOMES, BIOME_KINDS, BIOME_LEN, POWERS, LANE, G, JUMP_V } from './config.js';

// J jump, S slide, B block by biome. c cart, R cart with a ramp, T wedding table, g geese, b bicycle, t tractor, h rolling bale.
const A = (tier, rows, set) => ({ tier, rows: rows.split(' '), set: set || '' });
export const CHUNKS = [
  A(0, 'J.. ... .B. ...'), A(0, '.J. ... ..B ...'), A(0, 'S.. ... .J. ...'), A(0, '.S. ... B.. ...'), A(0, '.B. ... ..J ...'), A(0, '..S ... .J. ...'), // one thing at a time
  A(1, 'J.. ... ..J ...'), A(1, '.J. ... J.J ...'), A(1, '.B. ... B.. ...'), A(1, 'S.. ... .S. ..S'),
  A(1, 'B.. ... ..B .J.'), A(1, 'JJ. ... .JJ ...'), A(1, '.S. ... S.S ...'), A(1, '.g. ... J.. ..B'),
  A(2, 'B.B ... .J. S..'), A(2, 'JJJ ... .B. ...'), A(2, 'SSS ... B.. ..B'), A(2, '.R. ... J.. ..J'),
  A(2, 'BJ. ... .JB ...'), A(2, 'gJ. ... ..S .B.'), A(2, 'S.B ... BS. ...'), A(2, 'b.. ..J .J. ...'),
  A(2, '.h. ... J.J ...'), A(2, 'R.J ... ..B J..'),
  A(3, 'BB. ... .BB ...'), A(3, 'JBJ ... SBS ...'), A(3, 'h.. ..h ... JJJ'), A(3, 't.. ..J .S. ...'),
  A(3, 'B.R J.. ..B .J.'), A(3, 'SJS ... BJB ...'), A(3, 'ggg ... .B. S.S'), A(3, '.b. J.. ..J B.B'),
  A(3, 'JSB ... BSJ ...'), A(3, 'J.B B.J J.B ...'), A(3, 'SSS JJJ ... .B.'),
  A(4, 'BJB ... SBB ... BBJ'), A(4, 'B.B .B. B.B .B.'), A(4, 't.J ..S J.. ..B'), A(4, 'JJJ SSS ... B.B'),
  A(4, 'RB. ..S .J. B.B'), A(4, '.t. h.. ..h ...'), A(4, 'JBS SBJ JBS ...'),
  A(5, 'BBJ ... JBB ... BSB'), A(5, 't.B ..J bJ. ..S'), A(5, 'JJJ B.B SSS .B.'), A(5, 'SBB BB. JBB .BB'),
  A(5, 'ht. ..J .B. SJS'), A(5, 'BJB JBJ BSB SBS'),
  A(2, 'ggg ... g.g ggg ... .g.', 'geese'), A(2, 'S.S .T. J.J ...', 'wedding'), A(3, 't.. ..t ... .t. J.J', 'convoy')
];
const CODE = { c: 'cart', R: 'ramp', T: 'table', g: 'geese', b: 'bike', t: 'tractor', h: 'bale' };
const REST = A(0, '...');
const INTRO = [ // seconds and row, first runs only
  [6, 'JJJ'], [9, 'SSS'], [11, '...'], [13, '.c.'], [15, '...'], [17, '...'], [18.8, 'J.J']
];
export const biomeAt = (d, from = 0) => (Math.floor(Math.max(0, d) / BIOME_LEN) + from) % BIOMES.length;
const jumpY = s => { const y = JUMP_V * s - 0.5 * G * s * s; return y > 0 ? y : 0; };

// Can a careful player get from lane a of row A to lane b of row B? Speed v, 0.25 s to react, 0.15 s per lane.
export function canGo(A, a, B, b, v) {
  const cb = B.cells[b];
  if (cb && cb.cls === 'B') return false;
  const lo = Math.min(a, b), hi = Math.max(a, b);
  const w = window_(A, a, B, b, v, lo, hi);
  const act = a !== b || (cb && cb.cls !== 'R');
  return w >= (act ? 0.25 + 0.15 * (hi - lo) : 0);
}
export function exitAt(A, a, b, v) {
  const ca = A.cells[a], lo = Math.min(a, b), hi = Math.max(a, b);
  let ex = A.d;
  if (ca) ex = ca.cls === 'J' ? ca.mid + 0.33 * v : ca.cls === 'R' ? ca.d1 + 0.3 * v : ca.d1 + 0.6;
  for (let l = lo; l <= hi; l++) if (l !== a && A.cells[l]) ex = Math.max(ex, A.cells[l].d1 + 0.95);
  return ex;
}
function window_(A, a, B, b, v, lo, hi) {
  const cb = B.cells[b];
  let en = B.d;
  if (cb) en = cb.cls === 'J' ? cb.mid - 0.31 * v : cb.cls === 'R' ? cb.d0 - 0.4 : cb.d0 - 0.6 - 0.05 * v;
  for (let l = lo; l <= hi; l++) if (l !== b && B.cells[l]) en = Math.min(en, B.cells[l].d0 - 0.95);
  return (en - exitAt(A, a, b, v)) / v;
}

export class Gen {
  constructor(seed, opt = {}) {
    this.r = new Rng(seed); this.opt = opt;
    this.t = 0; this.s = 0; this.d = 0;            // nominal clock, speed above V0, distance
    this.rows = [{ d: 0, cells: [null, null, null], reach: 2, p: 1, v: V0 }];
    this.base = 0;                                  // index of rows[0], old rows are dropped
    this.recent = []; this.lead = ''; this.busy = [0, 0, 0];
    this.nextPower = opt.intro ? 12 : this.r.range(6, 9); this.nextLetter = 40; this.nLet = 0;
    this.nextSet = this.r.range(45, 60); this.lastPower = '';
    this.nextGift = 200 + this.r.range(0, 80); this.cab = { on: true, n: 0 }; this.single = 0; this.id = 1;
    this.stats = { reroll: 0, rest: 0, chunks: 0, rows: 0 };
    this.obs = []; this.items = [];                 // waiting to be taken by the simulation
    if (opt.intro) this.intro(); else this.lead_in();
  }
  get v() { return V0 + this.s; }
  advance(dist) { // move the nominal clock forward by a distance, exactly as the simulation does
    while (dist > 1e-9) {
      const st = Math.min(dist, this.v / 60), h = st / this.v;
      this.t += h; this.d += st; dist -= st; this.s += pace(this.s) * h;
    }
  }
  save() { return [this.t, this.s, this.d, this.single, this.busy[0], this.busy[1], this.busy[2], this.id]; }
  load(a) { [this.t, this.s, this.d, this.single, this.busy[0], this.busy[1], this.busy[2], this.id] = a; }
  lead_in() { // two quiet rows, Grandpa is still turning round
    const rows = [];
    for (let i = 0; i < 2; i++) { this.advance(14); rows.push({ d: this.d, cells: [null, null, null], v: this.v }); }
    this.check(rows); this.commit(rows);
  }
  intro() {
    for (const [t, str] of INTRO) {
      while (this.t < t) this.advance(this.v / 60);
      const row = this.build(str, this.d, null);
      if (!this.check([row])) throw new Error('intro row is not solvable');
      if (t === 6) this.cab = { on: true, n: 9 };
      this.commit([row]);
    }
  }
  cell(kind, lane, d) {
    const K = KINDS[kind], long = K.len > 3 && !K.k;
    const d0 = long ? d - 0.8 : d - K.len / 2;
    const c = { id: this.id++, kind, cls: K.cls, lane, d0, d1: d0 + K.len, mid: d0 + K.len / 2, D: d, side: 0 };
    if (K.roll) c.side = lane === 0 ? -1 : lane === 2 ? 1 : (this.id & 1 ? 1 : -1);
    if (K.k) this.busy[lane] = d + K.k * 95;
    return c;
  }
  build(str, d, mirror) {
    const bk = BIOME_KINDS[BIOMES[biomeAt(d, this.opt.from || 0)]], r = this.r, cells = [null, null, null];
    const pick = { J: r.pick(bk.J), S: r.pick(bk.S), B: r.pick(bk.B) };
    for (let l = 0; l < 3; l++) {
      const ch = str[mirror ? 2 - l : l];
      if (ch === '.' || d < this.busy[l]) continue; // something is driving here
      cells[l] = this.cell(pick[ch] || CODE[ch], l, d);
    }
    return { d, cells, v: this.v };
  }
  // Marks reachable lanes. False if any reachable lane is a dead end or the choice is too narrow for too long.
  check(rows) {
    let prev = this.rows[this.rows.length - 1], single = this.single;
    for (const row of rows) {
      let reach = 0;
      for (let a = 0; a < 3; a++) {
        if (!(prev.reach >> a & 1)) continue;
        let any = false;
        for (let b = 0; b < 3; b++) if (canGo(prev, a, row, b, row.v)) { reach |= 1 << b; any = true; }
        if (!any) return false;
      }
      const n = (reach & 1) + (reach >> 1 & 1) + (reach >> 2 & 1);
      single = n === 1 ? single + 1 : 0;
      if (single > 3) return false;
      row.reach = reach; prev = row;
    }
    this.single = single;
    return true;
  }
  place(chunk, stretch) {
    const mirror = this.r.next() < 0.5, out = [];
    let prevEnd = this.d;
    { const last = this.rows[this.rows.length - 1]; for (const c of last.cells) if (c) prevEnd = Math.max(prevEnd, c.d1); }
    for (const str of chunk.rows) {
      const T = gapT(this.t, this.opt.kind) * stretch;
      let d = Math.max(prevEnd, this.d) + this.v * T;
      const g = Math.round(d / BIOME_LEN) * BIOME_LEN; // keep gates clear
      if (g > 0 && d > g - 9 && d < g + 8) d = g + 8;
      if (chunk.rows.length && /[RT]/.test(str) && g > 0 && d < g && d > g - 26) d = g + 8;
      this.advance(d - this.d);
      const row = this.build(str, d, mirror);
      out.push(row); prevEnd = d;
      for (const c of row.cells) if (c && !KINDS[c.kind].k) prevEnd = Math.max(prevEnd, c.d1);
    }
    return out;
  }
  choose() {
    const t = this.t, ph = t % 29, slow = this.opt.kind ? 45 : 32, base = Math.min(5, t / slow + (t > 20 ? 0.4 : 0));
    if (ph > 26.5) return REST; // one short breath
    if (t > this.nextSet) { this.nextSet = t + this.r.range(45, 60); return this.r.pick(CHUNKS.filter(c => c.set)); }
    const want = ph > 20 ? base + (t < 60 ? 0.4 : 1.2) : base - 0.7 + ph / 20;
    const w = CHUNKS.map((c, i) => {
      if (c.set || c.rows.join('').match(/[^.]/)[0] === this.lead) return 0;
      const f = Math.max(0, 1.6 - Math.abs(c.tier - want));
      return f * f * (this.recent.includes(i) ? 0.2 : 1);
    });
    let x = this.r.next() * w.reduce((a, b) => a + b, 0);
    for (let i = 0; i < w.length; i++) if ((x -= w[i]) < 0) { this.pickI = i; return CHUNKS[i]; }
    return REST;
  }
  chunk() {
    const save = this.save();
    let rows = null, c = null;
    for (let i = 0; i < 8; i++) {
      c = this.choose();
      const got = this.place(c, 1 + 0.07 * i);
      if (this.check(got)) { rows = got; break; }
      this.stats.reroll++; this.load(save);
    }
    if (!rows) {
      this.stats.rest++; c = REST; rows = this.place(REST, 1.3);
      if (!this.check(rows)) throw new Error('breather is not solvable');
    }
    this.stats.chunks++;
    if (c !== REST) {
      this.lead = c.rows.join('').match(/[^.]/)[0];
      this.recent.push(this.pickI); if (this.recent.length > 6) this.recent.shift();
    }
    this.commit(rows, c === REST);
  }
  // Choose the cabbage path (any reachable step works, there are no dead ends), then lay out cabbages and power-ups.
  commit(rows, rest) {
    const r = this.r;
    for (const row of rows) {
      const A = this.rows[this.rows.length - 1], opts = [];
      for (let b = 0; b < 3; b++) if (canGo(A, A.p, row, b, row.v)) opts.push(b);
      const spicy = opts.filter(b => b !== A.p || row.cells[b]);
      row.p = spicy.length && r.next() < 0.6 ? r.pick(spicy) : r.pick(opts);
      if (this.opt.intro && this.t < 14 && row.cells.every(c => c)) row.p = this.t < 7 ? 2 : A.p;
      for (const c of row.cells) if (c) this.obs.push(c);
      this.lay(A, row, rest);
      const pp = this.rows[this.rows.length - 2];
      if (pp && r.next() < 0.16) this.gold(pp, A, row);
      if (pp && A.d > this.nextGift) this.gift(pp, A, row);
      if (this.t > this.nextPower && !row.cells[row.p]) {
        let k; do k = r.pick(POWERS); while (k === this.lastPower);
        if (this.opt.intro && !this.lastPower) k = 'magnet';
        this.lastPower = k; this.nextPower = this.t + r.range(12, 17);
        this.items.push({ id: this.id++, type: 'power', kind: k, x: (row.p - 1) * LANE, y: 0.9, d: row.d, pull: 0, got: false });
      }
      else if (row.d > this.nextLetter && !row.cells[row.p]) { // a letter of the word, on the way she can take
        this.items.push({ id: this.id++, type: 'letter', kind: '', x: (row.p - 1) * LANE, y: 1, d: row.d, pull: 0, got: false }); this.nextLetter = row.d + (++this.nLet < 4 ? r.range(40, 60) : r.range(95, 135));
      }
      this.rows.push(row); this.stats.rows++;
    }
  }
  cabbage(x, y, d, gold) {
    this.items.push({ id: this.id++, type: gold ? 'gold' : 'cab', kind: '', x, y, d, pull: 0, got: false });
  }
  lay(A, B, rest) {
    const cab = this.cab, r = this.r;
    if (cab.n <= 0) { cab.on = !cab.on; cab.n = cab.on ? r.pick([3, 4, 5, 6]) : 1; }
    cab.n--;
    if (!cab.on && !rest && !(B.cells[B.p] && B.cells[B.p].cls === 'R')) return;
    const v = B.v, cb = B.cells[B.p], xa = (A.p - 1) * LANE, xb = (B.p - 1) * LANE;
    const from = exitAt(A, A.p, B.p, v) + 0.2 * v;
    let to = B.d - 1;
    if (cb) to = cb.cls === 'J' ? cb.mid - 0.34 * v : cb.d0 - 1.2;
    for (let l = 0; l < 3; l++) if (l !== B.p && B.cells[l] && xa !== xb) to = Math.min(to, B.cells[l].d0 - 1.2);
    const n = Math.min(rest ? 6 : 8, Math.floor((to - from) / 1.6) + 1);
    if (n >= 2) {
      const start = to - (n - 1) * 1.6, turn = 0.2 * v;
      for (let i = 0; i < n; i++) {
        const d = start + i * 1.6, u = xa === xb ? 1 : Math.min(1, (d - start) / turn);
        this.cabbage(xa + (xb - xa) * u * u * (3 - 2 * u), 0.5, d);
      }
    }
    if (!cb) return;
    if (cb.cls === 'J') for (let i = -2; i <= 2; i++) this.cabbage(xb, 0.55 + jumpY(0.31 + i * 0.105), cb.mid + i * 0.105 * v);
    if (cb.cls === 'R') {
      const K = KINDS[cb.kind], a = cb.d0 + K.ramp + 0.3, m = K.len - K.ramp - 0.6, q = 12;
      for (let i = 0; i < q; i++) this.cabbage(xb, K.y1 + 0.5, a + m * i / (q - 1));
    }
  }
  gold(A, B, C) { // golden cabbage off the safe path, but always escapable
    for (let b = 0; b < 3; b++) {
      if (b === B.p || (B.cells[b] && B.cells[b].cls === 'R')) continue;
      if (!canGo(A, A.p, B, b, B.v) || !canGo(B, b, C, C.p, C.v)) continue;
      const c = B.cells[b];
      this.cabbage((b - 1) * LANE, c && c.cls === 'J' ? 2.3 : 0.6, c && c.cls === 'J' ? c.mid : B.d, true);
      return;
    }
  }
  gift(A, B, C) { // a neighbour holds a golden cabbage over an edge lane, away from the easy path, always escapable
    for (const b of B.d & 1 ? [0, 2] : [2, 0]) {
      if (b === B.p || B.cells[b] || B.d < this.busy[b] || !canGo(A, A.p, B, b, B.v) || !canGo(B, b, C, C.p, C.v)) continue;
      this.cabbage((b - 1) * LANE, 1.15, B.d, true); this.items[this.items.length - 1].who = 1 + (this.id % 4); this.nextGift = B.d + 400 + this.r.range(-40, 40); return;
    }
  }
  upTo(d) { while (this.d < d) this.chunk(); }
  forget(d) { while (this.rows.length > 4 && this.rows[1].d < d - 40) { this.rows.shift(); this.base++; } }
}
