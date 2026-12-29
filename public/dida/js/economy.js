/* Продай діда / Sell Grandpa. Economy: pure rules, no DOM. The game and the simulation use the same functions. */
(function (root) {
  'use strict';
  const SG = root.SG = root.SG || {};
  const GOAL = 1000000, START_MONEY = 1, UPGRADE_BONUS = 0.2;

  // speed: price change per second (share of the fair price); start: opening price; safe/max: patience in seconds
  // cue: 'shake' = shakes 0.45 s before leaving, 'none' = never shakes, 'drama' = also shakes for no reason
  const BUYERS = {
    edik:     { speed: 0.19, start: 0.60, safe: 2.0, max: 4.4, cue: 'none' },
    khrystia: { speed: 0.32, start: 0.81, safe: 0.9, max: 2.4, cue: 'shake' },
    olesia:   { speed: 0.24, start: 0.71, safe: 1.4, max: 3.6, cue: 'drama' },
    mayor:    { speed: 0.15, start: 0.85, safe: 2.3, max: 5.0, cue: 'shake' },
    farmer:   { speed: 0.23, start: 0.72, safe: 1.5, max: 3.4, cue: 'shake' },
    goat:     { speed: 0.29, start: 0.75, safe: 1.4, max: 3.2, cue: 'shake', eats: true },
    // Secret guests come only after the player has met their condition. Each has one rule of its own.
    rich:     { speed: 0.25, start: 0.95, safe: 0.8, max: 2.0, cue: 'shake', secret: true },              // buys only the dearest thing
    seer:     { speed: 0.21, start: 0.74, safe: 1.6, max: 3.8, cue: 'shake', secret: true },              // tells the future after a deal
    postman:  { speed: 0.17, start: 0.80, safe: 1.9, max: 4.2, cue: 'shake', secret: true },              // always adds a parcel
    colonel:  { speed: 0.40, start: 0.60, safe: 1.0, max: 2.3, cue: 'count', secret: true },              // counts to three aloud and leaves exactly then
    tourist:  { speed: 0.19, start: 0.82, safe: 1.5, max: 3.9, cue: 'shake', secret: true, jump: 1.7 }    // sometimes adds a zero by mistake
  };
  const REGULARS = Object.keys(BUYERS).filter(x => !BUYERS[x].secret), SECRETS = Object.keys(BUYERS).filter(x => BUYERS[x].secret);
  // Special market days are announced before they begin.
  const SPECIALS = ['festival', 'big', 'rich', 'goats', 'crazy', 'birthday', 'inspect', 'contest'];
  const DAILY = { days: 5, money: 1000 }, ENDLESS = { money: 1000000, lives: 3 };
  const SELLER = { speed: 0.18, start: 0.97, safe: 1.5, max: 4.0, cue: 'shake', floor: 0.35 };
  const SHAKE_TIME = 0.45;

  const TIERS = [
    { from: 0,      items: ['cabbage', 'broom', 'cucumbers', 'eggs'] },
    { from: 25,     items: ['kettle', 'goose', 'socks', 'accordion'] },
    { from: 250,    items: ['bicycle', 'tv', 'boar', 'sofa'] },
    { from: 3000,   items: ['motorcycle', 'cow', 'tractor', 'piano'] },
    { from: 30000,  items: ['house', 'bus', 'yacht', 'field'] },
    { from: 200000, items: ['helicopter', 'castle', 'rocket', 'island'] },
    { from: 1200000, items: ['ship', 'stadium', 'train', 'satellite'] },  // endless market only
    { from: 40000000, items: ['moon', 'volcano', 'dinosaur', 'planet'] }
  ];
  const UPGRADES = [
    // wise: the purse, in prices of the upgrade, from which buying brings the million closer (measured by tests/upgrades.js)
    { id: 'hat', cost: 15, wise: 3 }, { id: 'medal', cost: 180, wise: 4 }, { id: 'accordion', cost: 2000, wise: 6 },
    { id: 'glasses', cost: 5000, wise: 6 }, { id: 'blogger', cost: 12000, wise: 6 }
  ];
  /* A twist changes one deal and is always named on screen. Fields: start (added to the opening price), speed and pat (times),
     plus (extra seconds of patience), fair (times), bonus (share of the fair price paid on top), gift (goods worth this share), noeat. */
  const TWISTS = {
    suitcase: { on: 'sell', who: 'edik', start: 0.2, pat: 0.75 }, cousin: { on: 'sell', who: 'edik', pat: 1.35 },
    pension: { on: 'sell', who: 'khrystia', start: 0.25 }, borscht: { on: 'sell', who: 'khrystia', speed: 1.5, pat: 0.75 },
    selfie: { on: 'sell', who: 'olesia', plus: 1 }, live: { on: 'sell', who: 'olesia', speed: 1.35 },
    council: { on: 'sell', who: 'mayor', speed: 0.85, pat: 1.35 }, grant: { on: 'sell', who: 'mayor', fair: 1.25 },
    barter: { on: 'sell', who: 'farmer', gift: 0.2 }, rain: { on: 'sell', who: 'farmer', start: 0.14, pat: 0.8 },
    hungry: { on: 'goods', who: 'goat', speed: 1.45, pat: 0.8 }, full: { on: 'goods', who: 'goat', noeat: true, start: -0.05 },
    friend: { on: 'sell', speed: 1.3 }, debt: { on: 'sell', bonus: 0.12 }, gossip: { on: 'sell', start: -0.08, pat: 1.3 }, goatwalk: { on: 'sell', notwho: 'goat', plus: 0.8 },
    bus: { on: 'buy', start: -0.12, pat: 0.7 }, two: { on: 'buy', gift: 0.3 }, glasses: { on: 'buy', speed: 1.45 }, stubborn: { on: 'buy', speed: 0.7, pat: 1.5 },
    collector: { on: 'goods', fair: 1.8, pat: 0.85, endless: true, notwho: 'goat' }, noble: { on: 'sell', bonus: 0.25, speed: 0.8, endless: true }
  };
  // Choices between deals. best: the option a careful player usually takes (used by the simulation).
  const CHOICES = {
    ransom: { need: 'goods', best: 0 }, pair: { need: 'room', best: 0 }, contest: { best: 0 }, loan: { best: 0 }, teller: { best: 0 }, storm: { need: 'goods', best: 0 },
    song: { best: 1 }, scales: { best: 0 }, advert: { best: 0 }, repair: { need: 'goods', best: 0 }, treat: { best: 0 },
    goatgift: { need: 'room', best: 0 }, domino: { best: 1 }
  };
  const VERSION = 3, CONTEST = 1.15, TWIST_CHANCE = 0.38, CHOICE_CHANCE = 0.7, SPECIAL_CHANCE = 0.42, GUEST_CHANCE = 0.5, FIRST_EVENT_DAY = 3, CAP = 9e15;
  const TUNE = { buyMin: 0.45, buyMax: 0.8, maxValue: 450000, grandpaShare: 0.41, grandpaMin: 6, fame: 0.65 }, INV_MAX = 6;

  const between = (r, a, b) => a + r() * (b - a);
  const pick = (r, list) => list[Math.floor(r() * list.length)];
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

  function tierOf(value) { let k = 0; TIERS.forEach((t, i) => { if (value >= t.from) k = i; }); return k; }
  function makeItem(money, r, max) {
    const value = Math.round(clamp(money * between(r, TUNE.buyMin, TUNE.buyMax), 2, max || TUNE.maxValue));
    return { id: pick(r, TIERS[tierOf(value)].items), value };
  }
  // Daily challenge: every random choice comes from the date, so all players meet the same people, goods and events.
  function hash(text) { let h = 2166136261; for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619); } h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); return (h ^ h >>> 15) >>> 0; }
  function seeded(text) { let a = hash(text); return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  const luck = (s, r, key) => (s.mode === 'daily' ? seeded(s.seed + '/' + s.day + '/' + key) : r);
  const early = s => s.mode === 'main' && s.day < FIRST_EVENT_DAY;

  function newState(mode, opt) {
    const s = { v: VERSION, mode: mode || 'main', money: START_MONEY, day: 1, inv: [], level: 0, phase: 'play', hot: null, steps: [{ k: 'grandpa', i: 0 }], cur: null, dayStart: START_MONEY, sold: null, seen: [], buff: {}, quest: 0, due: 0, streak: 0, tries: 0, deals: 0, fails: 0, evs: [], plan: null, special: null, specials: [], omen: null, lives: 0, run: { goat: 0, home: 0, back: 0, deals: 0, fails: 0, best: 0, bestId: null } };
    if (s.mode === 'daily') { s.seed = opt.seed; s.money = DAILY.money; return startDay(s, Math.random); }
    if (s.mode === 'endless') { s.money = ENDLESS.money; s.lives = ENDLESS.lives; s.level = UPGRADES.length; return startDay(s, opt.random, opt.guests); }
    return s;
  }
  function worth(s) { return s.money + s.inv.reduce((a, x) => a + x.value, 0); }
  // Grandpa gets more famous when the player falls behind a 12-day pace, so a slow start never drags on.
  function fame(s) {
    if (s.mode !== 'main') return 1;
    const pace = Math.log(GOAL) * s.day / 12, behind = pace - Math.log(Math.max(1, s.money));
    return clamp(1 + TUNE.fame * behind, 0.85, 1.9);
  }
  function grandpaValue(s) {
    const base = s.mode === 'main' && s.day === 1 ? 7 : Math.max(TUNE.grandpaMin, worth(s) * (s.mode === 'endless' ? 0.2 : TUNE.grandpaShare) * fame(s));
    return Math.max(1, Math.round(base * Math.pow(1 + UPGRADE_BONUS, s.level)));
  }
  function pickSpecial(s, r) { const free = SPECIALS.filter(x => !s.specials.slice(-3).includes(x)); return pick(r, free); }
  // guests: secret buyers this player has unlocked (never in the daily challenge, where the line must be the same for everybody)
  function startDay(s, r0, guests) {
    const r = luck(s, r0, 'day'), rg = luck(s, r0, 'goods'), max = s.mode === 'endless' ? TUNE.maxValue * Math.pow(1.75, s.day) : 0, item = () => makeItem(s.money, rg, max); // goods draw from their own stream: they depend on the purse, the line of buyers must not
    const chance = s.mode === 'main' ? SPECIAL_CHANCE : 0.55; let special = s.omen; const roll = r(), sp = pickSpecial(s, r);
    if (!special && !early(s) && !(s.mode !== 'main' && s.day === 1) && roll < chance) special = sp;
    s.special = special || null; s.told = !special; s.omen = null; s.specials.push(s.special); if (s.specials.length > 4) s.specials.shift();
    const goods = [item(), item()]; for (let i = 0; i < 8 && goods[1].id === goods[0].id; i++) goods[1] = item();
    if (s.special === 'big') { let x = item(); for (let i = 0; i < 8 && goods.some(g => g.id === x.id); i++) x = item(); goods.push(x); }
    s.hot = pick(r, s.mode === 'daily' ? goods : s.inv.concat(goods)).id; s.dayStart = s.money; s.sold = null; s.phase = 'play'; s.cur = null; s.tries = 0; s.deals = 0; s.fails = 0; s.buff.gp = 0; s.prize = 0;
    s.paid = s.due; s.money += s.due; s.due = 0;
    const sells = s.special === 'big' ? 4 : 3; s.steps = goods.map((x, i) => ({ k: 'buy', item: x, i })); s.steps.push({ k: 'sell', left: sells, i: 0 }, { k: 'grandpa', i: sells });
    // the line of buyers for today: sales first, Grandpa's buyer last
    s.plan = []; for (let i = 0; i <= sells; i++) { let w = pick(r, REGULARS.filter(x => x !== s.last)); if (s.special === 'goats' && i % 2 === 0) w = 'goat'; s.plan.push(w); s.last = w; }
    const roll2 = r(), slot = Math.floor(r() * (sells + 1)), who = r(); if (s.mode !== 'daily' && guests && guests.length && s.day > 3 && roll2 < GUEST_CHANCE) s.plan[s.inv.length + goods.length > slot ? slot : sells] = guests[Math.floor(who * guests.length)];
    if (!early(s) && r() < CHOICE_CHANCE) s.steps.splice(1 + Math.floor(r() * 3), 0, { k: 'event', i: 0 });
    if (s.mode === 'main' && s.money >= GOAL) s.phase = 'final';
    return s;
  }
  function shuffled(list, r) { const a = list.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  // Returns the current encounter or null when the day is over. Idempotent, and complete: everything random about the deal is decided here and saved.
  function current(s, r0) {
    if (s.cur) return s.cur;
    while (s.steps.length) {
      const st = s.steps[0], r = luck(s, r0, st.k + (st.i || 0));
      if (st.k === 'sell') {
        if (st.left <= 0 || !s.inv.length) { s.steps.shift(); continue; }
        // the goods in demand always meet a buyer
        if (!st.queue) st.queue = shuffled(s.inv, r).sort((a, b) => (b.id === s.hot) - (a.id === s.hot)).slice(0, Math.max(3, st.left)).map(x => ({ id: x.id, value: x.value }));
        const who = nextBuyer(s, r, st.i || 0); st.i = (st.i || 0) + 1;
        if (who === 'rich') st.queue.sort((a, b) => b.value - a.value);
        const item = st.queue.shift(); st.left = st.queue.length;
        if (!item) { s.steps.shift(); continue; }
        const index = s.inv.findIndex(x => x.id === item.id && x.value === item.value);
        if (index < 0) continue;
        s.cur = { k: 'sell', index, who, item: s.inv[index] };
      } else {
        s.steps.shift();
        if (st.k === 'event') { s.cur = makeChoice(s, r); if (!s.cur) continue; return s.cur; }
        if (st.k === 'buy') { if (s.inv.length >= INV_MAX) continue; s.cur = { k: 'buy', item: st.item, who: Math.floor(r() * 6) }; }
        else s.cur = { k: 'grandpa', who: s.mode === 'main' && s.day === 1 ? 'farmer' : nextBuyer(s, r, st.i) };
      }
      return dress(s, s.cur, r);
    }
    return null;
  }
  function nextBuyer(s, r, i) { if (s.buff.goat) return 'goat'; if (s.plan && s.plan[i]) return s.plan[i]; const w = pick(r, REGULARS.filter(x => x !== s.last)); s.last = w; return w; }
  // Patience, twist and the effects of earlier choices become part of the encounter, so leaving the game never rerolls them.
  function dress(s, c, r) {
    c.leave = r(); c.t = 0; if (early(s)) return c;
    const b = s.buff, sell = c.k !== 'buy', mod = {}, who = sell ? BUYERS[c.who] : {}, room = s.inv.length < INV_MAX - 1, twist = r(), parcel = r(), slip = r();
    if (b.goat && sell) { mod.fair = 1.2; mod.noeat = true; c.ev = 'thanks'; b.goat = 0; }
    else if (c.who === 'postman' && room) { c.gift = makeGift(Math.max(2, (c.item ? c.item.value : s.money * 0.6) * 0.14), seededFrom(parcel)); c.ev = 'parcel'; }
    else if (!who.secret && twist < TWIST_CHANCE) {
      const ok = Object.keys(TWISTS).filter(id => { const t = TWISTS[id]; return (s.mode === 'daily' || !s.evs.includes(id)) && (!t.endless || s.mode === 'endless') && (t.on === c.k || (t.on === 'sell' && sell) || (t.on === 'goods' && c.k === 'sell')) && (!t.who || t.who === c.who) && t.notwho !== c.who && !(t.gift && s.inv.length >= INV_MAX - 1); });
      // half the time prefer a twist that belongs to this very person
      const own = ok.filter(id => TWISTS[id].who), id = ok.length ? pick(r, own.length && r() < 0.6 ? own : ok) : null;
      if (id) { c.ev = id; Object.assign(mod, TWISTS[id]); s.evs.push(id); if (s.evs.length > 7) s.evs.shift(); if (mod.gift) c.gift = makeGift(c.item ? c.item.value * mod.gift : s.money * 0.12, r); }
    }
    if (who.jump && slip < 0.5) c.jump = 0.55 + slip * 0.5; // share of the patience after which the price jumps
    const add = (k, x) => { mod[k] = (mod[k] || 0) + x; }, times = (k, x) => { mod[k] = (mod[k] || 1) * x; };
    if (s.special === 'festival' && sell) add('start', 0.08);
    if (s.special === 'rich' && sell) { times('fair', 1.15); times('pat', 0.85); }
    if (s.special === 'goats' && c.who === 'goat') { add('start', 0.05); times('pat', 1.15); }
    if (s.special === 'crazy' && c.k !== 'grandpa') times('fair', sell ? 1.6 : 1.3);
    if (s.special === 'birthday' && c.k === 'grandpa') times('fair', 1.25);
    if (s.mode === 'endless' && sell) times('pat', Math.max(0.5, 1 - 0.035 * (s.day - 1)));
    if (b.ad && sell) { mod.start = (mod.start || 0) + 0.12; c.ad = 1; b.ad--; }
    if (b.rush && sell) { mod.pat = (mod.pat || 1) * 0.7; c.rush = 1; b.rush = 0; }
    if (b.reveal) { c.reveal = 1; b.reveal = 0; }
    if (c.k === 'grandpa' && b.gp) mod.fair = (mod.fair || 1) * b.gp;
    c.mod = { start: mod.start || 0, speed: mod.speed || 1, pat: mod.pat || 1, plus: mod.plus || 0, fair: mod.fair || 1, bonus: mod.bonus || 0, noeat: !!mod.noeat };
    return c;
  }
  const seededFrom = x => () => x;
  function makeGift(value, r) { value = Math.max(1, Math.round(value)); return { id: pick(r, TIERS[tierOf(value)].items), value }; }

  function makeChoice(s, r) {
    const ids = Object.keys(CHOICES).filter(id => { const c = CHOICES[id]; return (s.mode === 'daily' || !s.evs.includes(id)) && (c.need !== 'goods' || s.inv.length) && (c.need !== 'room' || s.inv.length <= INV_MAX - 2) && s.money >= 10; });
    if (!ids.length) return null;
    const id = shuffled(Object.keys(CHOICES), r).find(x => ids.includes(x)), part = x => Math.max(1, Math.round(s.money * x)), c = { k: 'event', id };
    s.evs.push(id); if (s.evs.length > 7) s.evs.shift();
    if (id === 'ransom' || id === 'repair') { c.index = Math.floor(r() * s.inv.length); c.item = { id: s.inv[c.index].id, value: s.inv[c.index].value }; c.sum = Math.max(1, Math.min(s.money - 1, Math.round(c.item.value * (id === 'ransom' ? 0.2 : 0.12)))); }
    else if (id === 'pair') { c.items = [0, 1].map(() => makeGift(s.money * between(r, 0.3, 0.6), r)); for (let i = 0; i < 8 && c.items[1].id === c.items[0].id; i++) c.items[1] = makeGift(s.money * between(r, 0.3, 0.6), r); c.sums = c.items.map(x => Math.max(1, Math.round(x.value * between(r, 0.55, 0.8)))); }
    else if (id === 'contest') { c.sum = part(0.04); c.prize = part(0.14); }
    else if (id === 'loan') { c.sum = part(0.12); c.prize = Math.max(c.sum + 1, Math.round(c.sum * 1.35)); }
    else if (id === 'storm') { c.sum = part(0.03); c.loss = Math.max(1, Math.round(s.inv.reduce((a, x) => a + x.value, 0) * 0.15)); }
    else if (id === 'goatgift') { c.item = makeGift(s.money * between(r, 0.15, 0.3), r); c.sum = Math.max(1, Math.min(s.money - 1, Math.round(c.item.value * 0.4))); }
    else if (id === 'domino') c.sum = part(0.05);
    else if (id === 'song') c.sum = Math.max(1, Math.round(grandpaValue(s) * 0.1));
    else c.sum = part({ teller: 0.03, scales: 0.04, advert: 0.05, treat: 0.03 }[id]);
    return c;
  }
  // What each button does. pay: money that leaves the purse; can: affordable right now.
  function options(s, c) {
    const pay = c.id === 'pair' ? [c.sums[0], c.sums[1], 0] : c.id === 'song' ? [0, 0] : [c.sum, 0];
    return pay.map(x => ({ pay: x, can: x <= s.money }));
  }
  function choose(s, c, i, r) {
    const o = s.cur === c && options(s, c)[i]; if (!o || !o.can) return { ok: false };
    const before = s.money, b = s.buff, out = { ok: true }; s.money -= o.pay; s.cur = null;
    const at = c.item ? s.inv.findIndex(x => x.id === c.item.id && x.value === c.item.value) : -1;
    if (c.id === 'ransom' && i === 1 && at >= 0) out.lost = s.inv.splice(at, 1)[0];
    if (c.id === 'repair' && i === 0 && at >= 0) s.inv[at].value = Math.round(c.item.value * 1.35);
    if (c.id === 'pair' && i < 2) { s.inv.push(c.items[i]); out.got = c.items[i]; }
    if (c.id === 'contest' && i === 0) s.quest = c.prize;
    if (c.id === 'loan' && i === 0) s.due = c.prize;
    if (c.id === 'teller' && i === 0) b.reveal = 1;
    if (c.id === 'storm' && i === 1) s.inv.forEach(x => { x.value = Math.max(1, Math.round(x.value * 0.85)); });
    if (c.id === 'song') { if (i === 0) { s.money += c.sum; b.gp = 0.9; } else b.gp = 1.15; }
    if (c.id === 'scales' && i === 1) b.rush = 1;
    if (c.id === 'advert' && i === 0) b.ad = 2;
    if (c.id === 'treat' && i === 0) b.goat = 1;
    if (c.id === 'goatgift' && i === 0) { s.inv.push({ id: c.item.id, value: c.item.value }); out.got = c.item; }
    if (c.id === 'domino') { if (i === 0) b.gp = 1.2; else { s.money += c.sum; b.gp = 0.95; } }
    rich(s);
    out.change = s.money - before; return out;
  }

  function makeDeal(s, enc, r) {
    const sell = enc.k !== 'buy', base = sell ? BUYERS[enc.who] : SELLER, m = enc.mod, rule = Object.assign({}, base);
    if (m) { rule.start += m.start; rule.speed *= m.speed; rule.safe = rule.safe * m.pat + m.plus; rule.max = rule.max * m.pat + m.plus; if (m.noeat) rule.eats = false; }
    const hot = enc.k === 'sell' && enc.item.id === s.hot;
    const fair = Math.max(1, Math.round((enc.k === 'grandpa' ? grandpaValue(s) : enc.item.value * (hot ? 2 : 1)) * (m ? m.fair : 1)));
    const leave = rule.cue === 'count' ? 1 : enc.leave === undefined ? r() : enc.leave; // the colonel is never early and never late
    return { enc, sell, rule, hot, fair, t: enc.t || 0, leaveAt: rule.safe + leave * (rule.max - rule.safe), closed: false };
  }
  const jumpAt = d => (d.enc.jump ? d.enc.jump * d.leaveAt : Infinity);
  function rich(s) { s.money = Math.min(CAP, s.money); if (s.mode === 'main' && s.money >= GOAL) s.phase = 'final'; }
  function priceAt(d, t) {
    const x = d.rule;
    let q = d.sell ? x.start + x.speed * t : Math.max(x.floor, x.start - x.speed * t);
    if (d.enc.jump && t >= jumpAt(d)) q *= x.jump;
    if (x.cue === 'drama') q += Math.sin(t * 5) * 0.06;
    return Math.max(1, Math.round(d.fair * q));
  }
  // Closes a deal once. Returns {ok, reason, price}. Money and goods change only here.
  function settle(s, d, price) {
    if (d.closed) return { ok: false, reason: 'closed' };
    if (!Number.isFinite(price) || price < 1) return { ok: false, reason: 'price' };
    price = Math.round(price);
    if (d.enc.k === 'buy') {
      if (price > s.money) return { ok: false, reason: 'money' };
      if (s.inv.length >= INV_MAX) return { ok: false, reason: 'full' };
      s.money -= price; s.inv.push({ id: d.enc.item.id, value: d.enc.item.value });
    } else {
      if (d.enc.k === 'sell') { if (!s.inv[d.enc.index]) return { ok: false, reason: 'gone' }; s.inv.splice(d.enc.index, 1); }
      else s.sold = d.enc.who;
      s.money += price;
    }
    d.closed = true; s.cur = null; s.tries++; s.deals++; s.streak++;
    const res = { ok: true, price, bonus: 0, prize: 0, gift: null };
    if (d.enc.mod && d.enc.mod.bonus) { res.bonus = Math.max(1, Math.round(d.fair * d.enc.mod.bonus)); s.money += res.bonus; }
    if (d.enc.gift && s.inv.length < INV_MAX) { res.gift = d.enc.gift; s.inv.push({ id: res.gift.id, value: res.gift.value }); }
    s.run.deals++; if (d.sell && price > s.run.best) { s.run.best = price; s.run.bestId = d.enc.k === 'grandpa' ? 'grandpa' : d.enc.item.id; }
    if (d.sell && d.enc.who === 'goat') s.run.goat++;
    if (d.enc.who === 'seer' && d.sell) { s.buff.reveal = 1; s.omen = pickSpecial(s, luck(s, Math.random, 'omen')); res.omen = s.omen; }
    if (s.special === 'inspect' && d.sell) { res.stamp = (d.t < d.rule.safe ? 1 : -1) * Math.max(1, Math.round(price * 0.06)); s.money += res.stamp; }
    if (d.sell && s.quest) { if (price >= d.fair * CONTEST) { res.prize = s.quest; s.money += s.quest; } else res.missed = true; s.quest = 0; }
    rich(s);
    return res;
  }
  // The other side walked out, or the player refused.
  function drop(s, d, angry) {
    if (d.closed) return { ok: false };
    d.closed = true; s.cur = null; let eaten = null; s.tries++;
    if (angry) { s.streak = 0; s.fails++; s.run.fails++; if (d.sell) s.quest = 0; if (s.mode === 'endless' && --s.lives <= 0) s.phase = 'over'; }
    if (angry && d.rule.eats && d.enc.k === 'sell' && s.inv[d.enc.index]) eaten = s.inv.splice(d.enc.index, 1)[0];
    return { ok: true, eaten };
  }
  // Evening: counts returns and quiet days, pays the prize of a competition day.
  function endDay(s) {
    s.phase = 'dayend'; if (s.sold) s.run.back++; else if (s.mode !== 'main' || s.day > 1) s.run.home++;
    if (s.special === 'contest' && !s.fails && s.deals >= 3) { s.prize = Math.max(1, Math.round(s.dayStart * 0.2)); s.money += s.prize; rich(s); }
    s.earned = s.money - s.dayStart; if (s.mode === 'daily' && s.day >= DAILY.days) s.phase = 'result';
  }
  // The quiet third ending: a million without a single sale to the goat, and at least one evening with Grandpa at home.
  const thirdWay = s => s.mode === 'main' && s.run.goat === 0 && s.run.home > 0;
  function canUpgrade(s) { const u = UPGRADES[s.level]; return !!u && s.money > u.cost; }
  // What to tell the player about the next upgrade. state: 'none' all bought, 'poor' cannot pay, 'early' money works better in goods, 'good' worth buying.
  function upgradeAdvice(s) {
    const u = UPGRADES[s.level]; if (!u) return { state: 'none' };
    const gain = Math.max(1, Math.round(grandpaValue(s) * UPGRADE_BONUS)), from = u.cost * u.wise;
    return { id: u.id, cost: u.cost, gain, from, sales: Math.ceil(u.cost / gain), state: !canUpgrade(s) ? 'poor' : s.money < from ? 'early' : 'good' };
  }
  function upgrade(s) { if (!canUpgrade(s)) return false; s.money -= UPGRADES[s.level].cost; s.level++; return true; }

  /* ---------- saved games ---------- */
  const num = (x, d) => (Number.isFinite(x) && x >= 0 ? Math.round(x) : d);
  // Reads any save, old or damaged. Returns a clean state of the current version, or null when nothing can be rescued.
  function restore(raw) {
    if (!raw || typeof raw !== 'object' || !Number.isFinite(raw.money) || raw.money < 0 || !Number.isInteger(raw.day) || raw.day < 1) return null;
    const known = new Set(TIERS.reduce((a, t) => a.concat(t.items), [])), good = x => !!x && known.has(x.id) && Number.isFinite(x.value) && x.value > 0;
    const s = newState(), mode = ['main', 'daily', 'endless'].includes(raw.mode) ? raw.mode : 'main', list = x => (Array.isArray(x) ? x : []), copy = x => ({ id: x.id, value: Math.round(x.value) });
    s.mode = mode; if (mode === 'daily') { if (typeof raw.seed !== 'string') return null; s.seed = raw.seed; }
    s.v = VERSION; s.money = Math.round(raw.money); s.day = raw.day; s.level = clamp(num(raw.level, 0), 0, UPGRADES.length);
    s.inv = list(raw.inv).filter(good).slice(0, INV_MAX).map(copy); s.hot = known.has(raw.hot) ? raw.hot : null; s.last = BUYERS[raw.last] ? raw.last : null;
    s.dayStart = num(raw.dayStart, s.money); s.sold = BUYERS[raw.sold] ? raw.sold : null; s.seen = list(raw.seen).filter(Number.isInteger); s.recorded = raw.recorded === true;
    s.lives = mode === 'endless' ? clamp(num(raw.lives, 1), 0, ENDLESS.lives) : 0; s.prize = num(raw.prize, 0); s.told = raw.told !== false; s.special = SPECIALS.includes(raw.special) ? raw.special : null; s.omen = SPECIALS.includes(raw.omen) ? raw.omen : null; s.specials = list(raw.specials).filter(x => x === null || SPECIALS.includes(x));
    s.plan = Array.isArray(raw.plan) && raw.plan.every(x => BUYERS[x]) ? raw.plan : null;
    // a game begun in an older version: what it did not count stays unknown, so the third ending waits for the next game
    const q = raw.run && typeof raw.run === 'object' ? raw.run : { goat: 1 }; ['goat', 'home', 'back', 'deals', 'fails', 'best'].forEach(k => { s.run[k] = num(q[k], 0); }); s.run.bestId = q.bestId === 'grandpa' || known.has(q.bestId) ? q.bestId : null;
    ['quest', 'due', 'streak', 'tries', 'deals', 'fails'].forEach(k => { s[k] = num(raw[k], 0); }); s.earned = Number.isFinite(raw.earned) ? raw.earned : 0; s.event = Number.isInteger(raw.event) && raw.event >= 0 ? raw.event : null;
    s.evs = list(raw.evs).filter(x => TWISTS[x] || CHOICES[x]); const b = raw.buff && typeof raw.buff === 'object' ? raw.buff : {};
    s.buff = { ad: num(b.ad, 0), rush: b.rush ? 1 : 0, reveal: b.reveal ? 1 : 0, goat: b.goat ? 1 : 0, gp: Number.isFinite(b.gp) ? clamp(b.gp, 0, 1.2) : 0 };
    s.phase = ['play', 'dayend', 'final', 'endA', 'endB', 'endC', 'over', 'result'].includes(raw.phase) ? raw.phase : 'play'; if (s.phase === 'dayend' && !s.sold) s.event = null;
    s.steps = list(raw.steps).filter(x => x && (x.k === 'grandpa' || x.k === 'event' || (x.k === 'sell' && Number.isFinite(x.left)) || (x.k === 'buy' && good(x.item))))
      .map(x => (x.k === 'buy' ? { k: 'buy', item: copy(x.item), i: num(x.i, 0) } : x.k === 'sell' ? Object.assign({ k: 'sell', left: x.left, i: num(x.i, 0) }, Array.isArray(x.queue) ? { queue: x.queue.filter(good).map(copy) } : {}) : { k: x.k, i: num(x.i, 9) }));
    // what was earned in this game, for the summary at the end (since 3.1)
    s.gains = list(raw.gains).filter(x => x && (x.k === 'note' ? Array.isArray(x.t) && x.t.length === 2 && x.t.every(q => typeof q === 'string' && q.length < 200) : ['award', 'outfit', 'guest'].includes(x.k) && /^[a-z]{2,20}$/.test(x.id))).slice(0, 80).map(x => (x.k === 'note' ? { k: 'note', t: x.t.slice() } : { k: x.k, id: x.id }));
    const c = raw.cur; s.cur = null;
    if (c && typeof c === 'object') {
      const time = { leave: Number.isFinite(c.leave) ? clamp(c.leave, 0, 1) : Math.random(), t: Number.isFinite(c.t) && c.t > 0 ? c.t : 0 };
      const extra = {}; ['mod', 'ev', 'ad', 'rush', 'reveal'].forEach(k => { if (c[k] !== undefined) extra[k] = c[k]; }); if (good(c.gift)) extra.gift = copy(c.gift); if (Number.isFinite(c.jump) && c.jump > 0 && c.jump < 1) extra.jump = c.jump;
      const m = extra.mod; if (m !== undefined && !(m && ['start', 'speed', 'pat', 'plus', 'fair', 'bonus'].every(k => Number.isFinite(m[k])) && m.speed > 0 && m.pat > 0 && m.fair > 0)) { delete extra.mod; delete extra.ev; }
      if (extra.ev && !TWISTS[extra.ev] && !['thanks', 'parcel'].includes(extra.ev)) delete extra.ev;
      if (c.k === 'buy' && good(c.item) && Number.isInteger(c.who) && c.who >= 0 && c.who < 6) s.cur = Object.assign({ k: 'buy', item: copy(c.item), who: c.who }, time, extra);
      if (c.k === 'grandpa' && BUYERS[c.who]) s.cur = Object.assign({ k: 'grandpa', who: c.who }, time, extra);
      if (c.k === 'sell' && BUYERS[c.who] && good(c.item)) { const i = s.inv.findIndex(x => x.id === c.item.id && x.value === Math.round(c.item.value)); if (i >= 0) s.cur = Object.assign({ k: 'sell', index: i, who: c.who, item: s.inv[i] }, time, extra); }
      if (c.k === 'event' && CHOICES[c.id] && (Number.isFinite(c.sum) || (c.id === 'pair' && list(c.items).filter(good).length === 2 && list(c.sums).filter(Number.isFinite).length === 2)) && (!['ransom', 'repair', 'goatgift'].includes(c.id) || good(c.item)) && (!['contest', 'loan'].includes(c.id) || Number.isFinite(c.prize))) s.cur = JSON.parse(JSON.stringify(c));
      if (!s.cur && c.k === 'grandpa') s.steps.push({ k: 'grandpa', i: 9 });
    }
    return s;
  }

  Object.assign(SG, { economy: { GOAL, TUNE, START_MONEY, UPGRADE_BONUS, BUYERS, SELLER, SHAKE_TIME, TIERS, UPGRADES, INV_MAX, CONTEST, TWISTS, CHOICES, VERSION, FIRST_EVENT_DAY, REGULARS, SECRETS, SPECIALS, DAILY, ENDLESS, endDay, thirdWay, jumpAt, seeded, newState, startDay, current, makeDeal, priceAt, settle, drop, canUpgrade, upgradeAdvice, upgrade, grandpaValue, worth, tierOf, makeItem, options, choose, restore, fame, pick, between, clamp } });
  if (typeof module !== 'undefined' && module.exports) module.exports = SG.economy;
})(typeof window !== 'undefined' ? window : globalThis);
