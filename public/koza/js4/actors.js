// The goat and Grandpa: one skinned mesh each plus an ink outline, animated by hand-written poses.
import * as THREE from '../vendor/three.module.min.js';
import { Builder } from './geo.js'; import { toon } from './mats.js'; import { C, motoParts, RIDES } from './props.js';
const PI = Math.PI, H = PI / 2, sin = Math.sin, cos = Math.cos, clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const lerp = (a, b, t) => a + (b - a) * t, ease = t => t * t * (3 - 2 * t);

class Rig { // bones are given by their position in the rest pose
  constructor(defs) {
    this.b = {}; this.list = []; this.at = {}; this.id = {};
    for (const [n, par, x, y, z] of defs) {
      const o = new THREE.Bone(); o.name = n; const q = par ? this.at[par] : [0, 0, 0];
      o.position.set(x - q[0], y - q[1], z - q[2]); o.userData.p = o.position.clone(); if (par) this.b[par].add(o); else this.root = o;
      this.id[n] = this.list.length; this.b[n] = o; this.at[n] = [x, y, z]; this.list.push(o);
    }
  }
  mesh(geo, ink, group) {
    if (!this.skel) { group.add(this.root); group.updateMatrixWorld(true); this.skel = new THREE.Skeleton(this.list); }
    this.mat = toon({ rim: 0.32 }); this.inkMat = toon({ outline: ink });
    this.m = new THREE.SkinnedMesh(geo, this.mat); this.o = new THREE.SkinnedMesh(geo, this.inkMat);
    for (const m of [this.m, this.o]) { m.frustumCulled = false; m.bind(this.skel, new THREE.Matrix4()); group.add(m); }
  }
  swap(geo) { const old = this.m.geometry; this.m.geometry = this.o.geometry = geo; old.dispose(); }
}
// ---------------------------------------------------------------- goat
export const SKINS = {
  bodia: { coat: '#a8683a', dark: '#5e351c', cream: '#fbead0', collar: '#e0312f', horn: '#ecd29a' },
  kozak: { coat: '#4a4350', dark: '#25212e', cream: '#f4ecdf', collar: '#2f7fd6', horn: '#e8c878', hat: 'kozak' },
  witch: { coat: '#f3ece2', dark: '#7a4fc0', cream: '#ffffff', collar: '#8a4fc7', horn: '#6a5a86', hat: 'witch' },
  cosmo: { coat: '#e9f0f8', dark: '#3f7fd8', cream: '#ffffff', collar: '#ff8a1f', horn: '#58d0f0', hat: 'cosmo' },
  gold: { coat: '#ffc21f', dark: '#e08a00', cream: '#fff0a8', collar: '#e0312f', horn: '#fff6c8', hat: 'crown' }
};
const GB = [['body', '', 0, 0.74, 0.05], ['neck', 'body', 0, 0.9, -0.4], ['head', 'neck', 0, 1.2, -0.56], ['earL', 'head', -0.2, 1.27, -0.52], ['earR', 'head', 0.2, 1.27, -0.52], ['beard', 'head', 0, 1.02, -0.78], ['tail', 'body', 0, 0.95, 0.56],
  ['fl', 'body', -0.2, 0.66, -0.3], ['fl2', 'fl', -0.2, 0.36, -0.3], ['fr', 'body', 0.2, 0.66, -0.3], ['fr2', 'fr', 0.2, 0.36, -0.3], ['bl', 'body', -0.21, 0.68, 0.42], ['bl2', 'bl', -0.21, 0.38, 0.46], ['br', 'body', 0.21, 0.68, 0.42], ['br2', 'br', 0.21, 0.38, 0.46],
  ['jaw', 'head', 0, 1.1, -0.66], ['lid', 'head', 0, 1.3, -0.72], ['bucket', 'head', 0, 1.36, -0.6], ['b1', 'fl2', -0.2, 0.12, -0.3], ['b2', 'fr2', 0.2, 0.12, -0.3], ['b3', 'bl2', -0.21, 0.12, 0.46], ['b4', 'br2', 0.21, 0.12, 0.46]];
