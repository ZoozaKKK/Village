// Plays the generator's validated path with ordinary inputs. Used by the tests and by the attract mode.
import { canGo, exitAt } from './gen.js';
export class Bot {
  constructor(sim, opt = {}) { this.sim = sim; this.i = 0; this.did = false; this.opt = opt; this.late = []; this.rnd = opt.rnd; }
  say(c) {
    if (this.rnd) { // a clumsy player: slow hands, sometimes the wrong move
      if (this.rnd.next() < this.opt.err) c = this.rnd.pick(['L', 'R', 'U', 'D', '']);
      this.late.push([this.sim.time + this.opt.delay * this.rnd.next(), c]);
    } else this.sim.input(c);
  }
  step() {
    const s = this.sim, g = s.gen, early = (this.opt.lead || 0) * s.v; // people aim a little ahead, so they are early as often as late
    if (this.late.length && this.late[0][0] <= s.time) { const c = this.late.shift()[1]; if (c) s.input(c); }
    const A = g.rows[this.i - g.base], B = g.rows[this.i + 1 - g.base];
    if (!A) { this.i = g.base; return; }
    if (!B) return;
    if (!this.moved && s.d >= exitAt(A, A.p, B.p, A.v) + 0.02) {
      this.moved = true;
      for (let n = s.lane; n !== B.p; n += n < B.p ? 1 : -1) this.say(n < B.p ? 'R' : 'L');
    }
    // a person who notices the wrong lane goes back
    if (this.opt.fix && this.moved && !this.late.length && s.lane !== B.p && s.time > (this.fixAt || 0)) { this.fixAt = s.time + this.opt.fix; this.say(s.lane < B.p ? 'R' : 'L'); }
    const c = B.cells[B.p];
    if (this.moved && !this.did && c) {
      if (c.cls === 'J' && s.d >= c.mid - 0.31 * s.v - early) { this.did = true; this.say('U'); }
      if (c.cls === 'S' && s.d >= c.d0 - 0.6 - 0.05 * s.v - early * 2.2) { this.did = true; this.say('D'); }
    }
    const next = g.rows[this.i + 2 - g.base], end = next ? Math.min(exitAt(B, B.p, next.p, B.v), next.d) : B.d;
    if (s.d >= end - s.v / 60) { this.i++; this.moved = false; this.did = false; }
  }
}
