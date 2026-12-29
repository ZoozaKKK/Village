/* Result card: draws a 1080 x 1350 picture and shares or saves it. Knows nothing about the game, so other Babai Games can use it. */
(function () {
  'use strict';
  const SG = window.SG = window.SG || {}, W = 1080, H = 1350, INK = '#2a160a';
  const image = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('image')); i.src = src; });
  // body: { img, svg, box: [x, y, w, h] of the drawing in picture units, pics: [[src, x, y, w, h]], flip }
  async function figure(g, body, x, y, w) {
    const i = await image(body.img), k = w / i.naturalWidth, h = i.naturalHeight * k; g.save(); g.shadowColor = '#0006'; g.shadowBlur = 26; g.shadowOffsetY = 12;
    if (body.flip) { g.translate(2 * x + w, 0); g.scale(-1, 1); } g.drawImage(i, x, y, w, h); g.restore(); const u = w / 600;
    if (body.svg) { const B = [-150, -220, 900, 960], s = '<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="900" height="960" viewBox="' + B.join(' ') + '">' + body.svg + '</svg>'; g.drawImage(await image('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s)), x + B[0] * u, y + B[1] * u, B[2] * u, B[3] * u); }
    for (const p of body.pics || []) { const q = await image(p[0]), z = Math.min(p[3] / q.naturalWidth, p[4] / q.naturalHeight); g.drawImage(q, x + (p[1] + (p[3] - q.naturalWidth * z) / 2) * u, y + (p[2] + (p[4] - q.naturalHeight * z) / 2) * u, q.naturalWidth * z * u, q.naturalHeight * z * u); }
  }
  function text(g, t, x, y, size, max, fill, stroke, font, weight) {
    const f = s => (weight || 400) + ' ' + s + 'px ' + font; g.font = f(size); while (size > 20 && g.measureText(t).width > max) g.font = f(size -= 2);
    g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.lineJoin = 'round'; if (stroke) { g.lineWidth = size * 0.2; g.strokeStyle = stroke; g.strokeText(t, x, y); } g.fillStyle = fill; g.fillText(t, x, y); return size;
  }
  // Breaks a line into rows that fit; makes the letters smaller when there are too many rows.
  function rows(g, t, size, max, most, font) {
    for (;; size -= 4) { g.font = size + 'px ' + font; const out = ['']; t.split(' ').forEach(w => { const a = out[out.length - 1], b = a ? a + ' ' + w : w; if (a && g.measureText(b).width > max) out.push(w); else out[out.length - 1] = b; }); if (size < 40 || (out.length <= most && out.every(x => g.measureText(x).width <= max))) return { size, out }; }
  }
  // A front page. o: { background, title, studio, badge, headline, lines, hero, friend, font, serif, plain, paper, issue, cost, stamp }
  async function draw(o) {
    const F = [o.font, o.serif || o.font, o.plain || o.font]; if (document.fonts && document.fonts.load) await Promise.all(F.concat(F).map((f, i) => document.fonts.load((f === o.plain ? '700 ' : '') + '60px ' + f, i < 3 ? o.title + o.headline : 'A1 ₴'))).catch(() => {});
    const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'), sys = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif', loud = o.font + ', ' + (o.plain || o.font) + ', ' + sys, press = (o.serif || o.font) + ', ' + (o.plain || o.font) + ', Georgia, serif', plain = (o.plain || o.font) + ', ' + sys, b = await image(o.background);
    const cover = (x, y, w, h, up) => { const k = Math.max(w / b.naturalWidth, h * up / b.naturalHeight); g.drawImage(b, x + (w - b.naturalWidth * k) / 2, y + h - b.naturalHeight * k, b.naturalWidth * k, b.naturalHeight * k); };
    let z = g.createLinearGradient(0, 0, 0, H); z.addColorStop(0, '#1d1547'); z.addColorStop(0.55, '#6b2f72'); z.addColorStop(1, '#f0774a'); g.fillStyle = z; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 11; i++) { const x = i * 108, y = 34 + Math.sin(i * 0.9) * 14; g.fillStyle = '#ffd35a33'; g.beginPath(); g.arc(x, y, 44, 0, 7); g.fill(); g.fillStyle = '#ffe08a'; g.beginPath(); g.arc(x, y, 15, 0, 7); g.fill(); }
    g.save(); g.translate(W / 2, 626); g.rotate(-0.014); g.translate(-W / 2, -626);
    g.fillStyle = '#d9c69c'; g.fillRect(76, 100, 952, 1080); g.save(); g.shadowColor = '#000a'; g.shadowBlur = 50; g.shadowOffsetY = 20; g.fillStyle = '#f4e6c6'; g.fillRect(60, 84, 952, 1080); g.restore();
    const L = 104, R = 968, M = (L + R) / 2, rule = (y, w) => { g.fillStyle = INK; g.fillRect(L, y, R - L, w); };
    text(g, o.paper || o.title, M, 188, 100, R - L, INK, null, press); rule(214, 6); rule(225, 2);
    g.font = '500 27px ' + plain; g.fillStyle = INK; g.textAlign = 'left'; g.fillText((o.issue || '') + (o.badge && o.badge !== o.issue ? ', ' + o.badge : ''), L, 262); g.textAlign = 'right'; g.fillText(o.cost || '', R, 262); rule(280, 2);
    const h = rows(g, o.headline, 122, R - L, 2, press); g.textAlign = 'left'; h.out.forEach((t, i) => g.fillText(t, L, 290 + h.size * (0.92 + i)));
    const top = 316 + h.size * h.out.length, low = 924, photo = [L, top, R - L, low - top];
    g.save(); g.beginPath(); g.rect(...photo); g.clip(); g.fillStyle = '#e9dcb8'; g.fillRect(...photo); cover(...photo, 1.25); g.globalAlpha = 0.72; g.globalCompositeOperation = 'color'; g.fillStyle = '#b08a4e'; g.fillRect(...photo); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 0.25; g.fillStyle = '#f4e6c6'; g.fillRect(...photo); g.globalAlpha = 1;
    const tall = low - top; if (o.friend) await figure(g, o.friend, L + 26, low - tall * 0.8, tall * 0.62); await figure(g, o.hero, R - 60 - tall * 0.82, low - tall * 0.8, tall * 0.82); g.restore(); g.lineWidth = 8; g.strokeStyle = INK; g.strokeRect(...photo);
    if (o.stamp) { g.save(); g.translate(L + 200, low - 26); g.rotate(-0.1); g.font = '58px ' + loud; const w = g.measureText(o.stamp).width + 56; g.fillStyle = '#f4e6c6ee'; g.fillRect(-w / 2, -48, w, 96); g.lineWidth = 11; g.strokeStyle = '#cf2f25'; g.strokeRect(-w / 2, -48, w, 96); text(g, o.stamp, 0, 20, 58, 500, '#cf2f25', null, loud); g.restore(); }
    o.lines.slice(0, 4).forEach((t, i) => { let q = 36; g.textAlign = 'left'; g.fillStyle = INK; do g.font = '700 ' + q + 'px ' + plain; while (g.measureText(t).width > R - L && (q -= 2) > 18); g.fillText(t, L, 1014 + i * 45); });
    g.restore(); text(g, o.title.toUpperCase(), W / 2, 1272, 74, 900, '#ffc83a', INK, loud); text(g, o.studio, W / 2, 1324, 30, 900, '#fff1d2', null, plain, 700);
    return new Promise((ok, no) => { try { c.toBlob(x => (x ? ok(x) : no(new Error('blob'))), 'image/png'); } catch (e) { no(e); } });
  }
  const asFile = (blob, name) => { try { return new File([blob], name, { type: 'image/png' }); } catch (e) { return null; } };
  SG.card = {
    draw,
    canShare(blob, name) { const f = asFile(blob, name); return !!(f && navigator.share && navigator.canShare && navigator.canShare({ files: [f] })); },
    // Resolves to 'shared' only when the browser confirms it, 'cancelled' when the player changed their mind.
    share(blob, name, words) { return navigator.share({ files: [asFile(blob, name)], text: words }).then(() => 'shared', e => { if (e && e.name === 'AbortError') return 'cancelled'; throw e; }); },
    download(url, name) { const a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove(); },
    copy(words) { return navigator.clipboard && navigator.clipboard.writeText ? navigator.clipboard.writeText(words) : Promise.reject(new Error('clipboard')); }
  };
})();
