/* Продай діда / Sell Grandpa 5.0. Rules and physics. No DOM, no clock, fixed 120 Hz step.
   The game, the daily challenge and the test bots all run exactly this code. */
(function (root) {
  'use strict';
  const SG = root.SG = root.SG || {};
  const VERSION = 5, GOAL = 1000000, HZ = 120, DT = 1 / HZ;
  // The logical market is 390 wide. y grows downwards.
  const W = 390, H = 692, ROWS = [205, 325, 445], SLING = { x: 195, y: 578 }, GROUND = 646, WALL = 16;
  const HEAD_R = 34, MAX_PULL = 110, MIN_PULL = 18;
  const TUNE = { g: 1150, launch: 1170, bounce: 600, side: 250, bend: 0.34, magnet: 90, good: 0.105, gp: 0.36, spread: 0.3, rubber: 0.2, fmin: 0.75, fmax: 2.3, peak: 0.12, grace: 0.06, reload: 0.55 };
  const LADDER = [1, 1.5, 2.2, 3.2, 5, 8], TOP = LADDER.length - 1;

  // bounce: share of the normal throw; rule: what this person does with the thing. No rule = throws it straight back up.
  const PEOPLE = {
    farmer: {}, s24: {}, s31: {}, s33: {}, s34: {}, s43: {},
    khrystia: { bounce: 1.27, rule: 'panic', from: 1 }, goat: { rule: 'chew', from: 2 }, edik: { rule: 'pocket', from: 3 }, mayor: { bounce: 0.8, rule: 'stamp', from: 3 }, olesia: { rule: 'film', from: 5 },
    rich: { rule: 'rich', guest: 1 }, seer: { rule: 'seer', guest: 1 }, postman: { rule: 'parcel', guest: 1 }, colonel: { rule: 'count', guest: 1 }, tourist: { rule: 'zero', guest: 1 },
    s42: { rule: 'inspect' } // only on the day of the inspection
  };
  const PLAIN = ['farmer', 's24', 's31', 's33', 's34', 's43'], SPECIAL = ['khrystia', 'goat', 'edik', 'mayor', 'olesia'], GUESTS = ['rich', 'seer', 'postman', 'colonel', 'tourist'];
  const CHEW = 0.9, POCKET = 0.4, COUNT = 0.42, ZERO = 0.5;

  // light: falls slowly. heavy: one rung up, falls fast, flattens the first buyer. fragile: breaks on the fourth head. alive: runs back once.
  const CLASS = { cabbage: '', broom: 'light', cucumbers: '', eggs: 'fragile', kettle: '', goose: 'alive', socks: 'light', accordion: '', bicycle: '', tv: 'fragile', boar: 'alive', sofa: 'heavy', motorcycle: '', cow: 'alive', tractor: 'heavy', piano: 'heavy', house: 'heavy', bus: '', yacht: '', field: 'light', helicopter: 'light', castle: 'fragile', rocket: 'light', island: '', ship: 'heavy', stadium: '', train: '', satellite: 'fragile', moon: 'light', volcano: 'heavy', dinosaur: 'alive', planet: '' };
  const TIERS = [[0, 'cabbage broom cucumbers eggs'], [5, 'kettle goose socks accordion'], [45, 'bicycle tv boar sofa'], [450, 'motorcycle cow tractor piano'], [5000, 'house bus yacht field'], [42000, 'helicopter castle rocket island'], [900000, 'ship stadium train satellite'], [2e7, 'moon volcano dinosaur planet']].map(x => ({ from: x[0], items: x[1].split(' ') }));
  const EVENTS = ['festival', 'big', 'rich', 'goats', 'crazy', 'birthday', 'inspect', 'contest'], EVENT_CHANCE = 0.45, FIRST_EVENT = 3;
  const UPGRADES = ['hat', 'medal', 'accordion', 'glasses', 'blogger'];
  const DAILY = { days: 5, money: 1000 }, ENDLESS = { money: 1000000, lives: 3 };
  // Where things (and Grandpa) end up when nobody catches them.
  const SPOTS = ['barrel', 'borscht', 'laundry', 'wedding', 'hay', 'stork', 'scarecrow', 'well', 'flour', 'drum', 'pond', 'hive', 'roof', 'melons', 'shed', 'car'];

  const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), pick = (r, l) => l[Math.floor(r() * l.length)];
  function hash(text) { let h = 2166136261; for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619); } h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); return (h ^ h >>> 15) >>> 0; }
  function seeded(text) { let a = hash(text); return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function shuffled(list, r) { const a = list.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

  /* ---------- the run: money, days, what is for sale ---------- */
  function newState(mode, opt) {
    opt = opt || {};
    const s = { v: VERSION, mode: mode || 'main', seed: opt.seed || String(Math.floor(Math.random() * 1e9)), money: 1, day: 0, phase: 'play', ups: [], offer: null, lives: 0, seen: [], recent: [], pity: 0, streak: 0, heat: 0, plan: null, shot: 0, run: { deals: 0, lost: 0, goat: 0, home: 0, back: 0, best: 0, bestId: null, top: 0, throws: 0, photos: [] } };
    if (s.mode === 'daily') s.money = DAILY.money;
    if (s.mode === 'endless') { s.money = ENDLESS.money; s.lives = ENDLESS.lives; s.ups = ['hat', 'glasses']; }
    return startDay(s, opt.guests);
  }
  // Behind the pace: goods are worth more. Ahead: a little less. So one bad day never ruins a run.
  function rubber(s) {
    if (s.mode !== 'main') return 1; const pace = Math.log(GOAL) * (s.day - 1) / 8;
    return clamp(1 + TUNE.rubber * (pace - Math.log(Math.max(1, s.money))), TUNE.fmin, TUNE.fmax);
  }
  function tierOf(v) { let k = 0; TIERS.forEach((t, i) => { if (v >= t.from) k = i; }); return k; }
  const HEADS = [4, 5, 6, 6, 6, 6, 5, 5, 5], SPEED = [18, 28, 42, 45, 56, 60, 70, 74, 84];
  function startDay(s, guests) {
    s.day++; const d = s.day, r = seeded(s.seed + '/' + d), main = s.mode === 'main', hard = s.mode === 'endless' ? d + 5 : s.mode === 'daily' ? d + 3 : d, k = Math.min(hard, HEADS.length) - 1;
    const ev = []; if (hard >= FIRST_EVENT && !(s.mode === 'endless' && d === 1)) { const pool = EVENTS.filter(x => !s.recent.includes(x)), roll = r(), two = r(); if (roll < (main ? EVENT_CHANCE : 0.6)) { ev.push(pick(r, pool)); if (hard >= 9 && two < 0.5) { const q = pick(r, pool.filter(x => x !== ev[0] && !(x === 'rich' && ev[0] === 'big') && !(x === 'big' && ev[0] === 'rich'))); if (q) ev.push(q); } } }
    s.recent = s.recent.concat(ev).slice(-4); const has = x => ev.includes(x);
    let n = HEADS[k]; if (has('big')) n = 7; if (has('rich')) n = 3; if (has('goats')) n = Math.max(n, 6);
    // Who came: about 60% people with a trick, the rest are neighbours. Nobody comes twice, except goats.
    const tricks = shuffled(SPECIAL.filter(x => PEOPLE[x].from <= hard), r), plain = shuffled(PLAIN.slice(1), r), list = []; if (d === 1 && main) list.push('farmer', 's31', 'khrystia', 's24');
    else { let t = Math.min(tricks.length, has('rich') ? 1 : Math.round(n * 0.6)); if (has('goats')) for (let i = 0; i < Math.ceil(n / 2); i++) list.push('goat'); tricks.forEach(x => { if (t > 0 && !(x === 'goat' && has('goats'))) { list.push(x); t--; } }); plain.unshift('farmer'); }
    const gl = guests && guests.length ? guests : s.mode === 'daily' ? GUESTS : null, groll = r(), gw = r(); if (gl && hard >= 4 && (groll < 0.6 || has('rich'))) { const g = has('rich') && gl.includes('rich') ? 'rich' : gl[Math.floor(gw * gl.length)]; list.splice(Math.min(1, list.length), 0, g); }
    while (list.length < n) list.push(plain.shift() || 'farmer'); list.length = n; if (has('inspect')) list[n - 1] = 's42';
    const order = d === 1 && main ? list : shuffled(list, r), sp = SPEED[k] + (s.mode === 'endless' ? Math.min(56, 5 * (d - 1)) : 0), dir = r() < 0.5 ? 1 : -1;
    const heads = order.map((who, i) => ({ who, row: (i + (n < 6 ? 1 : 0)) % 3 })), rows = [0, 1, 2].map(i => ({ v: sp * (hard >= 7 ? (i % 2 ? 1.15 : 0.95) : 0.9 + 0.2 * r()) * (i % 2 && hard >= 3 ? -dir : dir), at: r() }));
    if (d === 1 && main) heads.forEach((h, i) => { h.row = [2, 1, 1, 0][i]; });
    const f = rubber(s), M = s.money, count = has('big') ? 10 : d === 1 && main ? 3 : d === 2 && main ? 5 : 7;
    const goods = []; for (let i = 0; i < count; i++) {
      const v = Math.max(main ? 5 : 1, Math.round(TUNE.good * M * f * (has('big') ? 0.8 : 1) * (1 - TUNE.spread + 2 * TUNE.spread * r()))), tk = tierOf(v), low = r() < 0.3 && tk > 0 ? tk - 1 : tk, free = TIERS[low].items.filter(x => !goods.slice(-3).some(g => g.id === x));
      goods.push({ id: i === 0 && d === 1 && main ? 'cabbage' : d === 1 && main ? ['broom', 'cucumbers'][i - 1] : pick(r, free), base: v });
    }
    if (!(d === 1 && main)) { const hot = goods[Math.floor(r() * goods.length)]; hot.hot = 1; hot.base *= 2; }
    const gp = Math.max(main ? 15 : 6, Math.round(TUNE.gp * M * f)); const ladder = has('crazy') ? shuffled(LADDER, r) : LADDER.slice();
    s.plan = { ev, heads, rows, goods, gp, ladder, start: M, shots: 0, lost: 0, sales: [], gpBest: 0, gpTo: null, gpTries: has('birthday') ? 2 : 1, spot: null, spots: shuffled(SPOTS.filter(x => !s.run.photos.slice(-8).includes(x)), r), medal: 0, copy: 0, zero: 0, contest: 0, thrown: 0, luck: r() };
    s.shot = 0; s.heat = 0; s.phase = 'play'; s.pity = 0; return s;
  }
  // What is in the sling now: goods first, Grandpa last.
  function current(s) {
    const p = s.plan, g = p.goods[s.shot];
    if (g) return { kind: 'good', id: g.id, base: g.base, cls: g.copy ? CLASS[g.id] === 'alive' ? '' : CLASS[g.id] : CLASS[g.id], hot: !!g.hot, copy: !!g.copy };
    return p.gpTries > 0 ? { kind: 'gp', id: 'grandpa', base: p.gp, cls: '' } : null;
  }
  // The first two evenings: nobody has returned Grandpa often yet, so he starts higher and the crowd reaches for him.
  const debut = (s, it) => (it.kind === 'gp' && s.mode === 'main' && s.day < 3 ? 4 - s.day : 0);
  const bonusRungs = (s, it) => (it.cls === 'heavy' ? 1 : 0) + (s.plan.ev.includes('rich') ? 1 : 0) + (s.heat > 0 ? 1 : 0) + (it.kind === 'gp' && s.pity ? 1 : 0) + debut(s, it);

  /* ---------- the physics ---------- */
  function world(s) {
    const p = s.plan, w = { t: p.luck * 20, heads: [], balls: [], ev: p.ev.slice(), ladder: p.ladder.slice(), rows: p.rows.map(x => ({ v: x.v, at: x.at })), ups: s.ups.slice(), medal: p.medal, zero: p.zero, slow: 0, heat: 0, day: s.mode === 'main' ? s.day : 9, out: [], swipe: 0, glide: 0, steer: 0, hold: false, next: 0 };
    p.heads.forEach(h => addHead(w, h.who, h.row)); if (s.heat > 0) heatUp(w, s); place(w, true); return w;
  }
  function addHead(w, who, row, extra) { w.heads.push({ i: w.next++, who, row, x: W / 2, y: ROWS[row], vx: 0, up: extra ? 0 : 1, down: 0, extra: extra ? 1 : 0, hit: 0 }); }
  function heatUp(w, s) { const have = w.heads.map(h => h.who), free = PLAIN.filter(x => !have.includes(x)); w.heat = 1; for (let i = 0; i < 2; i++) { const c = [0, 1, 2].map(r => w.heads.filter(h => h.row === r).length), row = c.indexOf(Math.min(...c)); addHead(w, free[i] || 'farmer', row, true); } }
  function coolDown(w) { w.heat = 0; w.heads = w.heads.filter(h => !h.extra); }
  // A row slides as a whole between the walls and turns back at the edge, like a shooting gallery.
  function place(w, snap) {
    for (let r = 0; r < 3; r++) {
      const list = w.heads.filter(h => h.row === r), n = list.length; if (!n) continue;
      const gap = n > 2 ? 118 : 168, span = gap * (n - 1), lo = 48, room = W - 96 - span, R = w.rows[r]; let q = ((R.at * 2 * room + R.v * w.t) % (2 * room) + 2 * room) % (2 * room), x0 = lo + (q < room ? q : 2 * room - q);
      const step = 420 * DT; list.forEach((h, i) => { const to = x0 + gap * i, was = h.x; h.x = snap ? to : was + clamp(to - was, -step, step); h.vx = (h.x - was) / DT; });
    }
  }
  const hidden = (w, h) => h.down > 0 || (PEOPLE[h.who].rule === 'panic' && w.day > 1 && (w.t + h.i * 2.1) % 8.5 > 6.5);
  const solid = h => h.up > 0.6;
  function launch(w, item, vx, vy, bonus) {
    const heavy = item.cls === 'heavy', b = { kind: item.kind, id: item.id, base: item.base, cls: item.cls, x: SLING.x, y: SLING.y, vx, vy, r: item.kind === 'gp' ? 23 : 17, g: TUNE.g * (item.cls === 'light' ? 0.8 : heavy ? 1.2 : 1), rung: -1, bonus: bonus || 0, last: -1, owner: -1, hits: 0, state: 'fly', by: -1, wait: 0, stamp: 0, seer: 0, x15: 0, zero: 0, path: [], run: 0, t: 0, butt: 0 };
    w.balls = [b]; w.swipe = w.ups.includes('accordion') ? 1 : 0; w.glide = w.ups.includes('hat') ? 0.6 : 0; w.steer = 0; w.hold = false; return b;
  }
  // Drag vector (finger moved by dx, dy) to speed. Null when the pull is too short.
  function aim(dx, dy) { const d = Math.hypot(dx, dy); if (d < MIN_PULL) return null; const k = Math.min(d, MAX_PULL) / d; return { vx: -dx * k / MAX_PULL * TUNE.launch, vy: -dy * k / MAX_PULL * TUNE.launch, power: Math.min(1, d / MAX_PULL) }; }
  const rungOf = b => clamp(b.rung + b.bonus, 0, TOP);
  const multOf = (w, b) => (b.zero > 0 ? 10 : w.ladder[rungOf(b)] * (b.x15 ? 1.5 : 1));
  const priceOf = (w, b) => Math.max(1, Math.round(b.base * multOf(w, b)));
  // Green: somebody has just thrown it up and still wants it. Grey: nobody's.
  const sellable = b => (b.state === 'fly' ? b.owner >= 0 && b.vy < b.g * TUNE.grace : b.state === 'chew' || b.state === 'count');
  const nearPeak = b => b.state === 'fly' && b.vy < b.g * TUNE.grace && b.vy > -b.g * TUNE.peak;
  const say = (w, type, b, more) => { w.out.push(Object.assign({ type, b, x: b ? b.x : 0, y: b ? b.y : 0 }, more)); };

  function throwUp(w, b, h, side, power) {
    const p = PEOPLE[h.who], v = TUNE.bounce * (p.bounce || 1) * (w.ev.includes('festival') ? Math.sqrt(1.2) : 1) * (power || 1); b.vy = -v; b.state = 'fly'; b.by = -1;
    let near = null, best = 1e9; w.heads.forEach(q => { if (q === h || !solid(q) || hidden(w, q)) return; const d = Math.abs(q.x - h.x) + 0.35 * Math.abs(q.y - h.y); if (d < best) { best = d; near = q; } });
    let vx = side; if (near) { const fall = (v + Math.sqrt(Math.max(0, v * v + 2 * b.g * (near.y - h.y)))) / b.g, need = clamp((near.x + near.vx * fall * 0.5 - b.x) / Math.max(0.4, fall), -300, 300); vx += (need - vx) * (b.kind === 'gp' && w.day < 3 ? 0.95 : w.day === 1 ? 0.6 : TUNE.bend); } b.vx = vx;
  }
  function touch(w, b, h) {
    const p = PEOPLE[h.who], rule = p.rule, off = clamp((b.x - h.x) / (HEAD_R + b.r * 0.5), -1, 1), side = off * TUNE.side, fresh = b.last !== h.i; b.hits++; b.path.push(h.who); h.hit = 1; b.y = Math.min(b.y, h.y - HEAD_R * 0.6);
    if (rule === 'inspect') { b.rung = Math.max(-1, b.rung - 1); b.last = h.i; b.owner = -1; say(w, 'fine', b, { h }); throwUp(w, b, h, side); return; }
    if (rule === 'rich' && b.kind === 'good' && w.ladder[clamp(b.rung + 1 + b.bonus, 0, TOP)] < 2.2) { b.state = 'back'; say(w, 'refused', b, { h }); return; }
    if (fresh) b.rung++; b.last = h.i; b.owner = h.i; b.x15 = rule === 'rich' ? 1 : 0; b.seer = rule === 'seer' ? 1 : 0; b.zero = 0;
    say(w, 'touch', b, { h, fresh, rung: rungOf(b), off });
    if (b.cls === 'fragile' && b.hits >= 4) { b.state = 'lost'; b.why = 'broken'; say(w, 'broken', b, { h }); return; }
    if (b.cls === 'heavy' && b.hits === 1) h.down = 2;
    if (rule === 'chew') { if (b.kind === 'gp') { if (!b.butt) { b.butt = 1; say(w, 'butt', b, { h }); return throwUp(w, b, h, side * 0.6, 950 / TUNE.bounce); } return throwUp(w, b, h, side); } b.state = 'chew'; b.rung++; b.wait = CHEW; b.by = h.i; b.vx = b.vy = 0; say(w, 'chew', b, { h }); return; }
    if (rule === 'pocket') { b.state = 'pocket'; b.wait = POCKET; b.by = h.i; b.dir = off >= 0 ? -1 : 1; b.vx = b.vy = 0; say(w, 'pocket', b, { h }); return; }
    if (rule === 'count') { b.state = 'count'; b.wait = COUNT * 3; b.by = h.i; b.side = side; b.vx = b.vy = 0; say(w, 'count', b, { h, n: 3 }); return; }
    if (rule === 'stamp' && !b.stamp) { b.stamp = 1; say(w, 'stamp', b, { h }); }
    if (rule === 'film') { w.slow = 0.7; say(w, 'film', b, { h }); }
    if (rule === 'zero' && b.kind === 'good' && !w.zero) { w.zero = 1; b.zero = ZERO; say(w, 'zero', b, { h }); }
    throwUp(w, b, h, side);
    if (rule === 'parcel' && b.kind !== 'parcel' && !b.sent) { b.sent = 1; const c = Object.assign({}, b, { kind: 'parcel', id: 'parcel', cls: '', base: Math.max(1, Math.round(b.base * 0.5)), vx: -b.vx || 90, vy: b.vy * 0.93, r: 14, path: [], g: TUNE.g, stamp: 0 }); w.balls.push(c); say(w, 'parcel', c, { h }); }
  }
  function step(w) {
    w.t += DT; place(w); const active = w.balls;
    for (const h of w.heads) { if (h.down > 0) h.down -= DT; h.up = clamp(h.up + (hidden(w, h) ? -DT / 0.16 : DT / 0.2), 0, 1); if (h.hit > 0) h.hit = Math.max(0, h.hit - DT / 0.22); }
    for (let i = 0; i < active.length; i++) {
      const b = active[i]; b.t += DT; if (b.zero > 0) { b.zero -= DT; if (b.zero <= 0) say(w, 'zeroOff', b); }
      if (b.state === 'chew' || b.state === 'pocket' || b.state === 'count') {
        const h = w.heads.find(q => q.i === b.by); if (h) { b.x = h.x; b.y = h.y - (b.state === 'chew' ? 6 : b.state === 'pocket' ? -34 : 46); } const was = b.wait; b.wait -= DT;
        if (b.state === 'count') { const a = Math.ceil(was / COUNT), c = Math.ceil(b.wait / COUNT); if (c !== a && c > 0) say(w, 'count', b, { h, n: c }); }
        if (b.wait <= 0 || !h) { if (b.state === 'chew') { b.state = 'lost'; b.why = 'eaten'; say(w, 'eaten', b, { h }); } else { const side = b.state === 'pocket' ? b.dir * 215 : b.side; b.y = ROWS[h ? h.row : 1] - 40; throwUp(w, b, h || { who: 'farmer', x: b.x, y: b.y }, side); say(w, 'out', b, { h }); } }
        continue;
      }
      if (b.state !== 'fly') continue;
      let g = b.g; if (w.hold && w.glide > 0 && b.vy > 0) { w.glide -= DT; g *= 0.12; b.vy = Math.min(b.vy, 130); b.gliding = 1; } else b.gliding = 0;
      if (b.kind === 'gp' && w.steer) b.vx += clamp(w.steer * 190 - b.vx, -900 * DT, 900 * DT);
      if (b.vy > 0 && b.y < ROWS[2]) { let near = null, d0 = 74; for (const h of w.heads) if (h.y > b.y && h.y - b.y < 150 && solid(h) && Math.abs(h.x - b.x) < d0) { d0 = Math.abs(h.x - b.x); near = h; } if (near) b.vx += clamp((near.x - b.x) * 6, -1, 1) * TUNE.magnet * (w.day === 1 ? 3.4 : w.day === 2 ? 2 : 1) * DT; }
      const vy0 = b.vy; b.vy += g * DT; b.x += b.vx * DT; b.y += (vy0 + b.vy) * 0.5 * DT; if (vy0 <= 0 && b.vy > 0) say(w, 'peak', b);
      if (b.x < WALL + b.r && b.vx < 0) { b.x = WALL + b.r; b.vx *= -0.8; say(w, 'wall', b); } else if (b.x > W - WALL - b.r && b.vx > 0) { b.x = W - WALL - b.r; b.vx *= -0.8; say(w, 'wall', b); }
      if (b.vy > 0) {
        for (const h of w.heads) { if (!solid(h)) continue; const dx = b.x - h.x, dy = b.y - h.y, R = HEAD_R + b.r; if (dy < -6 && dx * dx + dy * dy < R * R) { touch(w, b, h); break; } }
        if (b.state === 'fly' && b.vy > 0 && b.y > GROUND - b.r) {
          b.owner = -1;
          if (w.medal && b.kind !== 'parcel') { w.medal = 0; b.y = GROUND - b.r; b.vy = -1080; b.vx = (W / 2 - b.x) * 0.5; say(w, 'medal', b); }
          else if (b.cls === 'alive' && !b.run) { b.run = 1; b.state = 'back'; say(w, 'runs', b); }
          else { b.state = 'lost'; b.why = 'ground'; b.y = GROUND - b.r; say(w, 'ground', b); }
        }
      }
    }
  }
  // One tap sells everything that is green. Returns the list of sales.
  function tap(w) {
    const sold = []; w.balls.forEach(b => { if (!sellable(b)) return; const h = w.heads.find(q => q.i === b.owner); let price = priceOf(w, b), extra = ''; if (b.state === 'count' && b.wait <= COUNT) { price *= 2; extra = 'one'; } else if (nearPeak(b)) { price = Math.max(price + (b.base > 9 ? 1 : 0), Math.round(price * 1.1)); extra = 'peak'; } if (b.zero > 0) extra = 'zero'; const how = b.state; b.state = 'sold'; const o = { b, who: h ? h.who : 'farmer', h, price, rung: rungOf(b), mult: multOf(w, b), extra, how, kind: b.kind, id: b.id }; sold.push(o); say(w, 'sold', b, o); }); return sold;
  }
  // Falling only: one kick to the side per throw (accordion).
  function swipe(w, dir) { const b = w.balls[0]; if (!w.swipe || !b || b.state !== 'fly' || b.vy < 0) return false; w.swipe = 0; b.vx = dir * 250; b.vy = -260; b.owner = -1; say(w, 'swipe', b, { dir }); return true; }
  const flying = w => w.balls.some(b => b.state === 'fly' || b.state === 'chew' || b.state === 'pocket' || b.state === 'count');
  // Can the player still sell it now or later?
  function copyWorld(w) { const c = Object.assign({}, w); c.heads = w.heads.map(h => Object.assign({}, h)); c.balls = w.balls.map(b => Object.assign({}, b, { path: b.path.slice() })); c.out = []; return c; }
  // Points of the flight as it would go now, until `hits` heads are touched.
  function predict(w, item, v, hits, limit) {
    const c = copyWorld(w); if (item) launch(c, item, v.vx, v.vy, 0); else c.balls = c.balls.slice(0, 1); c.hold = false; c.medal = 0; const b = c.balls[0], pts = [], want = b.hits + hits; let who = null;
    for (let i = 0; i < (limit || 420); i++) { step(c); if (i % 5 === 4) pts.push([b.x, b.y, b.vy]); if (b.hits >= want || b.state !== 'fly') { who = b.hits > want - hits ? b.last : null; if (!pts.length || b.hits >= want) pts.push([b.x, b.y, b.vy]); break; } } return { pts, who, state: b.state };
  }

  /* ---------- money after a throw ---------- */
  // sold: list from tap(); lost: 'ground' | 'eaten' | 'broken' | 'back' | null. Returns what happened, for the screen.
  function settle(s, w, sold) {
    const p = s.plan, it = current(s), res = { gain: 0, item: it, sold, notes: [], over: false }; if (!it) return res;
    p.medal = w.medal; p.zero = w.zero; p.shots++; s.run.throws++;
    const main = w.balls[0], mine = sold.find(x => x.b === main); sold.forEach(x => { if (it.kind === 'gp' && x.kind === 'gp') return; res.gain += x.price; });
    // The mayor's stamp: half of the price even if it fell later
    w.balls.forEach(b => { if (b.state === 'lost' && b.stamp && b.kind === 'good') { const q = Math.max(1, Math.round(b.base * w.ladder[rungOf(b)] / 2)); res.gain += q; res.stamp = q; } });
    const back = main.state === 'back'; res.back = back; res.lost = !mine && !back && main.state === 'lost' ? main.why : null;
    if (it.kind === 'good') {
      if (mine) { s.run.deals++; p.sales.push(mine.mult); if (mine.price > s.run.best) { s.run.best = mine.price; s.run.bestId = it.id; } s.run.top = Math.max(s.run.top, mine.rung + 1); if (mine.who === 'goat') s.run.goat++; s.streak++; if (mine.mult >= 2.2 || mine.rung >= 2) p.row = (p.row || 0) + 1; else p.row = 0;
        if (p.ev.includes('contest') && !p.contest && mine.mult >= 5) { p.contest = Math.max(1, Math.round(p.start * 0.2)); res.gain += p.contest; res.contest = p.contest; }
        if (s.ups.includes('blogger') && !p.copy && mine.mult >= 2.2) { p.copy = 1; p.goods.splice(s.shot + 1, 0, { id: it.id, base: Math.max(1, Math.round(it.base / 2)), copy: 1 }); res.copy = 1; }
      } else if (!back) { p.lost++; p.row = 0; s.streak = 0; s.run.lost++; }
      if (s.heat > 0 && !back) s.heat--; if (!s.heat && p.row >= 3) { s.heat = 2; p.row = 0; res.heat = 1; }
      if (back && main.run) p.goods[s.shot] = Object.assign({}, p.goods[s.shot], { ran: 1 }); if (!back) s.shot++;
      if (!p.goods[s.shot]) { s.heat = 0; s.pity = p.lost * 2 > p.goods.length ? 1 : 0; res.pity = s.pity; }
    } else {
      p.gpTries--; if (mine) { s.run.top = Math.max(s.run.top, mine.rung + 1); if (mine.price > p.gpBest) { res.gain += mine.price - p.gpBest; p.gpBest = mine.price; p.gpTo = mine.who; p.gpMult = mine.mult; } if (mine.price > s.run.best) { s.run.best = mine.price; s.run.bestId = 'grandpa'; } } else if (!p.gpBest) { p.spot = res.spot = spotFor(s, main.x); }
      sold.forEach(x => { if (x.kind !== 'gp') return; res.gp = x; });
    }
    if (it.kind === 'good' && res.lost === 'ground') { res.spot = spotFor(s, main.x); p.photo = { spot: res.spot, id: it.id }; }
    if (res.lost && s.mode === 'endless' && (it.kind === 'good' || p.gpTries <= 0 && !p.gpBest)) { s.lives--; res.life = 1; }
    s.money = Math.min(9e15, s.money + res.gain); if (s.mode === 'main' && s.money >= GOAL) s.phase = 'final'; else if (s.mode === 'endless' && s.lives <= 0) s.phase = 'over'; else if (!current(s)) endDay(s, res); return res;
  }
  // A different scene every time, chosen by where it fell.
  function spotFor(s, x) { const p = s.plan, k = Math.min(2, Math.floor(x / W * 3)), i = Math.min(p.spots.length - 1, k), id = p.spots.splice(i, 1)[0] || SPOTS[p.shots % SPOTS.length]; s.run.photos.push(id); if (s.run.photos.length > 40) s.run.photos.shift(); return id; }
  function endDay(s, res) {
    const p = s.plan; p.earned = 0; if (!p.gpBest && s.mode !== 'endless') { p.fee = Math.max(1, Math.round(p.gp * 0.12)); s.money += p.fee; } // the newspaper pays for the photo
    p.earned = s.money - p.start; if (p.gpBest) { s.run.back++; if (p.gpTo === 'goat') s.run.goat++; } else s.run.home++;
    s.phase = s.mode === 'daily' && s.day >= DAILY.days ? 'result' : 'dayend'; if (s.mode === 'main' && s.money >= GOAL) s.phase = 'final';
    if (s.mode !== 'endless' && s.phase === 'dayend' && s.day % 2 === 0 && s.ups.length < 4) { const free = shuffled(UPGRADES.filter(x => !s.ups.includes(x)), seeded(s.seed + '/up/' + s.day)); s.offer = free.slice(0, 2); } else s.offer = null;
    return res;
  }
  function takeUpgrade(s, id) { if (!s.offer || !s.offer.includes(id)) return false; s.ups.push(id); s.offer = null; return true; }
  const thirdWay = s => s.run.goat === 0 && s.run.home > 0;
  // The page was closed or left while something flew: it counts as dropped, so a reload never undoes a miss.
  function forfeit(s) { if (!s.plan.thrown || s.phase !== 'play') return s; s.plan.thrown = 0; const it = current(s); if (!it) return s; const w = world(s), b = launch(w, it, 0, -400, 0); b.state = 'lost'; b.why = 'ground'; settle(s, w, []); return s; }
  function restore(raw) {
    try {
      const s = raw && JSON.parse(JSON.stringify(raw)); if (!s || s.v !== VERSION || !['main', 'daily', 'endless'].includes(s.mode) || !Number.isFinite(s.money) || s.money < 0 || !Number.isInteger(s.day) || s.day < 1 || !Array.isArray(s.ups) || !s.run || !Array.isArray(s.run.photos) || typeof s.phase !== 'string') return null;
      const p = s.plan; if (!p || !Array.isArray(p.goods) || !Array.isArray(p.heads) || !p.heads.length || !Array.isArray(p.rows) || p.rows.length !== 3 || !Array.isArray(p.ladder) || p.ladder.length !== 6 || !Array.isArray(p.ev) || !Array.isArray(p.spots) || !p.heads.every(h => PEOPLE[h.who] && ROWS[h.row]) || !p.goods.every(g => g.id in CLASS && Number.isFinite(g.base)) || !Number.isInteger(s.shot)) return null;
      s.ups = s.ups.filter(x => UPGRADES.includes(x)); return s;
    } catch (e) { return null; }
  }
  SG.market = { VERSION, GOAL, HZ, DT, W, H, ROWS, SLING, GROUND, WALL, HEAD_R, MAX_PULL, MIN_PULL, TUNE, LADDER, TOP, PEOPLE, PLAIN, SPECIAL, GUESTS, CHEW, COUNT, CLASS, TIERS, EVENTS, UPGRADES, DAILY, ENDLESS, SPOTS, clamp, seeded, newState, startDay, current, bonusRungs, world, heatUp, coolDown, place, launch, aim, step, tap, swipe, sellable, nearPeak, priceOf, multOf, rungOf, flying, hidden, predict, copyWorld, settle, forfeit, takeUpgrade, thirdWay, tierOf, restore };
  if (typeof module !== 'undefined' && module.exports) module.exports = SG.market;
})(typeof window !== 'undefined' ? window : globalThis);