export function goatGeo(id) {
  const s = SKINS[id] || SKINS.bodia, b = Object.assign(new Builder(), { mid: true }), I = {}; GB.forEach((d, i) => (I[d[0]] = i));
  const two = (a, c, y0, y1) => (x, y) => [a, c, clamp((y0 - y) / (y0 - y1), 0, 1)];
  const coat = (x, y, z) => (y < 0.6 ? s.cream : z > 0.5 && Math.abs(x) < 0.24 ? s.cream : y > 1.03 && Math.abs(x) < 0.09 ? s.dark : s.coat);
  b.ball(0.4, s.coat, { p: [0, 0.78, 0.08], s: [0.92, 0.88, 1.5], seg: 18, rows: 14, bone: I.body, paint: coat, ao: 0.12 });
  b.ball(0.31, s.coat, { p: [0, 0.84, -0.32], s: [0.98, 1, 0.95], seg: 14, bone: I.body, paint: (x, y, z) => (z < -0.44 && Math.abs(x) < 0.15 ? s.cream : s.coat) });
  // tail: a proud white puff
  b.ball(0.13, s.dark, { p: [0, 1.0, 0.6], s: [0.9, 1.3, 0.8], seg: 9, bone: I.tail }); b.ball(0.13, s.cream, { p: [0, 1.15, 0.67], s: [1, 1.2, 0.85], seg: 9, bone: I.tail, ao: 0.05 });
  // neck, collar, bell
  b.cyl(0.155, 0.23, 0.42, s.coat, { p: [0, 1.0, -0.47], r: [-0.42, 0, 0], seg: 12, hs: 3, bone: two(I.neck, I.body, 0.95, 0.8), paint: (x, y, z) => (z < -0.55 && Math.abs(x) < 0.1 ? s.cream : s.coat) });
  b.tor(0.2, 0.045, s.collar, { p: [0, 1.0, -0.47], r: [H - 0.42, 0, 0], seg: 16, tube: 6, bone: I.neck }); b.ball(0.085, C.yel, { p: [0, 0.89, -0.69], seg: 9, bone: I.neck }); b.box(0.09, 0.02, 0.09, s.dark, { p: [0, 0.85, -0.7], bone: I.neck });
  // head: wedge, blaze, muzzle
  b.ball(0.245, s.coat, { p: [0, 1.24, -0.6], s: [0.98, 0.98, 1.08], seg: 14, bone: I.head, paint: (x, y, z) => (Math.abs(x) < 0.075 && z < -0.6 ? s.cream : s.coat) });
  b.cyl(0.14, 0.215, 0.26, s.coat, { p: [0, 1.17, -0.8], r: [-H - 0.28, 0, 0], seg: 12, bone: I.head, paint: (x, y) => (Math.abs(x) < 0.075 && y > 1.15 ? s.cream : s.coat) });
  b.ball(0.165, s.cream, { p: [0, 1.135, -0.93], s: [1.1, 0.78, 0.85], seg: 12, bone: I.head, ao: 0.05 }); b.ball(0.13, s.cream, { p: [0, 1.05, -0.87], s: [1.08, 0.55, 1], seg: 10, bone: I.jaw, ao: 0.1 });
  for (const k of [-1, 1]) { b.ball(0.026, C.ink, { p: [k * 0.065, 1.17, -1.06], s: [1.2, 0.8, 0.6], seg: 6, bone: I.head });
    b.ball(0.1, '#fffdf2', { p: [k * 0.155, 1.29, -0.745], seg: 10, bone: I.head, ao: 0 }); b.ball(0.066, '#ffc21f', { p: [k * 0.175, 1.285, -0.805], seg: 9, bone: I.head, ao: 0 }); b.rbox(0.062, 0.026, 0.03, C.ink, { p: [k * 0.185, 1.285, -0.868], r: [0, -k * 0.4, 0], bone: I.head, ao: 0 });
    b.half(0.11, s.dark, { p: [k * 0.155, 1.3, -0.745], r: [-0.18, 0, 0], seg: 10, bone: I.lid, ao: 0 });
    b.ball(0.15, s.coat, { p: [k * 0.36, 1.27, -0.5], s: [1.35, 0.32, 0.62], seg: 10, bone: k < 0 ? I.earL : I.earR }); b.ball(0.1, '#ff9f98', { p: [k * 0.375, 1.275, -0.535], s: [1.3, 0.3, 0.6], seg: 8, bone: k < 0 ? I.earL : I.earR, ao: 0 });
    b.tube([[k * 0.1, 1.42, -0.56], [k * 0.15, 1.62, -0.52], [k * 0.27, 1.78, -0.42], [k * 0.42, 1.84, -0.28]], 0.072, 0.014, s.horn, { seg: 8, bone: I.head });
    b.tor(0.068, 0.014, s.dark, { p: [k * 0.118, 1.5, -0.55], r: [H, 0.25 * k, 0], seg: 8, tube: 4, bone: I.head }); b.tor(0.056, 0.013, s.dark, { p: [k * 0.168, 1.63, -0.515], r: [H - 0.3, 0.5 * k, 0], seg: 8, tube: 4, bone: I.head }); }
  for (const [x, z] of [[0, -0.72], [-0.09, -0.68], [0.09, -0.68], [0, -0.6]]) b.ball(0.085, s.dark, { p: [x, 1.46, z], s: [1, 0.85, 1.1], seg: 7, bone: I.head });
  b.cone(0.075, 0.3, s.dark, { p: [0, 0.89, -0.85], r: [PI - 0.15, 0, 0], seg: 8, bone: I.beard });
  // legs
  for (const [n, x, z, k] of [['fl', -0.2, -0.3, 0], ['fr', 0.2, -0.3, 0], ['bl', -0.21, 0.42, 1], ['br', 0.21, 0.42, 1]]) { const a = I[n], c = I[n + '2'];
    b.cap(k ? 0.125 : 0.1, 0.2, s.coat, { p: [x, 0.55, z + k * 0.02], seg: 9, bone: two(a, c, 0.44, 0.32) }); b.cap(0.068, 0.22, s.cream, { p: [x, 0.25, z + k * 0.04], seg: 8, bone: two(a, c, 0.44, 0.32), ao: 0.05 }); b.cyl(0.075, 0.095, 0.11, C.ink, { p: [x, 0.055, z + k * 0.04 - 0.01], seg: 8, bone: c }); }
  // hidden until needed: bucket on the head, rubber boots
  b.cyl(0.25, 0.35, 0.5, '#aebccb', { p: [0, 1.36, -0.66], seg: 14, top: '#eef4fa', bone: I.bucket }); for (const y of [1.2, 1.46]) b.tor(0.355 - (y - 1.11) * 0.2, 0.025, C.blue, { p: [0, y, -0.66], r: [H, 0, 0], seg: 14, tube: 4, bone: I.bucket });
  [[-0.2, -0.3], [0.2, -0.3], [-0.21, 0.46], [0.21, 0.46]].forEach(([x, z], i) => { const o = { bone: I['b' + (i + 1)] }; b.cyl(0.115, 0.1, 0.28, C.green, { p: [x, 0.22, z], seg: 9, ...o }); b.rbox(0.2, 0.14, 0.32, C.green, { p: [x, 0.08, z - 0.05], bev: 0.06, ...o }); b.cyl(0.125, 0.125, 0.06, C.yel, { p: [x, 0.35, z], seg: 9, ...o }); });
  const o = { bone: I.head };
  if (s.hat === 'kozak') { b.cyl(0.24, 0.27, 0.16, C.dark, { p: [0, 1.5, -0.58], seg: 12, ...o }); b.ball(0.23, C.red, { p: [0.03, 1.6, -0.55], s: [1, 0.85, 1], seg: 10, ...o }); b.cone(0.11, 0.42, C.red, { p: [0.2, 1.62, -0.4], r: [0.8, 0, -2.0], seg: 8, ...o }); b.ball(0.07, C.yel, { p: [0.4, 1.53, -0.32], seg: 7, ...o }); for (const k of [-1, 1]) b.tube([[0, 1.13, -1.06], [k * 0.12, 1.12, -1.08], [k * 0.24, 1.0, -1.02]], 0.035, 0.012, s.dark, { seg: 6, ...o }); }
  if (s.hat === 'witch') { b.cyl(0.45, 0.47, 0.05, '#4b2f86', { p: [0, 1.47, -0.56], seg: 16, r: [0.12, 0, 0], ...o }); b.tube([[0, 1.48, -0.56], [0, 1.75, -0.52], [0.05, 1.98, -0.42], [0.2, 2.08, -0.28]], 0.25, 0.02, '#5d3aa6', { seg: 10, ...o }); b.cyl(0.255, 0.27, 0.08, C.yel, { p: [0, 1.54, -0.555], seg: 12, ...o }); }
  if (s.hat === 'cosmo') { b.tor(0.3, 0.05, C.orange, { p: [0, 1.06, -0.62], r: [H - 0.3, 0, 0], seg: 16, tube: 6, ...o }); b.tor(0.33, 0.03, '#bfeaff', { p: [0, 1.28, -0.62], r: [0, H, 0], seg: 20, tube: 5, ...o }); b.cyl(0.015, 0.015, 0.3, C.grey, { p: [0, 1.75, -0.6], seg: 5, ...o }); b.ball(0.06, '#ff4a4a', { p: [0, 1.92, -0.6], seg: 7, glow: 1, ...o }); b.rbox(0.42, 0.24, 0.42, '#f4f8fc', { p: [0, 1.18, 0.12], bone: I.body }); for (const k of [-1, 1]) { b.cyl(0.1, 0.08, 0.36, C.orange, { p: [k * 0.13, 1.18, 0.36], r: [H, 0, 0], seg: 8, bone: I.body }); } }
  if (s.hat === 'crown') { b.cyl(0.2, 0.18, 0.12, '#fff0a0', { p: [0, 1.5, -0.6], seg: 10, glow: 0.4, ...o }); for (let i = 0; i < 6; i++) { b.cone(0.06, 0.18, '#fff0a0', { p: [cos(i * PI / 3) * 0.18, 1.62, -0.6 + sin(i * PI / 3) * 0.18], seg: 5, glow: 0.4, ...o }); b.ball(0.035, C.red, { p: [cos(i * PI / 3) * 0.2, 1.5, -0.6 + sin(i * PI / 3) * 0.2], seg: 5, ...o }); } }
  return b.build(true);
}
export class Goat {
  constructor(scene, skin) {
    this.g = new THREE.Group(); this.r = new Rig(GB); this.r.mesh(goatGeo(skin), 0.022, this.g); scene.add(this.g);
    const mb = new Builder(); motoParts(mb); const mg = mb.build(true); this.moto = new THREE.Group(); this.moto.add(new THREE.Mesh(mg, toon()), new THREE.Mesh(mg, toon({ outline: 0.02 }))); this.moto.children.forEach(m => (m.frustumCulled = false)); this.moto.visible = false; this.g.add(this.moto);
    this.ph = 0; this.sq = 0; this.sqv = 0; this.ear = 0; this.earv = 0; this.look = 0; this.lookT = 0; this.slideK = 0; this.air = 0; this.trick = 0; this.lean = 0; this.stT = 0; this.bootK = 0; this.buckK = 0; this.motoK = 0; this.blink = 0; this.t = 0;
  }
  skin(id) { this.r.swap(goatGeo(id)); }
  squash(v) { this.sqv += v; }
  glance(t = 0.7) { this.lookT = Math.max(this.lookT, t); }
  // st: mode, v speed, y height, vy, ground, slide, lanev sideways speed, stumble, boots, bucket, moto
  pose(dt, st) {
    const b = this.r.b, k = f => 1 - Math.exp(-dt * f); this.t += dt; const t = this.t, lanev = st.lanev || 0, vy = st.vy || 0, grounded = st.ground || st.mode === 'idle';
    for (const n in b) b[n].rotation.set(0, 0, 0);
    this.sqv += (-this.sq * 260 - this.sqv * 15) * dt; this.sq = clamp(this.sq + this.sqv * dt, -0.35, 0.35);
    this.slideK += ((st.slide > 0 && grounded ? 1 : 0) - this.slideK) * k(st.slide > 0 ? 26 : 16); this.air += ((grounded ? 0 : 1) - this.air) * k(20);
    this.lean += (clamp(-lanev * 0.05, -0.55, 0.55) - this.lean) * k(18); this.bootK += ((st.boots ? 1 : 0) - this.bootK) * k(12); this.buckK += ((st.bucket ? 1 : 0) - this.buckK) * k(12); this.motoK += ((st.moto ? 1 : 0) - this.motoK) * k(10);
    if (this.lookT > 0) this.lookT -= dt; this.look += ((this.lookT > 0 ? 1 : 0) - this.look) * k(11);
    const earT = grounded ? 0.25 * sin(this.ph * 2) : clamp(vy * 0.09, -0.9, 1.1); this.earv += ((-earT - this.ear) * 190 - this.earv * 14) * dt; this.ear = clamp(this.ear + this.earv * dt, -1.2, 1.2);
    for (let i = 1; i < 5; i++) b['b' + i].scale.setScalar(Math.max(0.001, this.bootK)); b.bucket.scale.setScalar(Math.max(0.001, this.buckK)); b.bucket.rotation.z = 0.12 * sin(this.ph * 2);
    const B0 = b.body.userData.p, P = b.body.position; P.copy(B0); let by = 0, pitch = 0, sl = this.slideK, air = this.air, run = 1 - air; const legs = { fl: [0, 0], fr: [0, 0], bl: [0, 0], br: [0, 0] };
    b.lid.rotation.x = this.blink > 0 ? 0.9 : 0; this.blink -= dt; if (this.blink < -3.2) this.blink = 0.12;
    this.g.rotation.set(0, 0, 0); this.moto.visible = this.motoK > 0.05; let tail = 0.35 * sin(t * 13);
    if (st.mode === 'idle') { // munching, eyes on you
      const ch = sin(t * 9), dip = 0.5 + 0.5 * sin(t * 0.9 - 1); P.y += 0.012 * sin(t * 2.4); b.jaw.rotation.x = -0.16 - 0.16 * ch; b.jaw.position.x = b.jaw.userData.p.x + 0.022 * sin(t * 4.5);
      b.neck.rotation.x = 0.08 * dip; b.head.rotation.set(0.04 * ch, 0.16 * sin(t * 0.7), 0.05 * sin(t * 1.1)); b.earL.rotation.z = 0.2 + (sin(t * 1.7) > 0.93 ? 0.6 * sin(t * 40) : 0); b.earR.rotation.z = -0.2; b.tail.rotation.set(0.15, 0, 0.5 * sin(t * 7)); b.beard.rotation.x = 0.08 * ch; this.sqs(st.y, 0); return;
    }
    // gallop
    const stride = 2.5 + st.v * 0.07; if (grounded || st.mode === 'held') this.ph += dt * (st.mode === 'held' ? 11 : st.v) / stride * PI * 2; const p = this.ph, big = 0.95 + Math.min(0.25, st.v * 0.01);
    const leg = (n, off, amp, bias, knee) => { const a = sin(p + off); legs[n][0] = (a * amp + bias) * run; legs[n][1] = (Math.max(0, cos(p + off)) * knee) * run; };
    leg('fl', 0, big, 0.1, -1.5); leg('fr', 0.55, big, 0.1, -1.5); leg('bl', PI * 0.85, big, -0.1, 1.15); leg('br', PI * 0.85 + 0.5, big, -0.1, 1.15);
    by += (0.07 * sin(p * 1 + 0.6) + 0.045 * sin(p * 2)) * run; pitch += 0.17 * sin(p + 1.9) * run;
    // jump: tuck in front, kick behind, then reach for the ground
    if (air > 0.01) { const u = clamp(vy / 12, -1, 1); const f = u > 0 ? 1.25 : lerp(1.25, 0.35, -u), h = u > 0 ? -1.15 : lerp(-1.15, 0.25, -u); pitch += air * u * 0.42; legs.fl[0] += air * f; legs.fr[0] += air * (f - 0.25); legs.fl[1] -= air * (u > 0 ? 1.7 : 1.7 + 1.4 * u); legs.fr[1] -= air * (u > 0 ? 1.4 : 1.4 + 1.2 * u); legs.bl[0] += air * h; legs.br[0] += air * (h + 0.3); legs.bl[1] += air * 0.45 * (1 - Math.abs(u)); legs.br[1] += air * 0.3; tail = 0.2; b.tail.rotation.x = -0.5 * u; if (this.trick) { const q = ease(clamp((this.trickT += dt) / 0.52, 0, 1)); if (this.trick === 1) this.g.rotation.y = q * PI * 2; else if (this.trick === 2) this.spin = q * PI * 2; else this.spinZ = q * PI * 2; if (q >= 1) this.trick = 0; } } else { this.trick = 0; this.spin = 0; this.spinZ = 0; }
    // slide: flat on the belly, legs out like a rug
    if (sl > 0.01) { by -= 0.47 * sl; pitch *= 1 - sl; const w = 0.12 * sin(t * 38) * sl; for (const n in legs) { legs[n][0] = lerp(legs[n][0], n[0] === 'f' ? 1.45 : -1.4, sl); legs[n][1] = lerp(legs[n][1], n[0] === 'f' ? -0.1 : 0.15, sl); } b.fl.rotation.z = -0.5 * sl + w; b.fr.rotation.z = 0.5 * sl - w; b.bl.rotation.z = -0.55 * sl - w; b.br.rotation.z = 0.55 * sl + w; }
    // trot over your own hooves
    let wob = 0; if (st.stumble > 0) { const q = clamp(st.stumble, 0, 1); wob = q; pitch += -0.5 * q * Math.abs(sin(t * 9)); this.g.rotation.z = 0.28 * sin(t * 17) * q; this.g.rotation.y += 0.35 * sin(t * 11) * q; b.head.rotation.z += 0.5 * sin(t * 24) * q; for (const n in legs) legs[n][0] += 0.6 * q * sin(t * 31 + n.charCodeAt(1) * 9 + n.charCodeAt(0)); }
    if (this.motoK > 0.02) { const q = this.motoK; for (const n in legs) { legs[n][0] = lerp(legs[n][0], n[0] === 'f' ? 1.15 : 0.5, q); legs[n][1] = lerp(legs[n][1], n[0] === 'f' ? -0.4 : -1.1, q); } by = lerp(by, 0.42 + 0.02 * sin(t * 50), q); pitch = lerp(pitch, 0.35, q); this.moto.position.set(0, -0.1 + 0.02 * sin(t * 47), 0.15); this.moto.scale.setScalar(q); }
    P.y += by; b.body.rotation.x = pitch + (this.spin || 0); b.body.rotation.z = this.spinZ || 0;
    for (const n in legs) { b[n].rotation.x = legs[n][0]; b[n + '2'].rotation.x = legs[n][1]; }
    const lk = this.look, hy = lk * 2.1 * (this.side || 1); // glance over the shoulder
    b.neck.rotation.x += -0.12 - pitch * 0.55 - 0.13 * sin(p + 0.8) * run - 0.55 * sl; b.neck.rotation.y = hy * 0.42; b.head.rotation.x += 0.1 - pitch * 0.4 + 0.12 * sin(p + 2.2) * run + 0.55 * sl; b.head.rotation.y = hy * 0.58; b.head.rotation.z += lk * 0.12;
    b.earL.rotation.z = this.ear + sl * 0.5; b.earR.rotation.z = -this.ear - sl * 0.5; b.earL.rotation.y = 0.35 + 0.3 * sl; b.earR.rotation.y = -0.35 - 0.3 * sl; b.beard.rotation.x = -0.5 - 0.3 * sin(p * 2); b.jaw.rotation.x = st.mouth ? -0.45 : wob ? -0.4 : 0; b.tail.rotation.z = tail; b.tail.rotation.x += 0.25 * sin(p * 2);
    b.lid.rotation.x += st.scared || wob ? -0.55 : 0;
    if (st.mad) { b.neck.rotation.x -= 0.55; b.head.rotation.x -= 0.35; b.lid.rotation.x -= 0.4; b.earL.rotation.y += 0.5; b.earR.rotation.y -= 0.5; }
    this.g.rotation.z += this.lean; this.g.rotation.y += this.lean * 0.75;
    this.sqs(st.y, by);
  }
  sqs(y) { const q = this.sq; this.g.scale.set(1 - q * 0.6, 1 + q, 1 - q * 0.6); this.g.position.y = y; }
  flip(n) { this.trick = n; this.trickT = 0; }
}
// ---------------------------------------------------------------- Grandpa
const DB = [['hip', '', 0, 0.82, 0], ['chest', 'hip', 0, 1.02, 0], ['head', 'chest', 0, 1.56, -0.03], ['beard', 'head', 0, 1.5, -0.24], ['jaw', 'head', 0, 1.55, -0.2], ['brow', 'head', 0, 1.79, -0.27],
  ['al', 'chest', -0.36, 1.4, 0], ['al2', 'al', -0.62, 1.3, 0], ['ar', 'chest', 0.36, 1.4, 0], ['ar2', 'ar', 0.62, 1.3, 0], ['ll', 'hip', -0.17, 0.76, 0], ['ll2', 'll', -0.17, 0.42, 0], ['lr', 'hip', 0.17, 0.76, 0], ['lr2', 'lr', 0.17, 0.42, 0],
  ['slip', 'ar2', 0.86, 1.2, 0], ['johns', 'head', 0, 1.8, 0], ['hat', 'head', 0, 2.0, 0], ['cab', 'al2', -0.86, 1.2, 0]];
