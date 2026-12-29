// Save game, missions and prices. Works without localStorage too.
import { UP_COST, POWERS, BIOME_LEN } from './config.js'; import { Rng } from './rng.js';
const KEY = 'koza_save1';
const fresh = () => ({ v: 1, cabs: 0, best: 0, bestScore: 0, runs: 0, up: {}, skins: ['bodia'], skin: 'bodia', set: 0, prog: [0, 0, 0], done: 0, daily: { day: '', best: 0 }, places: 0, from: 0, opt: { sound: true, music: true, motion: null, vibro: true, lang: '' }, taught: {}, joked: 0 });
const num = (x, d = 0) => (Number.isFinite(x) && x >= 0 ? x : d);
export function clean(o) { // anything broken falls back to a sane value
  const f = fresh(); if (!o || typeof o !== 'object' || Array.isArray(o)) return f;
  for (const k of ['cabs', 'best', 'bestScore', 'runs', 'set', 'done']) f[k] = Math.floor(num(o[k]));
  if (o.up && typeof o.up === 'object') for (const p of POWERS) f.up[p] = Math.min(5, Math.floor(num(o.up[p])));
  if (Array.isArray(o.skins)) f.skins = ['bodia', ...o.skins.filter(s => typeof s === 'string' && s in SKIN_COST && s !== 'bodia')];
  if (f.skins.includes(o.skin)) f.skin = o.skin;
  if (Array.isArray(o.prog)) f.prog = [0, 1, 2].map(i => num(o.prog[i]));
  if (o.daily && typeof o.daily.day === 'string') f.daily = { day: o.daily.day, best: num(o.daily.best) };
  if (o.opt && typeof o.opt === 'object') { for (const k of ['sound', 'music', 'vibro']) if (typeof o.opt[k] === 'boolean') f.opt[k] = o.opt[k]; if (typeof o.opt.motion === 'boolean') f.opt.motion = o.opt.motion; if (o.opt.lang === 'ua' || o.opt.lang === 'en') f.opt.lang = o.opt.lang; }
  f.places = Math.min(5, Math.floor(num(o.places, Math.floor(f.best / BIOME_LEN)))); f.from = Math.min(f.places, Math.floor(num(o.from)));
  f.joked = o.joked ? 1 : 0;
  if (o.taught && typeof o.taught === 'object') for (const k of ['L', 'U', 'D']) if (o.taught[k]) f.taught[k] = 1;
  return f;
}
export const SKIN_COST = { bodia: 0, kozak: 700, witch: 2500, cosmo: 6000, gold: 0 };
export const GOLD_NEED = 30;
export function load() { try { return clean(JSON.parse(localStorage.getItem(KEY))); } catch (e) { return fresh(); } }
export function save(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); return true; } catch (e) { return false; } }
export const upCost = (s, p) => (s.up[p] || 0) >= 5 ? 0 : UP_COST[s.up[p] || 0];
export const multOf = s => Math.min(15, 1 + s.set);
// Three missions per set: the kind comes from a seeded shuffle, the number grows with the set.
const T = { // scope: run = best single run, sum = over all runs
  cabs: ['run', 120, 50, 900], dist: ['run', 300, 150, 3000], jump: ['sum', 10, 6, 90], slide: ['sum', 5, 4, 60], near: ['sum', 5, 3, 45], gold: ['sum', 2, 1, 14], power: ['sum', 3, 1, 16], smash: ['sum', 3, 2, 26], score: ['run', 600, 900, 40000], clean: ['run', 300, 120, 2200], top: ['sum', 3, 2, 30], runs: ['sum', 3, 1, 9]
};
export function missions(set) {
  if (set === 0) return [['cabs', 80], ['dist', 300], ['jump', 8]].map(([k, n]) => ({ k, n, scope: T[k][0] }));
  const r = new Rng(set * 7919 + 13), ks = Object.keys(T), out = []; while (out.length < 3) { const k = ks.splice(r.int(ks.length), 1)[0], [scope, a, b, m] = T[k]; out.push({ k, n: Math.min(m, a + b * Math.min(set, 60)), scope }); } return out;
}
export function runValue(k, sim, ended) { const n = sim.n; return { cabs: sim.cabs, dist: sim.dist, jump: n.jump, slide: n.slide, near: n.near, gold: sim.golds, power: n.power, smash: n.smash, score: sim.score, clean: Math.max(sim.cleanMax || 0, sim.clean), top: sim.topT, runs: ended ? 1 : 0 }[k]; }
export const progress = (s, m, i, sim, ended) => { const v = sim ? runValue(m.k, sim, ended) : 0; return Math.min(m.n, m.scope === 'run' ? Math.max(s.prog[i], v) : s.prog[i] + v); };
