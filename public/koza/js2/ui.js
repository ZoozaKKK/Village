// Everything made of HTML: start, pause, shop, missions, settings, game over, HUD, bubbles.
import { TXT } from './i18n.js'; import { IC } from './icons.js'; import { POWERS } from './config.js'; import { missions, progress, multOf, upCost, SKIN_COST, GOLD_NEED } from './store.js';
const $ = s => document.querySelector(s), el = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h !== undefined) e.innerHTML = h; return e; };
export class UI {
  constructor(game) {
    this.G = game; this.ui = $('#ui'); this.last = {}; this.pw = {}; this.name = ''; $('#bPause').innerHTML = IC.pause; $('#cabs i').innerHTML = IC.cab; $('#bPause').addEventListener('click', () => game.pause());
    this.ui.addEventListener('click', e => { const b = e.target.closest('button'); if (!b || !b.dataset.a) return; game.touchAudio(); const [a, x] = b.dataset.a.split(':'); this.act(a, x, b); });
  }
  get t() { return TXT[this.G.lang]; }
  act(a, x) {
    const G = this.G, S = G.save;
    if (a !== 'go' && a !== 'again') G.snd.play('tap');
    if (a === 'go') G.begin(); else if (a === 'again') G.restart(); else if (a === 'home') G.home(); else if (a === 'resume') G.resume(); else if (a === 'quit') G.home(true); else if (a === 'bribe') G.bribe(); else if (a === 'daily') G.begin(true); else if (a === 'share') G.share(); else if (a === 'reload') location.reload();
    else if (a === 'shop') this.shop(); else if (a === 'mis') this.mis(); else if (a === 'day') this.day(); else if (a === 'set') this.settings(this.name); else if (a === 'back') this.show(this.from || 'start');
    else if (a === 'up') { const c = upCost(S, x); if (!c || S.cabs < c) { G.snd.play('no'); if (c) this.toast(this.t.few); return; } S.cabs -= c; S.up[x] = (S.up[x] || 0) + 1; G.store(); G.snd.play('buy'); this.shop(true); }
    else if (a === 'skin') { if (!S.skins.includes(x)) { if (x === 'gold' ? S.done < GOLD_NEED : S.cabs < SKIN_COST[x]) { G.snd.play('no'); this.toast(x === 'gold' ? this.t.need(S.done, GOLD_NEED) : this.t.few); return; } S.cabs -= SKIN_COST[x]; S.skins.push(x); G.snd.play('buy'); } S.skin = x; G.store(); G.wear(x); this.shop(true); }
    else if (a === 'lang') { S.opt.lang = G.lang === 'ua' ? 'en' : 'ua'; G.applyOpt(); G.store(); this.start(); this.focus('.lg'); }
    else if (a === 'opt') { if (x === 'lang') { S.opt.lang = G.lang === 'ua' ? 'en' : 'ua'; } else if (x === 'motion') S.opt.motion = !G.calm; else S.opt[x] = !S.opt[x]; G.applyOpt(); G.store(); this.settings(this.from); }
  }
  put(name, cls, html) { this.ui.innerHTML = ''; this.name = name; if (!name) return null; const s = el('section', 'scr ' + cls, html); this.ui.append(s); return s; }
  hide() { this.put(''); }
  show(n) { if (n === 'start') this.start(); else if (n === 'pause') this.pause(); else if (n === 'over') this.over(this.overData, true); else this.hide(); }
  focus(sel) { const b = this.ui.querySelector(sel); if (b) b.focus({ preventScroll: true }); }
  wallet() { return `<div class="wal">${IC.cab}<span>${this.G.save.cabs}</span></div>`; }
  start() {
    const t = this.t, S = this.G.save, can = POWERS.some(p => { const c = upCost(S, p); return c && S.cabs >= c; }) || ['kozak', 'witch', 'cosmo'].some(k => !S.skins.includes(k) && S.cabs >= SKIN_COST[k]); this.from = 'start';
    this.put('start', 'start', `<div style="width:100%;display:grid;justify-items:center"><div class="tr"><button type="button" class="lg" data-a="lang" lang="${this.G.lang === 'ua' ? 'en' : 'uk'}" aria-label="${this.G.lang === 'ua' ? 'English' : 'Українська'}">${this.G.lang === 'ua' ? 'EN' : 'UA'}</button>${this.wallet()}</div><h1 style="margin-top:14px">${t.title1}<span>${t.title2}</span></h1><p class="sub">${S.best ? t.best + ': ' + S.best + ' ' + t.m : t.sub}</p></div>
      <div class="bot"><button class="go" type="button" data-a="go">${t.go}</button><div class="row"><button type="button" data-a="shop">${IC.shop}${t.shop}${can ? '<i class="dot"></i>' : ''}</button><button type="button" data-a="mis">${IC.list}${t.missions}</button><button type="button" data-a="day">${IC.day}${t.daily}</button><button type="button" data-a="set">${IC.gear}${t.settings}</button></div></div>`);
  }
  head(h, x = 'back') { return `<div class="hd"><h2>${h}</h2><button class="ic" type="button" data-a="${x}" aria-label="${this.t.close}">${IC.x}</button></div>`; }
  misRows(sim, ended) { const t = this.t, S = this.G.save; return missions(S.set).map((m, i) => { const p = progress(S, m, i, sim, ended), ok = p >= m.n; return `<div class="ms">${ok ? IC.ok : IC.todo}<span>${t['m_' + m.k](m.n)}</span><div class="bar"><i style="width:${Math.round(p / m.n * 100)}%"></i></div></div>`; }).join(''); }
  mis() { const t = this.t, S = this.G.save; this.put('mis', 'dim', `<div class="card">${this.head(t.missions)}${this.misRows()}<p class="recd" style="margin-top:14px">${t.mult}: х${multOf(S)}</p></div>`); this.focus('.ic'); }
  day() { const t = this.t, d = this.G.dailyBest(); this.put('day', 'dim', `<div class="card">${this.head(t.dailyT)}<p style="margin:0 0 6px">${t.dailyD}</p><p class="recd">${d ? `${t.dailyB}: ${d} ${t.m}` : t.notRun}</p><div class="btns"><button class="go" type="button" data-a="daily">${t.go}</button></div></div>`); this.focus('.go'); }
  shop(keep) {
    const t = this.t, S = this.G.save, y = keep ? this.ui.firstChild.scrollTop : 0, fo = keep && document.activeElement && document.activeElement.dataset.a;
    const none = POWERS.every(p => !S.up[p]), up = POWERS.map(p => { const n = S.up[p] || 0, c = upCost(S, p); return `<div class="it">${IC[p]}<div><b>${t.power[p]}</b>${none && p === 'magnet' ? `<em>${t.first}</em>` : ''}<small>${t.powerD[p]}</small><div class="pips">${[0, 1, 2, 3, 4].map(i => `<i class="${i < n ? 'f' : ''}"></i>`).join('')}</div></div>${c ? `<button class="yel" type="button" data-a="up:${p}" aria-disabled="${S.cabs < c}" aria-label="${t.buy}: ${t.power[p]}, ${c}">${IC.cab}${c}</button>` : `<b>${t.max}</b>`}</div>`; }).join('');
    const sk = Object.keys(SKIN_COST).map(k => { const own = S.skins.includes(k), on = S.skin === k; return `<div class="it"><canvas width="108" height="108" data-skin="${k}"></canvas><div><b>${t.skin[k]}</b>${k === 'gold' && !own ? `<small>${t.need(Math.min(S.done, GOLD_NEED), GOLD_NEED)}</small>` : ''}</div><button type="button" class="${on ? 'grn' : own ? '' : 'yel'}" data-a="skin:${k}" aria-disabled="${!own && (k === 'gold' ? S.done < GOLD_NEED : S.cabs < SKIN_COST[k])}">${on ? t.worn : own || k === 'gold' ? t.wear : IC.cab + SKIN_COST[k]}</button></div>`; }).join('');
    const s = this.put('shop', 'dim', `<div class="card">${this.head(t.shop)}<div style="display:flex;justify-content:flex-end">${this.wallet()}</div><h3>${t.ups}</h3>${up}<h3>${t.skins}</h3>${sk}</div>`); s.scrollTop = y; if (keep) s.firstChild.style.animation = 'none';
    s.querySelectorAll('canvas').forEach(c => this.G.portrait(c)); this.focus(fo ? `[data-a="${fo}"]` : '.ic');
  }
  settings(from) { const t = this.t, S = this.G.save, o = S.opt, row = (k, v, w) => `<div class="set"><span>${t[k]}</span><button type="button" data-a="opt:${k}" ${w ? '' : `aria-pressed="${!!v}"`} aria-label="${t[k]}">${w || (v ? t.on : t.off)}</button></div>`; if (from !== 'set') this.from = from; const y = this.name === 'set', fo = y && document.activeElement && document.activeElement.dataset.a; const s = this.put('set', 'dim', `<div class="card">${this.head(t.settings)}${row('sound', o.sound)}${row('music', o.music)}${row('vibro', o.vibro)}${row('motion', this.G.calm)}${row('lang', 0, this.G.lang === 'ua' ? 'Українська' : 'English')}</div>`); if (y) s.firstChild.style.animation = 'none'; this.focus(fo ? `[data-a="${fo}"]` : '.ic'); }
  pause() { const t = this.t; this.from = 'pause'; this.put('pause', 'dim', `<div class="card"><div class="hd"><h2>${t.pause}</h2></div>${this.G.sim && !this.G.daily ? this.misRows(this.G.sim) : ''}<div class="btns"><button class="go" type="button" data-a="resume" style="font-size:22px">${t.resume}</button><div class="two"><button type="button" data-a="set">${t.settings}</button><button type="button" data-a="quit">${t.quit}</button></div></div></div>`); this.focus('.go'); }
  nearest(sim, ended) { const S = this.G.save, M = missions(S.set).map((m, i) => ({ m, p: progress(S, m, i, sim, ended) })), t = this.t; const open = M.filter(q => q.p < q.m.n).sort((a, b) => b.p / b.m.n - a.p / a.m.n), q = open[0]; if (!q) return ''; return `<div class="ms">${IC.todo}<span>${t['m_' + q.m.k](q.m.n)}</span><div class="bar"><i style="width:${Math.round(q.p / q.m.n * 100)}%"></i></div></div>`; }
  over(d, again) {
    const t = this.t, G = this.G; this.overData = d; this.from = 'over'; const all = d.best ? Math.min(100, Math.round(d.dist / d.best * 100)) : 100;
    const s = this.put('over', 'over' + (G.adEl ? ' ads' : ''), `<div class="stage"><div class="news"><small>${t.paper}</small><div class="nw"><button type="button" class="ph" data-a="share" aria-label="${t.photo}">${IC.share}</button><b>${d.title}</b></div></div><div class="card"><div class="big"><div>${d.dist} ${t.m}</div><span>${IC.cab}+${d.cabs}</span></div><div class="rb"><i style="width:${all}%"></i></div><p class="recd${d.newRec ? ' new' : ''}">${d.newRec ? t.rec : d.toRec > 0 ? t.toRec(d.toRec) : t.score + ': ' + d.score}</p>${d.mis || ''}
      <div class="btns">${d.bribe ? `<button class="yel" type="button" data-a="bribe">${d.bribe.cost ? t.bribe(d.bribe.cost) : t.bribe0}</button>` : ''}<button class="go" type="button" data-a="again">${t.again}</button><div class="two">${d.daily ? `<button class="blu" type="button" data-a="share">${t.share}</button>` : `<button class="yel" type="button" data-a="shop">${t.shop}</button>`}<button class="yel" type="button" data-a="home">${t.home}</button></div></div></div></div><div id="adslot"></div>`);
    if (d.pic) s.querySelector('.ph').prepend(d.pic); if (G.adEl) s.querySelector('#adslot').append(G.adEl); if (again) s.querySelector('.news').style.animation = s.querySelector('.card').style.animation = 'none'; if (!matchMedia('(pointer:coarse)').matches) this.focus('.go');
  }
  message(h, btn) { this.put('msg', 'dim', `<div class="card"><h2>${h}</h2><div class="btns">${btn}</div></div>`); }
  // ------------------------------------------------------------- in the run
  hud(on) { $('#hud').hidden = !on; $('#bPause').setAttribute('aria-label', this.t.pause); if (on) { this.last = {}; for (const k in this.pw) this.pw[k].remove(); this.pw = {}; } else { this.hint(''); this.bubble(''); } }
  tick(sim) {
    const L = this.last, sc = sim.score; if (sc !== L.sc) { $('#score').textContent = sc; L.sc = sc; } if (sim.cabs !== L.c) { $('#cabs b').textContent = sim.cabs; if (L.c !== undefined) { const c = $('#cabs'); c.classList.remove('bump'); void c.offsetWidth; c.classList.add('bump'); } L.c = sim.cabs; } if (sim.mult !== L.m) { $('#mult').textContent = 'х' + sim.mult; $('#mult').hidden = sim.mult < 2; L.m = sim.mult; }
    for (const k in sim.pow) { const v = sim.pow[k]; let e = this.pw[k]; if (v > 0) { if (!e) { e = this.pw[k] = el('div', 'pw', IC[k]); $('#pow').append(e); } const f = Math.round(v / sim.powMax[k] * 60) / 60; if (e.f !== f) { e.style.setProperty('--p', f * 100 + '%'); e.f = f; e.classList.toggle('low', v < 1.6); } } else if (e) { e.remove(); delete this.pw[k]; } }
  }
  toast(s, cls = '', ms = 1900) { const b = $('#toast'), d = el('div', cls); d.textContent = s; if (cls === 'ok') d.insertAdjacentHTML('afterbegin', IC.ok); b.append(d); while (b.children.length > 1) b.firstChild.remove(); setTimeout(() => d.classList.add('out'), ms); setTimeout(() => d.remove(), ms + 300); }
  pop(s, x, y, c) { const f = $('#fx'), e = el('span'); e.textContent = s; e.style.left = x + 'px'; e.style.top = y + 'px'; if (c) e.style.color = c; f.append(e); setTimeout(() => e.remove(), 820); }
  clear() { $('#fx').innerHTML = ''; $('#toast').innerHTML = ''; }
  flash() { const f = el('div', 'flash'); $('#fx').append(f); setTimeout(() => f.remove(), 400); }
  hint(k) { const h = $('#hint'); if (this.hk === k) return; this.hk = k; h.className = k ? k + ' on' : ''; if (k) h.innerHTML = `<div class="hoof">${k === 'L' ? IC.side : IC.way}</div><b>${(matchMedia('(pointer:coarse)').matches ? this.t.hint : this.t.hintK)[k]}</b>`; }
  count(n) { const h = $('#hint'); this.hk = n ? 'c' : ''; h.className = n ? 'on' : ''; h.innerHTML = n ? `<div id="count">${n}</div>` : ''; }
  bubble(s) { const b = $('#bub'); if (s) { b.textContent = s; this.bw = b.offsetWidth; this.bh = b.offsetHeight; } b.classList.toggle('on', !!s); }
  bubbleAt(x, y, w, h) { const X = Math.max(8, Math.min(w - this.bw - 8, x - this.bw / 2)), Y = h - this.bh - 14; $('#bub').style.transform = `translate(${Math.round(X)}px,${Math.round(Y)}px)`; }
  static fallback(lang) { const t = TXT[lang]; $('#ui').innerHTML = `<section class="scr dim"><div class="card"><h2>${t.title1} ${t.title2}</h2><p>${t.noGL}</p><div class="btns"><a href="../selo/">${lang === 'ua' ? 'Село за 1 гривню' : 'Village for 1 Hryvnia'}</a><a href="../dida/">${lang === 'ua' ? 'Продай діда' : 'Sell Grandpa'}</a></div></div></section>`; }
}