export class Dida {
  constructor(scene) {
    this.g = new THREE.Group(); this.r = new Rig(DB); const I = this.r.id, b = Object.assign(new Builder(), { mid: true }), hair = '#5b3620', hair2 = '#7a4a2c', vest = '#7a4526', navy = '#2c5fb0', skin = '#ffc79d';
    const two = (a, c, y0, y1) => (x, y) => [a, c, clamp((y0 - y) / (y0 - y1), 0, 1)], twoX = (a, c, x0, x1) => x => [a, c, clamp((Math.abs(x) - x0) / (x1 - x0), 0, 1)];
    // wide trousers, sash, round belly in a vest
    b.ball(0.38, navy, { p: [0, 0.82, 0], s: [1.0, 0.72, 0.9], seg: 14, bone: I.hip }); for (const [k, u, l] of [[-1, I.ll, I.ll2], [1, I.lr, I.lr2]]) { b.cap(0.185, 0.26, navy, { p: [k * 0.17, 0.55, 0], seg: 10, bone: two(u, l, 0.52, 0.34) }); b.cyl(0.13, 0.1, 0.12, C.cream, { p: [k * 0.17, 0.22, 0], seg: 8, bone: l }); b.ball(0.13, k > 0 ? '#fff' : C.red, { p: [k * 0.17, 0.1, -0.07], s: [0.95, 0.72, 1.55], seg: 10, bone: l }); if (k < 0) b.ball(0.135, '#ffe08a', { p: [k * 0.17, 0.03, -0.07], s: [0.98, 0.3, 1.6], seg: 10, bone: l }); else for (let i = 0; i < 2; i++) b.box(0.27, 0.035, 0.05, C.red, { p: [k * 0.17, 0.17, -0.06 + i * 0.09], bone: l }); }
    b.cyl(0.4, 0.4, 0.15, C.red, { p: [0, 0.98, 0], s: [1, 1, 0.92], seg: 16, bone: I.chest }); b.rbox(0.13, 0.4, 0.05, C.red, { p: [0.3, 0.8, 0.27], r: [0, 0, 0.12], bone: I.hip }); b.box(0.14, 0.06, 0.06, C.yel, { p: [0.33, 0.64, 0.275], r: [0, 0, 0.12], bone: I.hip });
    b.ball(0.45, vest, { p: [0, 1.23, 0], s: [0.95, 0.9, 0.86], seg: 20, rows: 14, bone: I.chest, paint: (x, y, z) => (z < -0.2 && Math.abs(x) < 0.13 ? '#fffaf0' : y < 0.95 ? C.yel : vest) });
    for (let i = 0; i < 4; i++) for (const k of [-1, 1]) b.box(0.05, 0.05, 0.02, C.red, { p: [k * 0.065, 1.08 + i * 0.1, -0.385 + Math.abs(i - 1.5) * 0.012], r: [0, 0, PI / 4], bone: I.chest, ao: 0 });
    { const bk = { bone: I.chest, ao: 0 }; b.ball(0.1, C.red, { p: [0, 1.27, 0.385], s: [1, 1, 0.35], seg: 8, ...bk }); b.ball(0.045, C.yel, { p: [0, 1.27, 0.42], s: [1, 1, 0.5], seg: 6, ...bk }); for (const k of [-1, 1]) { b.ball(0.075, C.leaf, { p: [k * 0.15, 1.22, 0.37], s: [1.4, 0.6, 0.4], r: [0, 0, k * 0.5], seg: 7, ...bk }); b.ball(0.055, C.red, { p: [k * 0.25, 1.31, 0.32], s: [1, 1, 0.5], seg: 7, ...bk }); b.ball(0.05, C.yel, { p: [k * 0.17, 1.42, 0.31], s: [1, 1, 0.5], seg: 7, ...bk }); } b.tor(0.4, 0.028, C.leaf, { p: [0, 1.03, 0], r: [H, 0, 0], s: [1, 0.92, 1], seg: 18, tube: 5, ...bk }); }
    b.tor(0.18, 0.05, '#fffaf0', { p: [0, 1.56, -0.01], r: [H, 0, 0], seg: 12, tube: 6, bone: I.chest }); b.tor(0.19, 0.02, C.red, { p: [0, 1.545, -0.01], r: [H, 0, 0], seg: 12, tube: 4, bone: I.chest });
    // arms: stretched out sideways in the rest pose
    for (const [k, u, l] of [[-1, I.al, I.al2], [1, I.ar, I.ar2]]) { b.cap(0.125, 0.2, '#fffaf0', { p: [k * 0.48, 1.36, 0], r: [0, 0, H + k * 0.36], seg: 10, bone: twoX(u, l, 0.55, 0.68) }); b.cap(0.112, 0.16, '#fffaf0', { p: [k * 0.7, 1.27, 0], r: [0, 0, H + k * 0.36], seg: 10, bone: twoX(u, l, 0.55, 0.68) }); b.cyl(0.12, 0.12, 0.07, C.red, { p: [k * 0.79, 1.235, 0], r: [0, 0, H + k * 0.36], seg: 10, bone: l }); b.ball(0.1, skin, { p: [k * 0.9, 1.19, 0], s: [1.1, 0.95, 1], seg: 9, bone: l }); }
    // head
    b.ball(0.27, skin, { p: [0, 1.76, -0.04], s: [1, 1.05, 0.98], seg: 14, bone: I.head, paint: (x, y, z) => (z > 0.0 || y > 1.93 ? hair : skin) }); b.ball(0.285, hair, { p: [0, 1.86, 0.04], s: [1.02, 0.86, 1], seg: 12, bone: I.head, paint: (x, y, z) => (sin(x * 34) > 0.4 ? hair2 : hair) }); b.ball(0.24, hair, { p: [0, 1.68, 0.1], s: [1.05, 0.8, 0.8], seg: 10, bone: I.head }); 
    for (const k of [-1, 1]) { b.ball(0.075, skin, { p: [k * 0.28, 1.74, -0.02], s: [0.6, 1.1, 0.9], seg: 8, bone: I.head }); b.ball(0.07, '#fff', { p: [k * 0.1, 1.82, -0.255], s: [1, 1.1, 0.7], seg: 9, bone: I.head, ao: 0 }); b.ball(0.034, C.ink, { p: [k * 0.09, 1.815, -0.305], seg: 6, bone: I.head, ao: 0 }); b.cap(0.035, 0.12, hair, { p: [k * 0.115, 1.93, -0.27], r: [0, 0, H - k * 0.42], seg: 6, bone: I.brow }); b.ball(0.07, '#ff9a86', { p: [k * 0.17, 1.72, -0.25], s: [1, 0.8, 0.6], seg: 7, bone: I.head }); b.cap(0.058, 0.16, hair, { p: [k * 0.1, 1.655, -0.3], r: [0, 0, H + k * 0.45], seg: 7, bone: I.head }); }
    b.ball(0.085, '#ff7d62', { p: [0, 1.74, -0.33], s: [1.1, 1, 1], seg: 9, bone: I.head, ao: 0 }); b.ball(0.075, '#7d1f22', { p: [0, 1.58, -0.29], s: [1.3, 0.8, 0.5], seg: 8, bone: I.jaw, ao: 0 });
    b.ball(0.23, hair, { p: [0, 1.5, -0.2], s: [1.15, 1.05, 0.72], seg: 12, bone: I.beard, paint: x => (sin(x * 40) > 0.3 ? hair2 : hair) }); b.cone(0.19, 0.3, hair, { p: [0, 1.31, -0.24], r: [PI, 0, 0], seg: 10, bone: I.beard, top: hair2 });
    { const o = { bone: I.hat, r: [0.1, 0, 0] }; b.cyl(0.52, 0.56, 0.05, '#ffd75a', { p: [0, 1.97, 0.02], seg: 20, ...o }); b.cyl(0.21, 0.29, 0.24, '#ffd75a', { p: [0, 2.1, 0.03], seg: 14, top: '#ffe98a', ...o }); b.ball(0.21, '#ffe98a', { p: [0, 2.21, 0.04], s: [1, 0.35, 1], seg: 12, ...o }); b.cyl(0.29, 0.3, 0.09, C.red, { p: [0, 2.03, 0.025], seg: 14, ...o }); }
    // slipper in the hand
    b.ball(0.13, C.red, { p: [1.02, 1.3, -0.02], s: [0.72, 1.5, 0.6], r: [0, 0, -0.35], seg: 10, bone: I.slip }); b.ball(0.135, '#ffe08a', { p: [1.05, 1.31, 0.04], s: [0.75, 1.55, 0.25], r: [0, 0, -0.35], seg: 10, bone: I.slip });
    // long johns he picks up on the way, worn as a hat
    { const o = { bone: I.johns }; b.rbox(0.66, 0.3, 0.6, '#fff', { p: [0, 1.98, 0], ...o, bev: 0.12 }); for (const k of [-1, 1]) { b.rbox(0.2, 0.8, 0.2, '#fff', { p: [k * 0.4, 1.72, 0.12], r: [0.25, 0, k * 0.25], ...o }); for (const y of [1.55, 1.8, 2.0]) b.ball(0.05, C.red, { p: [k * 0.42, y, 0.24], seg: 6, ...o }); } b.ball(0.07, C.red, { p: [0, 2.0, 0.3], seg: 6, ...o }); }
    b.ico(0.22, '#5fae2a', { p: [-1.0, 1.2, 0], det: 1, top: '#c8f07a', bone: I.cab });
    this.r.mesh(b.build(true), 0.024, this.g); scene.add(this.g); this.g.scale.setScalar(1.02); this.ph = 0; this.t = 0; this.jk = 0;
    this.rides = RIDES.map(f => { const g = f().build(true), q = new THREE.Group(); q.add(new THREE.Mesh(g, toon()), new THREE.Mesh(g, toon({ outline: 0.02 }))); q.children.forEach(m => (m.frustumCulled = false)); q.visible = false; this.g.add(q); return q; });
  }
  arms(l, l2, r, r2) { const b = this.r.b; b.al.rotation.set(...l); b.al2.rotation.set(...l2); b.ar.rotation.set(...r); b.ar2.rotation.set(...r2); }
  pose(dt, st) { // mode: idle (admiring cabbages), run, ride, flee, ski, puff, proud
    const b = this.r.b; this.rides.forEach((r, i) => (r.visible = st.mode === 'ride' && st.ride === i + 1)); this.t += dt; const t = this.t; for (const n in b) { b[n].rotation.set(0, 0, 0); b[n].position.copy(b[n].userData.p); }
    this.jk += ((st.johns ? 1 : 0) - this.jk) * Math.min(1, dt * 10); b.johns.scale.setScalar(Math.max(0.001, this.jk)); b.hat.scale.setScalar(Math.max(0.001, 1 - this.jk)); b.cab.scale.setScalar(st.mode === 'idle' ? 1 : 0.001); this.g.rotation.x = 0; this.g.rotation.z = 0;
    if (st.mode === 'idle') { b.chest.rotation.x = 0.05 * sin(t * 2); this.arms([0.2, 0.5, 0.75 + 0.05 * sin(t * 2)], [0, 1.0, 0.2], [0, -0.5, -1.0], [0, -1.3, 0]); b.head.rotation.set(-0.08, 0.3 * sin(t * 0.8), 0.08 * sin(t * 1.6)); b.hip.position.y += 0.012 * sin(t * 2.2); b.beard.rotation.x = 0.06 * sin(t * 3); b.jaw.scale.setScalar(0.5); return; }
    b.jaw.scale.setScalar(1);
    if (st.mode === 'proud') { const w = sin(t * 9), h = Math.abs(sin(t * 4.5)); b.hip.position.y += 0.05 * h; b.chest.rotation.set(0.04, 0, 0.05 * sin(t * 4.5)); b.head.rotation.set(-0.02, 0.18 * sin(t * 1.3), 0.08 * sin(t * 4.5)); this.arms([0, -0.5, 0.35], [0, -0.7, 0], [0, 0.35, 0.95 + 0.12 * w], [0, 0.2, 0.75 + 0.35 * w]); b.ll.rotation.set(0, 0, -0.1); b.lr.rotation.set(0, 0, 0.1); b.jaw.scale.set(1.2, 0.6 + 0.6 * h, 1); b.beard.rotation.x = 0.1 * w; return; }
    if (st.mode === 'puff') { b.chest.rotation.x = -0.55 + 0.1 * sin(t * 7); b.head.rotation.x = 0.35 + 0.1 * sin(t * 7); this.arms([0, 0, 1.15], [0, 0.4, 0], [0, 0, -1.15], [0, -0.4, 0]); b.ll.rotation.x = 0.2; b.lr.rotation.x = 0.2; b.ll2.rotation.x = -0.3; b.lr2.rotation.x = -0.3; b.hip.position.y -= 0.05; return; }
    if (st.mode === 'ski') { // hanging on to the collar, slippers for skis
      const w = sin(t * 26); b.hip.position.y -= 0.1 - 0.02 * w; b.hip.rotation.x = 0.42 + 0.04 * w; b.chest.rotation.x = -0.18; b.head.rotation.set(0.25, 0, 0.12 * w); b.ll.rotation.set(0.62, 0, -0.18 + 0.05 * w); b.lr.rotation.set(0.72, 0, 0.18 + 0.05 * w); b.ll2.rotation.x = -0.35; b.lr2.rotation.x = -0.3; this.arms([0, -1.4 + 0.05 * w, 0.35], [0, -0.1, 0], [0, 1.4 + 0.05 * w, -0.35], [0, 0.1, 0]); b.beard.rotation.x = 0.8 + 0.15 * w; b.jaw.scale.set(1.2, 1.7, 1); this.g.rotation.z = 0.08 * w; return; }
    if (st.mode === 'ride') { // one foot pushes the scooter; on wheels he sits and steers
      const k = st.ride, w = sin(t * 23), q = sin(t * 9), R = this.rides[k - 1]; R.position.y = 0.02 * Math.abs(w); R.rotation.z = 0.025 * w; b.head.rotation.set(0.12, 0.1 * q, 0.07 * q); b.beard.rotation.x = 0.5 + 0.2 * w; b.jaw.scale.set(1.1, 1 + 0.6 * Math.abs(sin(t * 8)), 1); b.chest.rotation.set(-0.16, 0, 0.05 * q);
      if (k === 1) { b.hip.position.set(0, 1.04 + 0.05 * q, 0.1); b.hip.rotation.x = -0.12; b.ll.rotation.set(-0.35 + 1.0 * q, 0, -0.22); b.ll2.rotation.x = -0.3 - 0.5 * Math.max(0, -q); b.lr.rotation.x = 0.12; b.lr2.rotation.x = -0.15; } else { b.hip.position.set(0, k === 2 ? 0.92 : 1.02, 0.28); b.hip.rotation.x = 0.06; for (const n of ['ll', 'lr']) { b[n].rotation.set(1.25, 0, n === 'll' ? -0.2 : 0.2); b[n + '2'].rotation.x = -1.0; } b.hip.position.y += 0.03 * Math.abs(w); }
      this.arms([0, -1.25, 0.2], [0, -0.2, 0], [0, 0.4, 0.95 + 0.35 * q], [0, 0.1, 0.6 + 0.5 * sin(t * 9 + 0.7)]); return; }
    this.ph += dt * (1.9 + (st.v || 12) * 0.05) * PI * 2 * 0.72; const p = this.ph, s = sin(p), c = cos(p), a2 = Math.abs(sin(p + 0.3));
    b.hip.position.y += 0.13 * a2 - 0.03; b.hip.rotation.set(-0.16, 0.2 * s, 0.1 * s); b.chest.rotation.set(-0.12, -0.35 * s, -0.12 * s); b.head.rotation.set(0.2 + 0.08 * sin(p * 2), 0.12 * s, 0.1 * c); b.beard.rotation.x = 0.35 + 0.25 * sin(p * 2 + 1); b.beard.rotation.z = 0.25 * s; b.brow.position.y += 0.02 * sin(p * 2);
    b.ll.rotation.x = 1.25 * s + 0.25; b.lr.rotation.x = -1.25 * s + 0.25; b.ll2.rotation.x = -1.6 * Math.max(0, -c) - 0.15; b.lr2.rotation.x = -1.6 * Math.max(0, c) - 0.15; b.ll.rotation.z = -0.16; b.lr.rotation.z = 0.16;
    // left arm reaches for her tail, right arm waves the slipper
    const g = st.grab || 0; this.arms([0, -1.15 - 0.25 * s, 0.1 + 0.2 * c], [0, -0.25 + 0.4 * s, 0], [0, lerp(0.35, 1.2, g), 0.95 + 0.35 * sin(p * 2) - 0.6 * g], [0, 0.1, 0.55 + 0.6 * sin(p * 2 + 0.7)]); b.slip.rotation.z = 0.3 * sin(p * 2 + 1.4);
    b.jaw.scale.set(1.1, 1 + 0.6 * Math.abs(sin(t * 8)), 1);
    if (st.mode === 'flee') { b.head.rotation.y = 2.0 + 0.2 * s; b.head.rotation.x = 0; this.arms([0, 0.2 * s, -1.05 + 0.25 * c], [0, 0, -0.5], [0, 0.2 * s, 1.05 + 0.25 * c], [0, 0, 0.5]); b.jaw.scale.set(1.3, 2, 1); }
  }
}
