// Builds one vertex-coloured mesh out of primitives. Every prop in the game is a single draw call.
import * as THREE from '../vendor/three.module.min.js';
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Eu = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3(), V = new THREE.Vector3(), N3 = new THREE.Matrix3();
const cache = new Map();
const memo = (k, f) => { let g = cache.get(k); if (!g) cache.set(k, g = f()); return g; };
export const rgb = h => { if (Array.isArray(h)) return h; if (h.length === 4) h = '#' + h[1] + h[1] + h[2] + h[2] + h[3] + h[3]; const n = typeof h === 'string' ? parseInt(h.slice(1), 16) : h; return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; };
export const mixc = (a, b, t) => { a = rgb(a); b = rgb(b); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; };

function bevelBox(w, h, d, r) { // rounded corners, 108 triangles
  const g = new THREE.BoxGeometry(1, 1, 1, 3, 3, 3), p = g.attributes.position, n = g.attributes.normal;
  r = Math.min(r, w / 2.01, h / 2.01, d / 2.01);
  const H = [w / 2, h / 2, d / 2], a = [0, 0, 0], c = [0, 0, 0];
  for (let i = 0; i < p.count; i++) {
    for (let k = 0; k < 3; k++) { const u = p.array[i * 3 + k]; a[k] = Math.abs(u) > 0.4 ? Math.sign(u) * H[k] : Math.sign(u) * (H[k] - r); c[k] = Math.max(-H[k] + r, Math.min(H[k] - r, a[k])); }
    const dx = a[0] - c[0], dy = a[1] - c[1], dz = a[2] - c[2], l = Math.hypot(dx, dy, dz) || 1;
    p.setXYZ(i, c[0] + dx / l * r, c[1] + dy / l * r, c[2] + dz / l * r); n.setXYZ(i, dx / l, dy / l, dz / l);
  }
  return g;
}
export class Builder {
  static lite = false; // scenery: plain boxes and fewer segments
  constructor() { this.lite = Builder.lite; this.p = []; this.n = []; this.c = []; this.f = []; this.i = []; this.sk = []; this.sw = []; this.skinned = false; this.stack = []; this.base = new THREE.Matrix4(); }
  push(p = [0, 0, 0], r = [0, 0, 0], s = 1) { this.stack.push(this.base.clone()); this.base.multiply(mat(p, r, s)); return this; }
  pop() { this.base = this.stack.pop(); return this; }
  add(g, col, o = {}) {
    const m = M.copy(this.base).multiply(mat(o.p, o.r, o.s)), at = this.p.length / 3, pos = g.attributes.position, nor = g.attributes.normal;
    N3.getNormalMatrix(m);
    g.computeBoundingBox(); const y0 = g.boundingBox.min.y, yh = (g.boundingBox.max.y - y0) || 1;
    const c0 = rgb(col), c1 = o.top ? rgb(o.top) : null, ao = o.ao === undefined ? 0.16 : o.ao, flip = m.determinant() < 0;
    for (let i = 0; i < pos.count; i++) {
      V.fromBufferAttribute(pos, i); const ly = (V.y - y0) / yh, lx = V.x, lyy = V.y, lz = V.z; V.applyMatrix4(m); this.p.push(V.x, V.y, V.z);
      const wx = V.x, wy = V.y, wz = V.z;
      V.fromBufferAttribute(nor, i).applyMatrix3(N3).normalize(); this.n.push(V.x, V.y, V.z);
      let c = o.paint ? rgb(o.paint(wx, wy, wz, lx, lyy, lz) || c0) : c1 ? mixc(c0, c1, ly) : c0; const k = 1 - ao * (1 - ly);
      this.c.push(c[0] * k, c[1] * k, c[2] * k);
      this.f.push(o.glow || 0, (o.sway || 0) * (o.swayAll ? 1 : Math.max(0, o.swayUp !== undefined ? wy * o.swayUp : ly)));
      if (o.bone !== undefined) {
        this.skinned = true; const b = typeof o.bone === 'function' ? o.bone(wx, wy, wz) : [o.bone, 0, 0];
        this.sk.push(b[0], b[1], 0, 0); this.sw.push(1 - b[2], b[2], 0, 0);
      }
    }
    const ix = g.index ? g.index.array : null, cnt = ix ? ix.length : pos.count;
    for (let i = 0; i < cnt; i += 3) { const a = ix ? ix[i] : i, b = ix ? ix[i + 1] : i + 1, c = ix ? ix[i + 2] : i + 2; flip ? this.i.push(at + a, at + c, at + b) : this.i.push(at + a, at + b, at + c); }
    return this;
  }
  box(w, h, d, c, o) { return this.add(memo(`b${w},${h},${d}`, () => new THREE.BoxGeometry(w, h, d)), c, o); }
  rbox(w, h, d, c, o = {}) { if (this.lite) return this.box(w, h, d, c, o); const r = o.bev || 0.06; return this.add(memo(`r${w},${h},${d},${r}`, () => bevelBox(w, h, d, r)), c, o); }
  ball(r, c, o = {}) { let a = o.seg || 12, b = o.rows || Math.max(5, Math.round(a * 0.66)); if (this.mid) { a = Math.max(6, Math.round(a * 0.8)); b = Math.max(4, Math.round(b * 0.8)); } if (this.lite) { a = Math.max(5, Math.round(a * 0.72)); b = Math.max(3, Math.round(b * 0.66)); } return this.add(memo(`s${r},${a},${b}`, () => new THREE.SphereGeometry(r, a, b)), c, o); }
  half(r, c, o = {}) { const a = o.seg || 12; return this.add(memo(`h${r},${a}`, () => new THREE.SphereGeometry(r, a, 5, 0, Math.PI * 2, 0, Math.PI / 2)), c, o); }
  ico(r, c, o = {}) { return this.add(memo(`i${r},${o.det || 0}`, () => new THREE.IcosahedronGeometry(r, o.det || 0)), c, o); }
  cyl(r1, r2, h, c, o = {}) { const a = this.lite ? Math.max(4, Math.round((o.seg || 10) * 0.75)) : o.seg || 10; return this.add(memo(`c${r1},${r2},${h},${a},${!!o.open}`, () => new THREE.CylinderGeometry(r1, r2, h, a, o.hs || 1, !!o.open)), c, o); }
  cone(r, h, c, o = {}) { return this.cyl(0.001, r, h, c, o); }
  cap(r, h, c, o = {}) { const a = this.lite ? Math.max(5, Math.round((o.seg || 10) * 0.7)) : this.mid ? Math.round((o.seg || 10) * 0.8) : o.seg || 10, k = this.lite && r < 0.15 ? 1 : this.lite || this.mid ? 2 : 3; return this.add(memo(`k${r},${h},${a},${k}`, () => new THREE.CapsuleGeometry(r, h, k, a)), c, o); }
  tor(R, r, c, o = {}) { const a = Math.round((o.seg || 14) * (this.lite ? 0.7 : this.mid ? 0.8 : 1)), b = this.lite ? 4 : this.mid ? Math.min(5, o.tube || 5) : o.tube || 6, arc = o.arc || Math.PI * 2; return this.add(memo(`t${R},${r},${a},${b},${arc}`, () => new THREE.TorusGeometry(R, r, b, a, arc)), c, o); }
  lathe(pts, c, o = {}) { const a = Math.round((o.seg || 12) * (this.lite ? 0.65 : 1)); return this.add(memo('l' + pts.join() + a, () => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), a)), c, o); }
  tube(pts, r0, r1, c, o = {}) { // tapered bent tube: horns, branches, handles
    const seg = this.lite ? 5 : o.seg || 7, n = (pts.length - 1) * (this.lite ? 2 : 3), cu = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)));
    const g = new THREE.TubeGeometry(cu, n, 1, seg, false), p = g.attributes.position, q = new THREE.Vector3();
    for (let i = 0; i <= n; i++) { cu.getPointAt(i / n, q); const r = r0 + (r1 - r0) * i / n; for (let j = 0; j <= seg; j++) { const k = i * (seg + 1) + j; p.setXYZ(k, q.x + (p.getX(k) - q.x) * r, q.y + (p.getY(k) - q.y) * r, q.z + (p.getZ(k) - q.z) * r); } }
    return this.add(g, c, o);
  }
  build(outline) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setAttribute('fx', new THREE.Float32BufferAttribute(this.f, 2));
    if (this.skinned) { g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(this.sk, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(this.sw, 4)); }
    g.setIndex(this.i);
    if (outline) { // normals averaged by position, so the ink line has no gaps at corners
      const m = new Map(), out = new Float32Array(this.p.length), key = i => Math.round(this.p[i] * 500) + ',' + Math.round(this.p[i + 1] * 500) + ',' + Math.round(this.p[i + 2] * 500);
      for (let i = 0; i < this.p.length; i += 3) { const k = key(i); let v = m.get(k); if (!v) m.set(k, v = [0, 0, 0]); v[0] += this.n[i]; v[1] += this.n[i + 1]; v[2] += this.n[i + 2]; }
      for (let i = 0; i < this.p.length; i += 3) { const v = m.get(key(i)), l = Math.hypot(v[0], v[1], v[2]) || 1; out[i] = v[0] / l; out[i + 1] = v[1] / l; out[i + 2] = v[2] / l; }
      g.setAttribute('onormal', new THREE.Float32BufferAttribute(out, 3));
    }
    return g;
  }
}
function mat(p, r, s) {
  P.set(...(p || [0, 0, 0])); Q.setFromEuler(Eu.set(...(r || [0, 0, 0]))); s = s === undefined ? 1 : s; Array.isArray(s) ? S.set(...s) : S.set(s, s, s);
  return new THREE.Matrix4().compose(P, Q, S);
}
