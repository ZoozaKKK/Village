/* The market on canvas: who stands where, what flies, dust, coins, tags. Knows the rules only through SG.market; decides nothing. */
(function () {
  'use strict';
  const SG = window.SG = window.SG || {}, M = SG.market, INK = '#3a1d0c', TAU = Math.PI * 2;
  const pic = name => (SG.img && SG.img[name]) || 'assets/images/' + name + '.webp';
  // width of the picture on the market and the middle of the head inside it (picture is 600 wide)
  const HEAD = { farmer: [118, 285, 230], s24: [114, 300, 240], s31: [110, 320, 250], s33: [118, 268, 235], s34: [114, 296, 262], s42: [118, 285, 235], s43: [116, 290, 240], seer: [120, 300, 215], tourist: [100, 300, 285], olesia: [116, 312, 250], postman: [116, 272, 250], rich: [116, 285, 250], colonel: [116, 290, 240], edik: [130, 305, 205], khrystia: [124, 300, 200], mayor: [132, 300, 200], goat: [126, 300, 345] };
  const LOW = 60; // people are cut this far under the middle of the head: the counter hides the rest
  let bg, bc, cv, c, k = 1, ox = 0, oy = 0, W = 390, H = 760, dpr = 1, calm = false, sprites = {}, waiting = {}, wear = () => ({ svg: '', pics: [] }), props = {}, front = [], posts = [];
  const imgs = {}, bits = [], pops = [], rings = [], trail = [];
  let dusk = null, shownNight = -1, top = 60, shake = 0, flash = 0, flashColor = '#fff', night = 0, clock = 0, zoom = 0, zx = 195, zy = 300;
  const rnd = (a, b) => a + Math.random() * (b - a), clamp = M.clamp;
  function load(name) {
    if (imgs[name]) return imgs[name].ready; const i = new Image(); i.decoding = 'async';
    const rec = imgs[name] = { i, ok: false }; rec.ready = new Promise(done => { i.onload = () => { rec.ok = true; done(true); }; i.onerror = () => { delete imgs[name]; done(false); }; }); i.src = pic(name); return rec.ready;
  }
  const svgImage = (body, x, y, w, h) => new Promise(done => { const i = new Image(); i.onload = () => done(i); i.onerror = () => done(null); i.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="' + w + '" height="' + h + '" viewBox="' + [x, y, w, h].join(' ') + '">' + body + '</svg>'); });
  const canvas = (w, h) => { const q = document.createElement('canvas'); q.width = Math.max(1, Math.ceil(w)); q.height = Math.max(1, Math.ceil(h)); return q; };

  /* ---------- pictures prepared once for this screen size ---------- */
  function build(key, make) { if (sprites[key]) return sprites[key]; if (!waiting[key]) { waiting[key] = 1; const at = k * dpr; make(at).then(s => { delete waiting[key]; if (s && at === k * dpr) sprites[key] = s; }); } return null; }
  function person(who, face) {
    return build('p:' + (face || who), async z => {
      const file = face || who; if (!await load(file)) return null; const i = imgs[file].i, q = HEAD[who], u = q[0] / 600, up = 60, side = 22, low = LOW, h = up + q[2] * u + low, w = q[0] + side * 2, s = canvas(w * z, h * z), g = s.getContext('2d'); g.scale(z, z);
      const top = up, cut = Math.min(i.naturalHeight, q[2] + low / u); g.drawImage(i, 0, 0, 600, cut, side, top, q[0], cut * u);
      if (SG.outfits.PROPS[who]) { const p = props[who] || (props[who] = svgImage(SG.outfits.PROPS[who], -150, -220, 900, 960)), v = await p; if (v) { g.save(); g.beginPath(); g.rect(0, 0, w, h); g.clip(); g.drawImage(v, side - 150 * u, top - 220 * u, 900 * u, 960 * u); g.restore(); } }
      return { s, w, h, cx: side + q[1] * u, cy: top + q[2] * u };
    });
  }
  function item(id, size) { return build('i:' + id + size, async z => { const n = id === 'parcel' ? null : 'item_' + id; const s = canvas((size + 8) * z, (size + 8) * z), g = s.getContext('2d'); g.scale(z, z); if (!n) { parcel(g, (size + 8) / 2, (size + 8) / 2, size * 0.8); return { s, w: size + 8 }; } if (!await load(n)) return null; const i = imgs[n].i, f = size / Math.max(i.naturalWidth, i.naturalHeight), a = i.naturalWidth * f, b = i.naturalHeight * f; g.drawImage(i, 4 + (size - a) / 2, 4 + (size - b) / 2, a, b); return { s, w: size + 8 }; }); }
  function parcel(g, x, y, s) { g.save(); g.translate(x, y); g.lineWidth = 3; g.strokeStyle = INK; g.fillStyle = '#d39a55'; box(g, -s / 2, -s * 0.4, s, s * 0.8, 4); g.fill(); g.stroke(); g.fillStyle = '#cf2f25'; g.fillRect(-3, -s * 0.4, 6, s * 0.8); g.fillRect(-s / 2, -3, s, 6); g.restore(); }
  // Grandpa with whatever he wears today
  function grandpa(size) {
    const o = wear(); return build('g:' + o.key + size, async z => {
      if (!await load('grandpa')) return null; const i = imgs.grandpa.i, u = size / 600, w = 960 * u, h = 960 * u, s = canvas(w * z, h * z), g = s.getContext('2d'); g.scale(z, z); g.save(); g.translate(180 * u + size, 0); g.scale(-1, 1); g.drawImage(i, 0, 230 * u, size, i.naturalHeight * u); g.restore();
      if (o.svg) { const v = await svgImage(o.svg, -150, -220, 900, 960); if (v) g.drawImage(v, 30 * u, 10 * u, 900 * u, 960 * u); }
      for (const p of o.pics) if (await load(p[0])) { const q = imgs[p[0]].i, f = Math.min(p[3] / q.naturalWidth, p[4] / q.naturalHeight); g.drawImage(q, (180 + p[1] + (p[3] - q.naturalWidth * f) / 2) * u, (230 + p[2] + (p[4] - q.naturalHeight * f) / 2) * u, q.naturalWidth * f * u, q.naturalHeight * f * u); }
      return { s, w, h, cx: (180 + 300) * u, cy: (230 + 250) * u };
    });
  }
  function box(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }

  /* ---------- the still picture: sky, village, square, poles, counters ---------- */
  const CLOTH = [['#2f8fe0', '#fff'], ['#ffc72c', '#fff'], ['#e0302c', '#fff']];
  function strip(r) { // a counter with a scalloped cloth, drawn over the people of the row
    const w = 372, h = 46, s = canvas((w + 12) * k * dpr, h * k * dpr), g = s.getContext('2d'); g.scale(k * dpr, k * dpr); g.translate(6, 0); g.lineWidth = 3; g.strokeStyle = INK; const n = 12, d = w / n, pal = CLOTH[r];
    g.fillStyle = '#2b140844'; g.fillRect(0, 14, w, 24); for (let i = 0; i < n; i++) { g.beginPath(); g.moveTo(i * d, 11); g.lineTo(i * d, 25); g.arc((i + 0.5) * d, 25, d / 2, Math.PI, 0, true); g.lineTo((i + 1) * d, 11); g.closePath(); g.fillStyle = pal[i % 2]; g.fill(); g.lineWidth = 2.4; g.stroke(); }
    g.fillStyle = '#ffffff30'; g.fillRect(0, 14, w, 4); const wood = g.createLinearGradient(0, 0, 0, 14); wood.addColorStop(0, '#e2a05a'); wood.addColorStop(1, '#a9632c'); g.fillStyle = wood; box(g, -4, 1.5, w + 8, 13, 5); g.fill(); g.lineWidth = 3; g.stroke(); g.strokeStyle = '#7d421d88'; g.lineWidth = 1.5; for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(18 + i * 76, 8); g.lineTo(58 + i * 76, 8 + (i % 2)); g.stroke(); }
    return { s, w: w + 12, h };
  }
  function post(i) { // a side pole: everything bounces from it, people pass behind it
    const w = 40, h = 540, s = canvas(w * k * dpr, h * k * dpr), g = s.getContext('2d'), x = 20; g.scale(k * dpr, k * dpr); g.translate(0, -44); g.fillStyle = '#2b140833'; g.beginPath(); g.ellipse(x, 566, 18, 5, 0, 0, TAU); g.fill(); const p = g.createLinearGradient(x - 7, 0, x + 7, 0); p.addColorStop(0, '#d08a45'); p.addColorStop(1, '#8a4c1e'); g.fillStyle = p; g.strokeStyle = INK; g.lineWidth = 3; box(g, x - 6.5, top + 2, 13, 564 - top, 5); g.fill(); g.stroke(); g.fillStyle = i ? '#ffd23f' : '#2f8fe0'; for (let y = top + 32; y < 540; y += 60) { g.beginPath(); g.moveTo(x - 5, y); g.lineTo(x + 5, y - 8); g.lineTo(x + 5, y + 4); g.lineTo(x - 5, y + 12); g.fill(); } g.beginPath(); g.arc(x, top, 9, 0, TAU); g.fillStyle = '#e23b32'; g.fill(); g.stroke(); return { s, w, h };
  }
  function still() {
    top = Math.max(60, (108 - oy) / k); // poles and flags hang under the price steps
    const g = bc; g.setTransform(dpr, 0, 0, dpr, 0, 0); const sky = g.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, '#1e96f5'); sky.addColorStop(0.55, '#8fd6ff'); g.fillStyle = sky; g.fillRect(0, 0, W, H);
    const m = imgs.market && imgs.market.ok ? imgs.market.i : null, line = oy + 566 * k; // where the grass begins
    if (m) { const h = Math.max(650 * k, W / 2.297), w = h * 2.297, x = clamp(W / 2 - w * 0.47, W - w, 0), y = line - h * 0.8; const t = g.createLinearGradient(0, 0, 0, Math.max(1, y + 40)); t.addColorStop(0, '#1b8df2'); t.addColorStop(1, '#46adff'); g.fillStyle = t; g.fillRect(0, 0, W, Math.max(0, y + 2));
      const soft = canvas(w / 2.2, h / 2.2), q = soft.getContext('2d'); q.drawImage(m, 0, 0, soft.width, soft.height); g.imageSmoothingQuality = 'high'; g.drawImage(soft, x, y, w, h); g.fillStyle = '#8bc53a'; g.fillRect(0, y + h - 1, W, Math.max(0, H - y - h + 1)); }
    // rays and a light veil: the village steps back, the people step forward
    g.save(); g.translate(W / 2, oy + 330 * k); const R = Math.max(W, H); for (let i = 0; i < 16; i++) { g.rotate(TAU / 16); g.beginPath(); g.moveTo(0, 0); g.lineTo(-R * 0.09, -R); g.lineTo(R * 0.09, -R); g.fillStyle = '#fff7c81f'; g.fill(); } g.restore();
    const veil = g.createLinearGradient(0, oy + 90 * k, 0, oy + 540 * k); veil.addColorStop(0, '#fff8d800'); veil.addColorStop(0.3, '#fff8d84d'); veil.addColorStop(0.9, '#fff8d84d'); veil.addColorStop(1, '#fff8d800'); g.fillStyle = veil; g.fillRect(0, oy + 90 * k, W, 450 * k);
    g.save(); g.translate(ox, oy); g.scale(k, k);
    // the square: warm sand with a worn circle under the sling
    const sand = g.createLinearGradient(0, 520, 0, 760); sand.addColorStop(0, '#f3cf86'); sand.addColorStop(1, '#d9a457'); g.fillStyle = sand; g.beginPath(); const L = -ox / k - 5, Q = (W - ox) / k + 5; g.moveTo(L, 552); g.quadraticCurveTo(195, 520, Q, 552); g.lineTo(Q, 1200); g.lineTo(L, 1200); g.fill(); g.lineWidth = 3; g.strokeStyle = '#b97f3a'; g.stroke();
    g.fillStyle = '#e9bd70'; g.beginPath(); g.ellipse(195, 636, 120, 22, 0, 0, TAU); g.fill(); g.fillStyle = '#c98f45'; [[62, 668, 7], [330, 664, 9], [118, 650, 4], [284, 652, 5], [22, 612, 5], [372, 606, 6]].forEach(p => { g.beginPath(); g.ellipse(p[0], p[1], p[2], p[2] * 0.45, 0, 0, TAU); g.fill(); });
    const flags = ['#e23b32', '#ffd23f', '#2f8fe0', '#8a4fd8', '#22a06b']; g.lineWidth = 2.4; g.strokeStyle = INK; g.beginPath(); const fy = top + 6; g.moveTo(8, fy); g.quadraticCurveTo(195, fy + 52, 382, fy); g.stroke(); for (let i = 1; i < 14; i++) { const t = i / 14, x = 8 + 374 * t, y = fy + 104 * t * (1 - t); g.beginPath(); g.moveTo(x - 8, y); g.lineTo(x + 8, y); g.lineTo(x, y + 17); g.closePath(); g.fillStyle = flags[i % 5]; g.fill(); g.lineWidth = 1.8; g.stroke(); }
    const plank = g.createLinearGradient(0, 252, 0, 548); plank.addColorStop(0, '#fff0c4'); plank.addColorStop(1, '#ffcf75'); g.fillStyle = plank; g.fillRect(10, 254, 370, 296); g.strokeStyle = '#e3a94a88'; g.lineWidth = 2; for (let x = 47; x < 380; x += 37) { g.beginPath(); g.moveTo(x, 254); g.lineTo(x, 548); g.stroke(); } g.fillStyle = '#d99a4a88'; for (let i = 0; i < 16; i++) { g.beginPath(); g.arc(24 + (i * 83) % 350, 296 + (i * 61) % 236, 2.6, 0, TAU); g.fill(); } g.strokeStyle = INK; g.lineWidth = 3; g.beginPath(); g.moveTo(10, 550); g.lineTo(380, 550); g.stroke(); g.restore(); front = [0, 1, 2].map(strip); posts = [0, 1].map(post);
  }
  function resize(w, h) {
    W = w; H = h; dpr = Math.min(2, window.devicePixelRatio || 1); const foot = 62, head = 40; k = Math.min(W / 390, (H - foot - head) / 652); ox = (W - 390 * k) / 2; const spare = Math.max(0, H - foot - head - 652 * k); oy = head + spare * 0.62;
    [bg, cv].forEach(q => { q.width = Math.round(W * dpr); q.height = Math.round(H * dpr); }); sprites = {}; waiting = {}; still();
  }

  /* ---------- effects ---------- */
  function dust(x, y, n, color) { for (let i = 0; i < (calm ? Math.min(3, n) : n); i++) bits.push({ t: 0, d: rnd(0.35, 0.8), x, y, vx: rnd(-130, 130), vy: rnd(-150, -20), g: 260, r: rnd(4, 10), kind: 0, c: color || '#f0d9a8' }); }
  function coins(x, y, n) { for (let i = 0; i < (calm ? Math.min(4, n) : n); i++) bits.push({ t: -i * 0.022, d: rnd(0.75, 1.05), x, y, vx: rnd(-170, 170), vy: rnd(-330, -120), g: 700, r: rnd(8, 12), kind: 1, a: rnd(0, 6), home: 1 }); }
  function confetti(n) { if (calm) return; const col = ['#e23b32', '#ffd23f', '#2f8fe0', '#22a06b', '#ff6fae', '#fff6e2']; for (let i = 0; i < n; i++) bits.push({ t: -rnd(0, 0.3), d: rnd(1.4, 2.4), x: rnd(0, 390), y: rnd(-40, 40), vx: rnd(-50, 50), vy: rnd(60, 180), g: 90, r: rnd(4, 7), kind: 2, a: rnd(0, 6), c: col[i % 6] }); }
  function star(x, y, n) { for (let i = 0; i < (calm ? 3 : n); i++) { const a = rnd(0, TAU), v = rnd(70, 210); bits.push({ t: 0, d: rnd(0.35, 0.65), x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 0, r: rnd(5, 9), kind: 3, a, c: '#ffe14d' }); } }
  function pop(text, x, y, color, size) { pops.push({ text, x: clamp(x, 70, 320), y: clamp(y, 60, 600), t: 0, c: color || '#ffd23f', s: size || 30 }); if (pops.length > 5) pops.shift(); }
  // Words have one place, the empty sky above the first row: never on a face and never on each other.
  function say(text, color, size, tilt, side) { for (let i = pops.length; i--;) if (pops[i].sky) pops.splice(i, 1); pops.push({ text, x: side || 195, y: Math.max(132, top + 62), t: 0, c: color || '#ffd23f', s: size || 28, sky: 1, tilt: calm ? 0 : tilt || 0 }); }
  function ring(x, y, color) { rings.push({ x, y, t: 0, c: color || '#fff' }); }

  /* ---------- drawing a frame ---------- */
  const min = n => Math.max(n, 14 / k);
  function text(t, x, y, size, fill, line, align, font) { c.font = (font || '400 ') + size + 'px ' + (font ? 'Rub, system-ui, sans-serif' : 'Dela, Rub, system-ui, sans-serif'); c.textAlign = align || 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; if (line) { c.lineWidth = size * 0.26; c.strokeStyle = INK; c.strokeText(t, x, y); } c.fillStyle = fill; c.fillText(t, x, y); }
  // small signs on the counter: what this person does with the thing
  const SIGN = { khrystia: '#ff7eb0', goat: '#8bd450', edik: '#5a5f78', mayor: '#4f8fe8', olesia: '#a764f0', rich: '#ffcf33', seer: '#8f6bff', postman: '#2f8fe0', colonel: '#5c8a3a', tourist: '#ff9d3c', s42: '#e23b32' };
  function sign(g, who, r) {
    g.save(); g.lineWidth = 2.6; g.strokeStyle = INK; g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fillStyle = SIGN[who]; g.fill(); g.stroke(); const s = r / 13; g.scale(s, s); g.fillStyle = '#fff'; g.strokeStyle = '#fff'; g.lineWidth = 2.6; const P = d => { const p = new Path2D(d); g.fill(p); }, S = d => g.stroke(new Path2D(d)), T = (t, z) => { g.font = '700 ' + z + 'px Rub, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, 0, 1); };
    if (who === 'khrystia') S('M0 7V-6M-5-1 0-7 5-1'); else if (who === 'goat') { P('M-7-3H7L5 4Q0 9-5 4z'); g.fillStyle = INK; g.fillRect(-5, -2, 2.5, 4); g.fillRect(-1.2, -2, 2.5, 4); g.fillRect(2.6, -2, 2.5, 4); } else if (who === 'edik') S('M-6-5V3Q-6 7 0 7T6 3V-5M-6-2H6'); else if (who === 'mayor') P('M-2-8H2L3 0H7V4H-7V0H-3zM-7 6H7V8H-7z');
    else if (who === 'olesia') { P('M-8-4H-4L-2-7H2L4-4H8V6H-8z'); g.fillStyle = SIGN.olesia; g.beginPath(); g.arc(0, 1, 3, 0, TAU); g.fill(); } else if (who === 'rich') { g.fillStyle = INK; P('M-7 5-8-4-4-1 0-7 4-1 8-4 7 5z'); } else if (who === 'seer') { P('M0-8 2-2 8 0 2 2 0 8-2 2-8 0-2-2z'); } else if (who === 'postman') { P('M-8-5H8V6H-8z'); g.strokeStyle = SIGN.postman; g.lineWidth = 2; S('M-8-5 0 2 8-5'); } else if (who === 'colonel') T('321', 11); else if (who === 'tourist') T('×10', 10.5); else if (who === 's42') T('−1', 13); g.restore();
  }
  function heads(w, r, st) {
    const own = w.balls.filter(b => b.owner >= 0 && M.sellable(b)).map(b => b.owner), top = w.balls[0];
    w.heads.forEach(h => {
      if (h.row !== r) return; let face = null; if (h.who === 'goat') { const b = w.balls.find(q => q.by === h.i && q.state === 'chew'); face = b ? (Math.floor(clock * 7) % 2 ? 'goat_sly' : 'goat_love') : top && top.state === 'fly' && Math.abs(top.x - h.x) < 80 && top.y < h.y ? 'goat_wow' : h.hit > 0 ? 'goat_angry' : null; }
      const s = person(h.who, face) || person(h.who); if (!s) return; const bob = calm ? 0 : Math.sin(clock * 3 + h.i * 1.7) * 1.6, sq = calm ? h.hit * 0.08 : Math.sin(Math.min(1, h.hit) * Math.PI) * 0.24, flat = h.down > 0 ? 0.45 : 0, sy = 1 - sq - flat, sx = 1 + sq * 0.7 + flat * 0.4, gone = (1 - h.up) * (s.h - 40), base = h.y + LOW - 10;
      if (own.includes(h.i)) { c.save(); c.translate(h.x, h.y - 2); c.globalAlpha = 0.75 + 0.2 * Math.sin(clock * 12); c.lineWidth = 7; c.strokeStyle = '#4cdb4a'; c.beginPath(); c.arc(0, 4, 49, Math.PI, 0); c.stroke(); c.restore(); }
      const vis = Math.max(0, s.h - 10 - gone); if (vis < 4) return; c.save(); c.translate(h.x, base); c.rotate(calm ? 0 : clamp(h.vx * 0.0006, -0.06, 0.06) + (top && top.state === 'fly' ? clamp((top.x - h.x) * 0.0009, -0.13, 0.13) : 0)); /* everybody follows the flight */ c.scale(sx, sy); c.drawImage(s.s, 0, 0, s.s.width, s.s.height * vis / s.h, -s.cx, -vis + bob, s.w, vis); c.restore();
      if (h.down > 0) for (let i = 0; i < 3; i++) { const a = clock * 5 + i * 2.1; spark(h.x + Math.cos(a) * 34, h.y - 6 + Math.sin(a) * 8, 6, '#ffe14d'); }
      if (st.target === h.i) { const y = h.y - 58 - Math.abs(Math.sin(clock * 6)) * 6; c.beginPath(); c.moveTo(h.x - 11, y - 12); c.lineTo(h.x + 11, y - 12); c.lineTo(h.x, y + 3); c.closePath(); c.fillStyle = '#ffd23f'; c.fill(); c.lineWidth = 3; c.strokeStyle = INK; c.stroke(); }
    });
    const f = front[r]; if (f) c.drawImage(f.s, 9, M.ROWS[r] + 45, f.w, f.h); w.heads.forEach(h => { if (h.row === r && SIGN[h.who] && h.up > 0.4) { c.save(); c.translate(h.x, M.ROWS[r] + 57); sign(c, h.who, 13); c.restore(); } });
  }
  function spark(x, y, r, fill) { c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * 0.45 : r; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.closePath(); c.fillStyle = fill; c.fill(); c.lineWidth = 1.6; c.strokeStyle = INK; c.stroke(); }
  // Arms and legs swing around their own joints under the portrait.
  function limbs(pose, size, x, y, t, swing) { const u = size / 600; SG.bodies[pose].forEach((l, i) => { const p = build(pose + i + ':' + size, async z => { const v = await svgImage(l[2], -100, 0, 1100, 1200); if (!v) return null; const q = canvas(1100 * u * z, 1200 * u * z); q.getContext('2d').drawImage(v, 0, 0, q.width, q.height); return { s: q, w: 1100 * u, h: 1200 * u }; }); if (!p) return; c.save(); c.translate(x + l[0] * u, y + l[1] * u); c.rotate(calm ? 0 : Math.sin(t * 1.3 + i * 1.9) * swing); c.drawImage(p.s, (-100 - l[0]) * u, -l[1] * u, p.w, p.h); c.restore(); }); }
  // Grandpa in the air: his own arms and legs under the portrait
  function flyer(x, y, rot, size, arms, sx, sy) {
    const s = grandpa(size); if (!s) return; c.save(); c.translate(x, y); c.rotate(rot); c.scale(sx || 1, sy || 1); c.lineJoin = c.lineCap = 'round'; const u = size / 78, low = 49 * u;
    limbs('fly', size, -s.cx + 180 * size / 600 - size / 4, -s.cy + 170 * size / 600, arms, 0.22);
    c.drawImage(s.s, -s.cx, -s.cy, s.w, s.h); c.restore();
  }
  function thing(it, x, y, rot, squash) { const sy = 1 - (squash || 0), sx = 1 + (squash || 0) * 0.7; if (it.kind === 'gp') return flyer(x, y, rot, 84, clock * (it.fast ? 26 : 4), sx, sy); const s = item(it.id, it.kind === 'parcel' ? 34 : it.cls === 'heavy' ? 66 : 54); if (!s) return; c.save(); c.translate(x, y); c.rotate(rot); c.scale(sx, sy); c.drawImage(s.s, -s.w / 2, -s.w / 2, s.w, s.w); c.restore(); }
  function sling(st) {
    const x = M.SLING.x, y = M.SLING.y, p = st.pull, hx = x + (p ? p.x : 0), hy = y + (p ? p.y : 0), it = st.item, r = it && it.kind === 'gp' ? 26 : 18; c.lineCap = 'round'; c.lineJoin = 'round';
    c.fillStyle = '#2b140833'; c.beginPath(); c.ellipse(x, 646, 46, 8, 0, 0, TAU); c.fill();
    const wood = (d, w, col) => { c.lineWidth = w; c.strokeStyle = col; c.stroke(new Path2D(d)); }, fork = 'M' + x + ' 646V610Q' + x + ' 598 ' + (x - 20) + ' 590Q' + (x - 38) + ' 582 ' + (x - 38) + ' 556M' + x + ' 610Q' + x + ' 598 ' + (x + 20) + ' 590Q' + (x + 38) + ' 582 ' + (x + 38) + ' 556';
    const band = (sx, a, b) => { c.beginPath(); c.moveTo(x + sx * 38, 562); if (it && !st.gone) c.lineTo(hx + sx * r * 0.8, hy + 6); else c.quadraticCurveTo(x, 562 + 16 + st.twang * 14 * Math.sin(clock * 60), x + sx * 2, 578); c.lineWidth = a; c.strokeStyle = b; c.stroke(); };
    band(-1, 11, INK); band(-1, 6, '#b3261b'); wood(fork, 19, INK); wood(fork, 13, '#b26a2e'); wood(fork, 4, '#d99a57'); c.fillStyle = '#e23b32'; [-38, 38].forEach(q => { c.lineWidth = 3; c.strokeStyle = INK; box(c, x + q - 9, 558, 18, 9, 3); c.fill(); c.stroke(); });
    if (it && !st.gone) { const wob = p ? Math.sin(clock * 40) * p.power * (calm ? 0 : 0.05) : calm ? 0 : Math.sin(clock * 2.4) * 0.05; if (it.hot) { c.globalAlpha = 0.5 + 0.2 * Math.sin(clock * 7); c.fillStyle = '#ff9d1e'; c.beginPath(); c.arc(hx, hy, 34, 0, TAU); c.fill(); c.globalAlpha = 1; } thing(it, hx, hy, wob, p ? p.power * 0.14 : 0); }
    band(1, 11, INK); band(1, 6, '#e23b32'); if (it && !st.gone) { c.beginPath(); c.moveTo(hx - r * 0.85, hy + 7); c.quadraticCurveTo(hx, hy + r + 12, hx + r * 0.85, hy + 7); c.lineWidth = 11; c.strokeStyle = INK; c.stroke(); c.lineWidth = 6; c.strokeStyle = '#8a4c1e'; c.stroke(); }
  }
  function dots(pts, n, second) { for (let i = 1; i < n; i++) { const p = pts[i], q = i / n; c.beginPath(); c.arc(p[0], p[1], 5.4 - 2.4 * q, 0, TAU); c.fillStyle = second ? '#c9a5ff' : '#fff'; c.fill(); c.lineWidth = 2; c.strokeStyle = INK; c.stroke(); } }
  // The price travels with the thing. Green with a tick: a tap sells it. Grey: nobody's.
  function tag(b, st, below) {
    if (oy + b.y * k < 14) { const ax = clamp(b.x, 30, 360), ay = (12 - oy) / k; c.fillStyle = '#ffc72c'; c.strokeStyle = INK; c.lineWidth = 3; c.beginPath(); c.moveTo(ax - 13, ay + 17); c.lineTo(ax, ay); c.lineTo(ax + 13, ay + 17); c.closePath(); c.fill(); c.stroke(); }
    const ok = M.sellable(b), t = st.money(b), s = min(ok ? 24 : 18), over = !below; c.font = '400 ' + s + 'px Dela, Rub, sans-serif'; const face = ok ? s * 1.35 : 0, w = c.measureText(t).width + 22 + face, h = s * 1.5, off = b.kind === 'gp' ? 62 : 44, x = clamp(b.x, w / 2 + 16, 374 - w / 2), y = clamp(over ? b.y - off : b.y + off, ((below ? 146 : 110) - oy) / k, 640), z = 1 + (st.bump || 0) * 0.35;
    c.save(); c.translate(x, y); c.scale(z, z); if (ok) { c.fillStyle = '#2b140855'; box(c, -w / 2 + 2, -h / 2 + 5, w, h, h / 2.6); c.fill(); } box(c, -w / 2, -h / 2, w, h, h / 2.6); c.fillStyle = b.zero > 0 ? '#ff9d1e' : ok ? '#3fae28' : '#fff6dc'; c.fill(); c.lineWidth = 3.4; c.strokeStyle = ok ? INK : '#8f86a8'; c.stroke();
    if (ok) { c.lineWidth = s * 0.17; c.strokeStyle = '#fff'; c.lineCap = 'round'; c.beginPath(); c.moveTo(-w / 2 + 11, 0); c.lineTo(-w / 2 + 11 + s * 0.27, s * 0.28); c.lineTo(-w / 2 + 11 + s * 0.85, -s * 0.34); c.stroke(); } text(t, face / 2, s * 0.03, s, ok ? '#fff' : '#6b6480', false); c.restore();
  }
  function frame(w, st, dt) {
    clock += dt; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.width, cv.height); shake = Math.max(0, shake - dt * 26); zoom += ((st.close && !calm ? 1 : 0) - zoom) * Math.min(1, dt * 9); night += ((st.dusk ? 1 : 0) - night) * Math.min(1, dt * 4);
    if (dusk && night !== shownNight) { shownNight = night; dusk.style.opacity = night < 0.01 ? 0 : night.toFixed(2); }
    const z = 1 + zoom * 0.14, b0 = w.balls[0]; if (b0 && st.close) { zx += (b0.x - zx) * 0.2; zy += (b0.y - zy) * 0.2; } const jx = calm ? 0 : rnd(-shake, shake) * 0.5, jy = calm ? 0 : rnd(-shake, shake) * 0.5, f = k * dpr * z; c.setTransform(f, 0, 0, f, (ox + jx) * dpr - zx * k * dpr * (z - 1), (oy + jy) * dpr - zy * k * dpr * (z - 1));
    if (night > 0.05) for (let i = 0; i < 9; i++) { const x = 30 + i * 41, y = top + 8 + Math.sin(i / 8 * Math.PI) * 26; c.globalAlpha = night; c.fillStyle = '#ffe14a66'; c.beginPath(); c.arc(x, y + 14, 19, 0, TAU); c.fill(); c.fillStyle = '#ffe99a'; c.beginPath(); c.arc(x, y + 14, 6, 0, TAU); c.fill(); c.globalAlpha = 1; }
    if (st.heat) { c.globalAlpha = 0.16 + 0.05 * Math.sin(clock * 8); c.fillStyle = '#ff5a1e'; c.fillRect(-ox / k, -oy / k, W / k, H / k); c.globalAlpha = 1; }
    for (let r = 0; r < 3; r++) heads(w, r, st); posts.forEach((p, i) => c.drawImage(p.s, (i ? 382 : 8) - 20, 44, p.w, p.h));
    // Grandpa waits beside the sling, the next goods lie on the other side
    if (st.waiting) { const s = grandpa(74); if (s) { const j = calm ? 0 : Math.max(0, st.jump) * 16 * Math.abs(Math.sin(clock * 12)), u = 74 / 600; c.fillStyle = '#3a1d0c33'; c.beginPath(); c.ellipse(58, 650, 34, 6, 0, 0, TAU); c.fill(); c.save(); c.translate(58, 652 - j); c.rotate(calm ? 0 : Math.sin(clock * 1.8) * 0.025); limbs('stand', 74, -450 * u, -1075 * u, clock * 2 + (st.jump > 0 ? clock * 12 : 0), 0.05); c.drawImage(s.s, -480 * u, (-1075 + 60 - 230) * u, s.w, s.h); c.restore(); } }
    let nx = 356; st.next.slice(0, 3).forEach((it, i) => { const z0 = i ? 0.62 : 0.86; if (it.kind === 'gp') return; { const s = item(it.id, 50); if (it.hot) { c.fillStyle = '#ff9d1e99'; c.beginPath(); c.arc(nx, 626, 23 * z0 + 3, 0, TAU); c.fill(); } if (s) c.drawImage(s.s, nx - s.w * z0 / 2, 626 - s.w * z0 / 2, s.w * z0, s.w * z0); nx -= i ? 34 : 42; } });
    if (st.arc) { dots(st.arc.pts, st.arc.show, false); if (st.arc.more) dots(st.arc.more, st.arc.more.length, true); } sling(st);
    w.balls.forEach((b, i) => {
      if (b.state === 'lost' && b.why !== 'ground' || b.state === 'back' && !b.run) return; if (b.state === 'sold') return; const fast = b.kind === 'gp', rot = b.state !== 'fly' ? 0 : fast ? clamp(b.vx * 0.0022, -0.7, 0.7) + (b.vy > 0 && !b.gliding ? Math.sin(clock * 9) * 0.12 : 0) : b.t * (b.vx >= 0 ? 1 : -1) * 3.2;
      if (i === 0 && b.state === 'fly' && !calm) { trail.push([b.x, b.y]); if (trail.length > 13) trail.shift(); } if (i === 0) trail.forEach((p, j) => { c.globalAlpha = j / trail.length * 0.5; c.fillStyle = M.sellable(b) ? '#8dff7a' : '#fff'; c.beginPath(); c.arc(p[0], p[1], j * 0.9 + 2, 0, TAU); c.fill(); }); c.globalAlpha = 1;
      if (b.state === 'pocket') { c.save(); c.translate(b.x + 20, M.ROWS[1] && b.y - 34 + 50); c.restore(); text('…', b.x, b.y - 72, 34, '#fff', true); return; }
      if (b.zero > 0) { c.globalAlpha = 0.6; c.fillStyle = '#ffd23f'; c.beginPath(); c.arc(b.x, b.y, 44 + 5 * Math.sin(clock * 30), 0, TAU); c.fill(); c.globalAlpha = 1; }
      if (b.state === 'chew') { const s = item(b.id, 54), q = 0.45 + 0.4 * b.wait / M.CHEW; if (s) c.drawImage(s.s, b.x - s.w * q / 2, b.y + 18 - s.w * q / 2, s.w * q, s.w * q); bar(b.x, b.y - 62, b.wait / M.CHEW); }
      else thing({ kind: b.kind, id: b.id, cls: b.cls, fast: 1 }, b.x, b.y, rot, b.kind === 'gp' ? 0 : 0);
      if (b.state === 'fly' && b.owner >= 0 && b.rung + b.bonus >= 3 && !calm) { c.strokeStyle = '#fff'; c.lineWidth = 5; c.lineCap = 'round'; for (let q = 0; q < 9; q++) { const a = q * TAU / 9 + clock * 1.5, r = b.kind === 'gp' ? 74 : 44, e = r + 14 + 4 * Math.sin(clock * 14); c.beginPath(); c.moveTo(b.x + Math.cos(a) * r, b.y + Math.sin(a) * r); c.lineTo(b.x + Math.cos(a) * e, b.y + Math.sin(a) * e); c.stroke(); } }
      if (b.gliding) { c.strokeStyle = '#fff'; c.lineWidth = 3; for (let q = -1; q < 2; q++) { c.beginPath(); c.moveTo(b.x + q * 18, b.y + 54); c.lineTo(b.x + q * 18, b.y + 76); c.stroke(); } }
      if (b.state === 'count') text(String(Math.max(1, Math.ceil(b.wait / M.COUNT))), b.x + (b.x > 300 ? -48 : 48), b.y - 8, 46, b.wait <= M.COUNT ? '#7dff5a' : '#fff', true); if (b.stamp) { c.save(); c.translate(b.x + 22, b.y + 18); c.rotate(-0.3); c.strokeStyle = '#1f5fd0'; c.fillStyle = '#fff'; c.lineWidth = 3; box(c, -11, -9, 22, 18, 4); c.fill(); c.stroke(); text('½', 0, 1, 14, '#1f5fd0'); c.restore(); }
      if (b.state !== 'lost' && b.state !== 'back') tag(b, st, i > 0);
    });
    if (!w.balls.length || !M.flying(w)) trail.length = 0;
    for (let i = rings.length; i--;) { const r = rings[i]; r.t += dt * 3.2; if (r.t >= 1) { rings.splice(i, 1); continue; } c.globalAlpha = 1 - r.t; c.lineWidth = 8 * (1 - r.t) + 1; c.strokeStyle = r.c; c.beginPath(); c.arc(r.x, r.y, 20 + 50 * r.t, 0, TAU); c.stroke(); } c.globalAlpha = 1;
    const coin = imgs.item_coin; for (let i = bits.length; i--;) { const b = bits[i]; b.t += dt; if (b.t < 0) continue; if (b.t > b.d) { bits.splice(i, 1); continue; } const q = b.t / b.d; b.vy += b.g * dt; b.x += b.vx * dt; b.y += b.vy * dt; let x = b.x, y = b.y; if (b.home && q > 0.45) { const e = (q - 0.45) / 0.55, m = e * e; x += (st.purse[0] - x) * m; y += (st.purse[1] - y) * m; }
      if (b.kind === 1) { if (coin && coin.ok) c.drawImage(coin.i, x - b.r * Math.abs(Math.cos(b.a + b.t * 9)), y - b.r, b.r * 2 * Math.abs(Math.cos(b.a + b.t * 9)) + 1, b.r * 2); } else if (b.kind === 3) { c.globalAlpha = 1 - q; spark(x, y, b.r, b.c); c.globalAlpha = 1; } else if (b.kind === 2) { c.save(); c.translate(x, y); c.rotate(b.a + b.t * 5); c.fillStyle = b.c; c.fillRect(-b.r / 2, -b.r * Math.abs(Math.cos(b.t * 7 + b.a)), b.r, b.r * 1.7); c.restore(); } else { c.globalAlpha = (1 - q) * 0.85; c.fillStyle = b.c; c.beginPath(); c.arc(x, y, b.r * (0.6 + q), 0, TAU); c.fill(); c.globalAlpha = 1; } }
    for (let i = pops.length; i--;) { const p = pops[i]; p.t += dt; if (p.t > 1.05) { pops.splice(i, 1); continue; } const s = p.t < 0.12 ? p.t / 0.12 * 1.2 : p.t < 0.2 ? 1.2 - (p.t - 0.12) * 2.5 : 1; c.globalAlpha = p.t > 0.8 ? (1.05 - p.t) / 0.25 : 1; c.save(); c.translate(p.x, p.y - p.t * (p.sky ? 6 : 34)); c.scale(s, s); if (p.tilt) c.rotate(p.tilt); let z1 = min(p.s); c.font = '400 ' + z1 + 'px Dela, Rub'; const m = c.measureText(p.text).width; if (m > 340) z1 *= 340 / m; const half = Math.min(170, m / 2), dx = clamp(p.x, half + 12, 378 - half) - p.x; text(p.text, dx, 0, z1, p.c, true); c.restore(); c.globalAlpha = 1; }
    if (st.hand) hand(st.hand); if (flash > 0) { flash -= dt * 4; c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = clamp(flash, 0, 1) * (calm ? 0.25 : 0.7); c.fillStyle = flashColor; c.fillRect(0, 0, cv.width, cv.height); c.globalAlpha = 1; }
  }
  function bar(x, y, q) { c.lineWidth = 3; c.strokeStyle = INK; c.fillStyle = '#fff6e2'; box(c, x - 28, y - 6, 56, 12, 6); c.fill(); c.stroke(); c.fillStyle = q < 0.35 ? '#e23b32' : '#4cc93f'; box(c, x - 25, y - 3, Math.max(6, 50 * q), 6, 3); c.fill(); }
  const HAND = 'M-6 6V-26a7 7 0 0 1 14 0v22l16 4q8 2 7 11l-3 20q-1 7-8 7H4q-6 0-9-5l-15-27q-3-6 2-9 5-2 9 1z'; let handPath = null;
  function hand(h) { handPath = handPath || new Path2D(HAND); c.save(); c.translate(h.x, h.y); c.rotate(-0.24); c.scale(h.down ? 1.05 : 1.2, h.down ? 1.05 : 1.2); if (h.down) { c.strokeStyle = '#fff'; c.lineWidth = 4; c.beginPath(); c.arc(1, -26, 17, 0, TAU); c.stroke(); } c.fillStyle = '#fff6df'; c.strokeStyle = INK; c.lineWidth = 4; c.lineJoin = 'round'; c.fill(handPath); c.stroke(handPath); c.restore(); }

  SG.scene = {
    HEAD, load, sign, get k() { return k; }, get box() { return { k, ox, oy, W, H }; }, get clock() { return clock; }, get bits() { return bits.length; },
    init(b, f, o) { bg = b; cv = f; dusk = o.dusk; bc = bg.getContext('2d'); c = cv.getContext('2d'); wear = o.wear; calm = !!o.calm; },
    calm(v) { calm = !!v; }, resize, still, dust, coins, confetti, star, pop, say, ring, frame,
    warm(list) { return Promise.all(list.map(load)); }, shake(n) { shake = Math.max(shake, n); }, flash(v, color) { flash = v; flashColor = color || '#fff'; }, clear() { bits.length = pops.length = rings.length = trail.length = 0; shake = flash = night = zoom = 0; },
    world: (x, y) => [(x - ox) / k, (y - oy) / k], screen: (x, y) => [ox + x * k, oy + y * k]
  };
})();
