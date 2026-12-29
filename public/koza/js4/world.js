// Road, sky, scenery, obstacles, cabbages, particles. Reads the simulation, never changes it.
import * as THREE from '../vendor/three.module.min.js';
import { U, toon, groundMat, skyMat, hillMat, shadowMat, particleMat } from './mats.js';
import { Builder } from './geo.js'; import { OBST, ITEMS, SCENE, HOSTS, slipper } from './props.js'; import { hash3 } from './rng.js'; import { KINDS, BIOME_LEN, LANE, FROM } from './config.js'; import { Sim } from './sim.js';
const PI = Math.PI, H = PI / 2, FAR = 100;
// Colours of the six places: sky, sky top, fog, grass, road, light, shade, night, cobbles
export const LOOK = [
  { sky: '#5ccbff', top: '#168be6', fog: '#dcf5ff', grass: '#82d63a', road: '#f4c074', lit: '#fffbe8', shade: '#b3a6dc', night: 0, cob: 0, hill: '#62bf4a', hill2: '#93d868' },
  { sky: '#6fd6ff', top: '#1f9ae8', fog: '#e2f8f2', grass: '#6fcf3a', road: '#eab06a', lit: '#fffbe6', shade: '#a6a8dc', night: 0, cob: 0, hill: '#4db556', hill2: '#86d468' },
  { sky: '#48b8ff', top: '#1583e0', fog: '#fff3c0', grass: '#b5d838', road: '#f7cf7e', lit: '#fff6d2', shade: '#b8a0d4', night: 0, cob: 0, hill: '#f0b92a', hill2: '#ffd84e' },
  { sky: '#ffb98a', top: '#7a8cf0', fog: '#fff0d8', grass: '#8fd84a', road: '#f2cfa0', lit: '#fff0d4', shade: '#b49cd4', night: 0.1, cob: 1, hill: '#e0965a', hill2: '#f4b878' },
  { sky: '#4a50c8', top: '#1b1f6b', fog: '#7c5cc4', grass: '#3fa862', road: '#9a7fd0', lit: '#ffe0b4', shade: '#7a6cc8', night: 1, cob: 0, hill: '#3a4aa0', hill2: '#5a56b4' },
  { sky: '#8fd8ff', top: '#3f9ff0', fog: '#eef8ff', grass: '#f4fbff', road: '#dfe9f7', lit: '#ffffff', shade: '#aebcec', night: 0, cob: 0, hill: '#a4d0f2', hill2: '#c8e6fa' }
];
// Scenery: [step, chance, list, x from, x to, rotate towards the road]. near hugs the road, mid and far fill the rest.
const PLACE = [
  { near: ['wat', 'picket', 'wat', 'picket'], small: ['mallow', 'tuft', 'hens', 'bush', 'baba', 'sunf', 'tuft', 'woman', 'man'], mid: ['khata', 'cherry', 'khata2', 'tree', 'khata3', 'apple', 'shed'], far: ['poplar', 'tree', 'khata', 'poplar', 'cow'], over: '', post: 'pole' },
  { near: ['wat', '', 'wat', ''], small: ['bush', 'tuft', 'hive', 'scare', 'mallow', 'tuft', 'girl'], mid: ['apple', 'beds', 'cherry', 'apple', 'beds', 'shed'], far: ['apple', 'tree', 'cherry', 'khata2', 'poplar'], over: '', post: '' },
  { near: ['sunf', 'sunf', 'sunf', 'bush'], small: ['sunf', 'tuft', 'sunf', 'man', 'bush'], mid: ['sfield', 'sfield', 'stack', 'sfield', 'poplar'], far: ['sfield', 'mill', 'stack', 'poplar', 'tree', 'cow'], over: '', post: '' },
  { near: ['barrels', '', 'picket', ''], small: ['woman', 'hens', 'girl', 'hens', 'lad', 'bush', 'man'], mid: ['st1', 'st2', 'st3', 'st1', 'khata3', 'st2'], far: ['khata', 'poplar', 'khata3', 'tree', 'poplar'], over: 'bunting', post: '' },
  { near: ['lantern', 'tuft', 'lantern', 'bush'], small: ['vinok', 'girl', 'lad', 'tuft', 'lantern', 'girl', 'vinok'], mid: ['birch', 'bonfire', 'birch', 'tree', 'birch'], far: ['birch', 'tree', 'bonfire', 'birch', 'khata'], over: 'lamps', post: '' },
  { near: ['picket', 'drift', 'wat', 'drift'], small: ['winter', 'drift', 'snowman', 'drift', 'fir', 'winter'], mid: ['fir', 'khata', 'xmas', 'fir', 'khata2', 'khata3'], far: ['fir', 'fir', 'khata', 'xmas'], over: '', post: 'pole' }
];
const ROAD = new Set(['khata', 'khata2', 'khata3', 'st1', 'st2', 'st3', 'shed']), FACE = new Set(['baba', 'man', 'woman', 'girl', 'lad', 'winter', 'hens', 'scare', 'cow', 'snowman', 'hive', 'sfield', 'sunf', 'mallow', 'vinok', 'mill']);
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3(), cA = new THREE.Color(), cB = new THREE.Color();
const smooth = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };

class Pool { // instances of one model
  constructor(world, make, cap, ink, snow) {
    const g = make().build(!!ink); this.m = new THREE.InstancedMesh(g, snow ? world.matS : world.mat, cap); this.cap = cap; this.n = 0; this.m.frustumCulled = false; this.m.count = 0; this.m.visible = false; world.scene.add(this.m);
    if (ink) { this.o = new THREE.InstancedMesh(g, world.ink, cap); this.o.instanceMatrix = this.m.instanceMatrix; this.o.frustumCulled = false; this.o.visible = false; this.o.count = 0; world.scene.add(this.o); }
    this.m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  }
  put(x, y, z, ry = 0, s = 1, rx = 0, rz = 0) { if (this.n >= this.cap) return; M.compose(P.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), S.set(s, s, s)); M.toArray(this.m.instanceMatrix.array, this.n++ * 16); }
  end(inkN) { this.m.count = this.n; this.m.visible = this.n > 0; if (this.n) { this.m.instanceMatrix.clearUpdateRanges(); this.m.instanceMatrix.addUpdateRange(0, this.n * 16); this.m.instanceMatrix.needsUpdate = true; } if (this.o) { this.o.count = Math.min(this.n, inkN === undefined ? this.n : inkN); this.o.visible = this.o.count > 0; } this.n = 0; }
}
export class World {
  constructor(scene) {
    this.scene = scene; this.mat = toon(); this.matS = toon({ snow: 1 }); this.ink = toon({ outline: 0.022 }); this.pools = {}; this.look = {}; this.slot = null; this.t = 0; this.over = {};
    const g = new THREE.PlaneGeometry(150, 150, 1, 60); g.rotateX(-H); g.translate(0, 0, -62); this.ground = new THREE.Mesh(g, groundMat()); this.ground.frustumCulled = false; scene.add(this.ground);
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(10, 24, 16), skyMat()); this.sky.frustumCulled = false; this.sky.renderOrder = -10; scene.add(this.sky);
    // two rings of hills that turn as she runs, with things standing on the near one
    this.hills = [['hill2', 0.55, 230, 17, 3], ['hill', 0.85, 200, 11, 8]].map(([k, a, r, h, seed], i) => {
      const n = 240, pos = [], uv = [], ix = [], top = an => h * (0.45 + 0.26 * Math.sin(an * 5 + seed) + 0.15 * Math.sin(an * 9 + seed * 3) + 0.13 * Math.sin(an * 17 + seed * 2) + 0.05 * Math.sin(an * 41)), put = (an, y, u) => { pos.push(Math.sin(an) * r, y, -Math.cos(an) * r); uv.push(0, u); return pos.length / 3 - 1; };
      for (let j = 0; j <= n; j++) { const an = -Math.PI + 2 * Math.PI * j / n; put(an, -22, 0); put(an, top(an), 1); if (j < n) { const q = j * 2; ix.push(q, q + 2, q + 1, q + 1, q + 2, q + 3); } }
      if (i) for (let j = 0; j < 46; j++) { const an = -Math.PI + (j + 0.6 * hash3(j, 1, 9)) * 2 * Math.PI / 46, y0 = top(an) - 1, kind = Math.floor(hash3(j, 2, 9) * 5), poly = P => { const c = P.map(([x, y]) => put(an + x / r, y0 + y, 1)); for (let q = 1; q < c.length - 1; q++) ix.push(c[0], c[q], c[q + 1]); };
        if (kind < 2) for (let q = 0; q < 5; q++) { const x = q * 2.6 - 5 + hash3(j, q, 4), y = 7 + 5 * hash3(j, q, 5); poly([[x - 1, 0], [x + 1, 0], [x + 0.9, y * 0.6], [x, y], [x - 0.9, y * 0.6]]); } // poplars
        else if (kind === 2) { poly([[-2.6, 0], [2.6, 0], [1.7, 8], [-1.7, 8]]); poly([[-2.2, 8], [2.2, 8], [0, 11]]); for (let q = 0; q < 4; q++) { const e = 0.5 + q * Math.PI / 2, c = Math.cos(e), v = Math.sin(e); poly([[0.4 * v, 8 - 0.4 * c], [7 * c + 0.7 * v, 8 + 7 * v - 0.7 * c], [7 * c - 0.7 * v, 8 + 7 * v + 0.7 * c], [-0.4 * v, 8 + 0.4 * c]]); } } // windmill
        else if (kind === 3) { poly([[-5, 0], [5, 0], [5, 5], [-5, 5]]); for (const [x, w, y] of [[-3.6, 1.2, 5], [0, 2, 7], [3.6, 1.2, 5]]) { poly([[x - w * 0.7, 4], [x + w * 0.7, 4], [x + w * 0.7, y], [x - w * 0.7, y]]); poly([[x - w * 0.7, y], [x + w * 0.7, y], [x + w * 1.15, y + w * 0.8], [x + w * 0.6, y + w * 1.6], [x, y + w * 2.8], [x - w * 0.6, y + w * 1.6], [x - w * 1.15, y + w * 0.8]]); } } // church
        else for (let q = 0; q < 3; q++) { const x = q * 6 - 6; poly([[x - 1.8, 0], [x + 1.8, 0], [x + 1.8, 2], [x - 1.8, 2]]); poly([[x - 2.6, 2], [x + 2.6, 2], [x, 5]]); } } // huts
      const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); q.setIndex(ix); const m = new THREE.Mesh(q, hillMat('#fff', a)); m.material.side = THREE.DoubleSide; m.frustumCulled = false; m.renderOrder = -9 + i; m.material.depthWrite = false; m.userData.k = k; m.userData.turn = i ? 0.00095 : 0.00055; scene.add(m); return m; });
    // blob shadows
    const sg = new THREE.PlaneGeometry(1, 1); sg.rotateX(-H); this.shA = new THREE.InstancedBufferAttribute(new Float32Array(160), 1); this.shA.setUsage(THREE.DynamicDrawUsage); sg.setAttribute('alpha', this.shA); this.sh = new THREE.InstancedMesh(sg, shadowMat(), 160); this.sh.frustumCulled = false; this.sh.renderOrder = 1; this.shN = 0; scene.add(this.sh);
    // particles
    const N = this.pN = 260, pg = new THREE.InstancedBufferGeometry(); pg.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); pg.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2)); pg.setIndex([0, 1, 2, 0, 2, 3]);
    this.pa = ['iPos', 'iCol', 'iPar'].map((k, i) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(N * (i ? 4 : 3)), i ? 4 : 3); a.setUsage(THREE.DynamicDrawUsage); pg.setAttribute(k, a); return a; }); pg.instanceCount = 0; this.pm = new THREE.Mesh(pg, particleMat()); this.pm.frustumCulled = false; this.pm.renderOrder = 5; scene.add(this.pm);
    this.ps = Array.from({ length: N }, () => ({ life: 0 })); this.pi = 0;
    for (const k in OBST) this.pool('o_' + k, OBST[k], k === 'warn' ? 6 : 14, true); for (const k in KINDS) this.pool('f_' + k, OBST[k], 14); for (const k in ITEMS) this.pool('i_' + k, ITEMS[k], k === 'cab' ? 60 : 8, true); this.pool('i_far', SCENE.cabFar, 110); this.pool('flag', SCENE.flag, 1); HOSTS.forEach((f, i) => this.pool('f_who' + (i + 1), f, 3)); this.pool('slip', slipper, 2, true); this.hosts = [];
    this.quality = 1; this.setLook(0);
  }
  pool(k, make, cap, ink) { return this.pools[k] || ((Builder.lite = k[0] === 's' || k[0] === 'f' && k !== 'flag' || k === 'i_far'), (this.pools[k] = new Pool(this, make, cap, ink, k[0] === 's')), (Builder.lite = false), this.pools[k]); }
  warm(b) { const L = PLACE[b]; for (const k of [...L.near, ...L.small, ...L.mid, ...L.far, L.over, L.post, 'gate', 'sails', 'tuft']) if (k) this.pool('s_' + k, SCENE[k], 64); }
  warmAll() { for (let i = 0; i < 6; i++) this.warm(i); }
  setLook(d) { // colours blend over the 70 metres before a gate; the afternoon grows warmer within each place
    const cur = Math.floor(d / BIOME_LEN), b = (cur + FROM.n) % 6, a = LOOK[b], n = LOOK[(b + 1) % 6], u = d % BIOME_LEN, t = smooth(BIOME_LEN - 55, BIOME_LEN + 0, u), mix = (o, k) => o.value.copy(cA.set(a[k])).lerp(cB.set(n[k]), t), num = k => a[k] + (n[k] - a[k]) * t;
    mix(U.uSky, 'sky'); mix(U.uSkyTop, 'top'); mix(U.uFog, 'fog'); mix(U.uLit, 'lit'); mix(U.uShade, 'shade'); U.uNight.value = num('night');
    U.uGA.value.set(a.grass); U.uGB.value.set(n.grass); U.uRA.value.set(a.road); U.uRB.value.set(n.road); U.uCob.value.set(a.cob, n.cob); U.uGate.value = (Math.floor(d / BIOME_LEN) + 1) * BIOME_LEN;
    const sn = b === 0 && cur > 0 && u < 12 ? cur - 1 : cur + 5 - b; U.uSnow.value.set(sn === 0 ? -200 : sn * BIOME_LEN, (sn + 1) * BIOME_LEN);
    for (const h of this.hills) h.rotation.y = d * h.userData.turn; for (const h of this.hills) h.material.uniforms.uC.value.copy(cA.set(a[h.userData.k])).lerp(cB.set(n[h.userData.k]), t);
    const wob = Math.sin(d / 190) * 0.0011 + Math.sin(d / 77) * 0.0005; U.uBend.value = this.still ? 0 : wob * smooth(20, 90, d); this.sky.material.uniforms.uSunP.value.set(0.16 - 0.1 * U.uNight.value, 0.2 + 0.1 * U.uNight.value, -1).normalize();
  }
  scenery(d) { // rebuilt every few metres from a hash of the place, so nothing is stored
    const sides = this.wide ? [-this.wide] : [-1, 1], sl = Math.floor(d / 5) + (this.wide ? 0.4 + this.wide * 0.1 : 0) + (this.tan > 0.7 ? 0.25 : 0); if (sl === this.slot) return; this.slot = sl; const tan = this.wide ? 9 : this.tan;
    const biome = z => (Math.floor(Math.max(0, z) / BIOME_LEN) + FROM.n) % 6, none = { put() {} }, S1 = k => this.pool('s_' + k, SCENE[k], 64), S0 = (k, x = 0, z = 0) => (Math.abs(x) - 3.6 > (z - d + 13) * tan + 1.6 ? none : S1(k)) /* off screen */, pick = (a, h) => a[Math.floor(h * a.length) % a.length], clear = z => { const g = Math.round(z / BIOME_LEN) * BIOME_LEN; return Math.abs(z - g) < 3.5; };
    const fr = d - 6, to = d + (this.wide ? 72 : FAR), turn = (k, s, h) => (ROAD.has(k) ? -s * (H - 0.35) : FACE.has(k) ? -s * (0.45 + h * 0.7) : h * 6);
    for (let i = Math.floor(fr / 5); i * 5 < to - 20; i++) for (const s of sides) { const z = i * 5; if (z < -8) continue; const L = PLACE[biome(z)], h = hash3(i, s, 1), h2 = hash3(i, s, 2);
      const k = L.near[Math.floor(hash3(Math.floor(i / 3), s, 3) * L.near.length)]; if (k && !clear(z)) { const f = k === 'wat' || k === 'picket'; S0(k, 4.75, z).put(s * (f ? 4.75 : 4.85 + h * 0.4), 0, -z, f ? H : FACE.has(k) ? -s * 0.6 : h * 6); }
      if (z < d + 47 && !clear(z + 2.5)) { const q = pick(L.small, h2), f = k === 'wat' || k === 'picket'; S0(q, 6.2, z + 2.5).put(s * (5.75 + h * 0.9 + (q === 'fir' ? 1.4 : 0)), 0, -z - 2.5, turn(q, s, h), (q === 'fir' ? 0.8 : 1) * (0.92 + h * 0.2)); if (!f && z < d + 28) S0('tuft', 4.6, z + 2).put(s * (4.3 + h2 * 0.5), 0, -z - 1.2 - h * 2, h * 6); } }
    for (let i = Math.floor(fr / 7); i * 7 < to - 22; i++) for (const s of sides) { const z = i * 7 + 2; if (z < -8 || clear(z)) continue; const L = PLACE[biome(z)], h = hash3(i, s, 5), k = pick(L.mid, hash3(i, s, 6)), big = ROAD.has(k); const st = k[0] === 's' && k[1] === 't' && k.length === 3; S0(k, 9.4, z).put(s * (st ? 8 : big ? 10.2 : 9 + h * 1.4), 0, -z, turn(k, s, h), k === 'fir' || k === 'birch' ? 0.95 + h * 0.35 : 1); }
    for (let i = Math.floor((fr + 5) / 9); i * 9 < to - 22; i++) for (const s of sides) for (let r = 0; r < 2; r++) { const z = i * 9 + r * 4; if (z < -8) continue; const L = PLACE[biome(z)], h = hash3(i, s, 8 + r), k = pick(L.far, hash3(i, s, 10 + r)); const x = s * (16 + r * 9 + h * 5); S0(k, x, z).put(x, 0, -z, turn(k, s, h), 1 + h * 0.3); }
    for (let i = Math.floor(fr / 24); i * 24 < to; i++) { const z = i * 24 + 12; if (z < 0 || clear(z)) continue; const L = PLACE[biome(z)]; if (L.over) S1(L.over).put(0, 0, -z, 0, 1.28); if (L.post) S1(L.post).put((i % 2 ? 1 : -1) * 7.4, 0, -z, i); }
    for (let g = Math.max(1, Math.ceil(fr / BIOME_LEN)); g * BIOME_LEN < to; g++) S1('gate').put(0, 0, -g * BIOME_LEN);
    for (const k in this.pools) if (k[0] === 's' && k !== 's_sails') this.pools[k].end();
    this.mills = []; for (let i = Math.floor((fr + 5) / 9); i * 9 < to - 22; i++) for (const s of sides) for (let r = 0; r < 2; r++) { const z = i * 9 + r * 4; if (z < -8) continue; const h = hash3(i, s, 8 + r), k = pick(PLACE[biome(z)].far, hash3(i, s, 10 + r)); if (k === 'mill') { const a = turn(k, s, h), sc = 1 + h * 0.3; this.mills.push([s * (16 + r * 9 + h * 5) + Math.sin(a) * 1.65 * sc, 4.2 * sc, -z + Math.cos(a) * 1.65 * sc, a, sc, h]); } }
  }
  shadow(x, z, w, l, a = 0.36, y = 0) { if (this.shN >= 160) return; M.compose(P.set(x, 0.015 + y, z), Q.identity(), S.set(w, 1, l)); M.toArray(this.sh.instanceMatrix.array, this.shN * 16); this.shA.array[this.shN++] = a; }
  // Puts everything of the simulation on the road. d is the smoothed distance.
  things(sim, d, dt, best) {
    const t = this.t, pl = this.pools, inkD = this.quality < 1 ? 20 : 28; let near = {};
    for (let pass = 0; pass < 2; pass++) for (const o of sim.obs) { // near ones first, so only they get the ink line
      if (o.gone) continue; const K = KINDS[o.kind], c = Sim.at(o, d); if ((this.stage && c - K.len / 2 < d + 8) || (this.close && c - K.len / 2 < d + 0.8)) continue; if (c - K.len / 2 > d + FAR || c + K.len / 2 < d - 7) continue; const isN = c - K.len / 2 < d + inkD; if (isN !== (pass === 0)) continue;
      const p = pl[(isN ? 'o_' : 'f_') + o.kind], x = Sim.ox(o, d); let y = 0, ry = 0, rx = 0, rz = 0; const w = c * 1.3;
      if (o.kind === 'bike') { ry = 0.1 * Math.sin(w); rz = 0.09 * Math.sin(w + 1); } else if (o.kind === 'tractor') { y = 0.035 * Math.abs(Math.sin(t * 22)); rz = 0.012 * Math.sin(t * 25); } else if (o.kind === 'bale') { y = 0.94; rx = -(o.D - d) * 0.9; } else if (o.kind === 'geese') { y = 0.05 * Math.abs(Math.sin(t * 7 + o.id)); rz = 0.07 * Math.sin(t * 7 + o.id); } else if (o.kind === 'outhouse') { const q = smooth(24, 13, c - d); rz = 0.025 * Math.sin(t * 38) * q; pl.o_door.put(x - 0.43, 0, -c + 0.6, -2.0 * q * (1 + 0.1 * Math.sin(t * 9))); } else if (o.kind === 'line' || o.kind === 'garland') rx = 0;
      const gone = K.y1 > 1.2 ? smooth(0.5, 2.6, d - c - K.len / 2) : 0; if (gone >= 1) continue; p.put(x, y - gone * 3.2, -c, ry, 1, rx, rz); if (isN) near[o.kind] = (near[o.kind] || 0) + 1;
      this.shadow(x, -c - 0.1, K.hw * 2.5, K.len + 0.75, o.kind === 'line' || o.kind === 'garland' || o.kind === 'ladder' ? 0.2 : 0.36);
      if (K.k) { const e = (c - d) / (sim.v * (1 + K.k)); if (e < 2.1 && e > 0.25) pl.o_warn.put(x, (o.kind === 'bale' ? 2.4 : o.kind === 'bike' ? 2.4 : 3.2) + 0.12 * Math.sin(t * 14), -c + 0.3, 0, 1.15 + 0.2 * Math.sin(t * 14)); if (K.roll && c - d < 45) { const tx = Sim.ox(o, c - (c - d) * 0); this.shadow(tx + (o.side * -K.roll) * (c - d) * 0.5, -c + 2.5, 1.2, 2, 0.16); } }
    }
    for (const k in KINDS) pl['f_' + k].end(); for (const k in OBST) pl['o_' + k].end(k === 'door' || k === 'warn' ? undefined : near[k] || 0);
    let cn = 0, ln = 0; for (const i of sim.items) { if (i.got || i.d > d + 80 || i.d < d - (this.close ? -0.5 : 6) || (this.stage && i.d < d + 6)) continue; const b = 0.07 * Math.sin(t * 5 + i.d * 0.6), r = t * 2.6 + i.d * 0.25; if (i.type === 'cab') { if (i.d < d + 12 && cn < 60) { pl.i_cab.put(i.x, i.y + b, -i.d, r, 1.12); cn++; } else pl.i_far.put(i.x, i.y + b, -i.d, r, 1.12); if (i.y < 1.2) this.shadow(i.x, -i.d, 0.55, 0.45, 0.25); } else if (i.type === 'gold') { if (i.who && !i.seen) { i.seen = 1; this.hosts.push(i.host = { x: i.x, d: i.d, who: i.who }); } pl.i_gold.put(i.x, i.y + (i.who ? 0.22 : b), -i.d, r, 1.55); if (Math.random() < dt * 9 && i.d < d + 40) this.spark(i.x, i.y + 0.2, -i.d, '#fff2a0'); } else if (i.type === 'letter') { pl['i_l' + (sim.letters + ln++) % 4].put(i.x, i.y + 0.25 + b * 2, -i.d, 0.5 * Math.sin(t * 2.4 + i.d), 1.35); this.shadow(i.x, -i.d, 1, 0.8, 0.3); if (Math.random() < dt * 14 && i.d < d + 45) this.spark(i.x, i.y + 0.3, -i.d, '#fff2a0'); } else { pl['i_' + i.kind].put(i.x, i.y + 0.35 + b * 2, -i.d, t * 1.9, 1.75); this.shadow(i.x, -i.d, 1, 0.8, 0.3); if (Math.random() < dt * 14 && i.d < d + 45) this.spark(i.x, i.y + 0.4, -i.d, '#ffffff'); } }
    for (const k in ITEMS) pl['i_' + k].end(); pl.i_far.end();
    this.hosts = this.hosts.filter(h => h.d > d - 7); for (const h of this.hosts) { if (h.d > d + FAR || (this.stage && h.d < d + 8)) continue; const s = Math.sign(h.x), hop = h.done ? Math.abs(Math.sin(t * 9)) * 0.18 : 0.03 * Math.sin(t * 5); pl['f_who' + h.who].put(h.x + s * 1.38, hop, -h.d, -s * H); this.shadow(h.x + s * 1.38, -h.d, 1, 0.9, 0.3); } for (let i = 1; i < 5; i++) pl['f_who' + i].end(); pl.slip.end();
    if (best > 60 && best > d - 6 && best < d + FAR) pl.flag.put(0, 0, -best); pl.flag.end();
    if (this.mills) { const q = pl.s_sails; if (q) { for (const m of this.mills) q.put(m[0], m[1], m[2], m[3], m[4], 0, t * 1.1 + m[5] * 6); q.end(); } }
  }
  // -------------------------------------------------------------- particles, positions in road space
  emit(o) { const p = this.ps[this.pi]; this.pi = (this.pi + 1) % this.pN; Object.assign(p, { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, g: 0, life: 0.5, max: 0, s: 0.2, s2: 0, r: 0, vr: 0, st: 1, k: 0, c: '#fff', a: 1 }, o); p.max = p.life; cA.set(p.c); p.cr = cA.r; p.cg = cA.g; p.cb = cA.b; }
  spark(x, y, z, c) { const a = Math.random() * 6.3; this.emit({ x: x + Math.cos(a) * 0.35, y: y + Math.sin(a) * 0.35, z, vy: 0.5, life: 0.45, s: 0.12, k: 2, c, vr: 3 }); }
  burst(x, y, z, n, cols, o = {}) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, e = Math.random(), v = (o.v || 3.5) * (0.5 + Math.random() * 0.7); this.emit({ x, y, z, vx: Math.cos(a) * v, vy: (0.4 + e) * v * 0.9, vz: Math.sin(a) * v * 0.5 - (o.fwd || 0), g: o.g === undefined ? 11 : o.g, life: (o.life || 0.6) * (0.7 + Math.random() * 0.6), s: (o.s || 0.13) * (0.7 + Math.random() * 0.7), r: Math.random() * 6, vr: (Math.random() - 0.5) * 14, k: o.k === undefined ? 1 : o.k, c: cols[i % cols.length] }); } }
  dust(x, y, z, n, c, v = 1.3) { for (let i = 0; i < n; i++) this.emit({ x: x + (Math.random() - 0.5) * 0.5, y: y + 0.06, z: z + (Math.random() - 0.5) * 0.3, vx: (Math.random() - 0.5) * v * 2, vy: 0.4 + Math.random() * v, vz: Math.random() * v, life: 0.25 + Math.random() * 0.2, s: 0.06 + Math.random() * 0.06, s2: 0.15, c, a: 0.6 }); }
  update(dt, d, camZ) {
    this.t += dt; U.uTime.value = this.t % 600; U.uDist.value = 0; let n = 0; const [A, B, C] = this.pa.map(a => a.array);
    for (const p of this.ps) { if (p.life <= 0) continue; p.life -= dt; if (p.life <= 0) continue; p.vy -= p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.y < 0.04 && p.g) { p.y = 0.04; p.vy *= -0.35; p.vx *= 0.6; } p.r += p.vr * dt; const u = p.life / p.max; if (p.z > camZ) continue; A[n * 3] = p.x; A[n * 3 + 1] = p.y; A[n * 3 + 2] = p.z; B[n * 4] = p.cr; B[n * 4 + 1] = p.cg; B[n * 4 + 2] = p.cb; B[n * 4 + 3] = p.a * Math.min(1, u * 2.5); C[n * 4] = p.s2 ? p.s2 + (p.s - p.s2) * u : p.s * Math.min(1, u * 3); C[n * 4 + 1] = p.r; C[n * 4 + 2] = p.st; C[n * 4 + 3] = p.k; n++; }
    this.pm.geometry.instanceCount = n; this.pm.visible = n > 0; for (const a of this.pa) { a.clearUpdateRanges(); a.addUpdateRange(0, n * a.itemSize); a.needsUpdate = true; }
  }
  weather(dt, d, x, amb) { // petals, seeds, fireflies, snow
    this.wt = (this.wt || 0) + dt * amb * [7, 7, 6, 4, 14, 42][(Math.floor(d / BIOME_LEN) + FROM.n) % 6]; const b = (Math.floor(d / BIOME_LEN) + FROM.n) % 6; while (this.wt > 1) { this.wt--; const z = -d - 4 - Math.random() * 34, X = x + (Math.random() - 0.5) * 20, y = 0.6 + Math.random() * 6; if (b === 5) this.emit({ x: X, y: y + 2, z, vy: -1.7, vx: -0.5 + Math.random(), life: 2.2, s: 0.05 + Math.random() * 0.05, c: '#ffffff' }); else if (b === 4) this.emit({ x: X, y: y * 0.6, z, vy: 0.35, vx: Math.random() - 0.5, life: 1.6, s: 0.075, c: '#f6ff8a', k: 0 }); else this.emit({ x: X, y: y + 1, z, vy: -0.7, vx: 0.8, vr: 2, r: Math.random() * 6, life: 2, s: 0.1, k: 1, c: [['#ffc4dc', '#ffffff'], ['#ffc4dc', '#c4f07a'], ['#ffd23a', '#fff0a0'], ['#ff8a5a', '#ffd23a']][b][Math.random() * 2 | 0] }); }
  }
  flush() { this.sh.count = this.shN; this.sh.visible = this.shN > 0; this.sh.instanceMatrix.needsUpdate = true; this.shA.needsUpdate = true; this.shN = 0; }
}
