/* Продай діда / Sell Grandpa. Babai Games. Screens, input and animation. Rules live in economy.js. */
(function () {
  'use strict';
  const SG = window.SG, E = SG.economy, D = SG.data, A = SG.audio, ST = SG.storage, O = SG.outfits;
  SG.meta = { id: 'sell-grandpa', title: ['Продай діда', 'Sell Grandpa'], version: '4.0', studio: 'Babai Games' };
  const $ = id => document.getElementById(id), rnd = Math.random, pick = list => list[Math.floor(rnd() * list.length)];
  const MIN_HOLD = 140, pic = name => (SG.img && SG.img[name]) || 'assets/images/' + name + '.webp'; // the one-file build puts pictures into SG.img
  const calm = window.matchMedia ? matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  let lang = ST.get('lang', 0) === 1 ? 1 : 0;            // 0 Ukrainian (default), 1 English
  let S = null, deal = null, screen = null, holding = false, pointer = null, pressedAt = 0, tickLeft = 0, mood = -1, bubble = null, timer = 0, pokes = 0;
  A.set(ST.get('sound', 1) !== 0);
  const T = p => p[lang], L = (ua, en) => lang ? en : ua;
  const BIG = [[1e15, 'квдрлн', 'quadrillion'], [1e12, 'трлн', 'trillion'], [1e9, 'млрд', 'billion']];
  const money = n => { const b = BIG.find(x => n >= x[0]); if (b) { const v = String(Math.floor(n / b[0] * 100) / 100); return (lang ? v : v.replace('.', ',')) + '\u00a0' + b[1 + lang] + '\u00a0₴'; } return digits(n) + '\u00a0₴'; };
  const digits = n => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, '\u00a0');
  // Three separate games, three separate saves. The main one keeps the key of the earlier versions.
  const SLOT = { main: 'state', daily: 'state.daily', endless: 'state.endless' }, save = () => ST.set(SLOT[S.mode], S);
  function open(mode) {
    const s = E.restore(ST.get(SLOT[mode], null)); if (!s || s.mode !== mode) return null;
    if (s.event !== null && s.event >= D.RETURNS.length) s.event = 0; s.seen = s.seen.filter(i => i < D.RETURNS.length); return s;
  }
  const emit = (type, more) => { try { dispatchEvent(new CustomEvent('babai', { detail: Object.assign({ game: SG.meta.id, type }, more) })); } catch (e) { /* only a hint for a page that embeds the game */ } };
  // achievement -> what comes with it
  const REWARD = { bargain: 'fisher', streak: 'cowboy', lunch: 'chef', winner: 'cossack', perfect: 'hero', star: 'king', million: 'tycoon', daily: 'koliada' }, INVITE = { streak: 'colonel', star: 'tourist' };
  let ach = ST.get('achievements', {}); if (!ach || typeof ach !== 'object' || Array.isArray(ach)) ach = {};
  const ACH = Object.keys(D.ACHIEVEMENTS), bestDays = () => { const b = ST.get('best', 0); return Number.isInteger(b) && b > 0 ? b : 0; };
  /* ---------- the player's album: guests, outfits, daily and endless records ---------- */
  const P = (raw => {
    const o = raw && typeof raw === 'object' ? raw : {}, map = x => (x && typeof x === 'object' && !Array.isArray(x) ? x : {}), n = x => (Number.isFinite(x) && x > 0 ? Math.floor(x) : 0), p = { guests: {}, outfits: { plain: 1 }, days: {}, daily: {}, back: n(o.back), teller: n(o.teller), farmer: n(o.farmer), top: { money: n(map(o.top).money), days: n(map(o.top).days) } };
    E.SECRETS.forEach(k => { if (map(o.guests)[k]) p.guests[k] = map(o.guests)[k] === 2 ? 2 : 1; }); Object.keys(D.OUTFITS).forEach(k => { if (map(o.outfits)[k]) p.outfits[k] = 1; }); E.SPECIALS.forEach(k => { if (map(o.days)[k]) p.days[k] = 1; });
    Object.keys(map(o.daily)).filter(k => /^\d{4}-\d\d-\d\d$/.test(k) && n(o.daily[k])).sort().slice(-60).forEach(k => { p.daily[k] = n(o.daily[k]); });
    p.wear = p.outfits[o.wear] ? o.wear : 'plain'; return p;
  })(ST.get('album', null));
  const keep = () => ST.set('album', P), later = (fn, ms) => { clearTimeout(timer); timer = setTimeout(fn, ms); };

  /* ---------- drawings ---------- */
  const INK = '#2a160a', PEN = 'stroke="' + INK + '" stroke-width="13" stroke-linejoin="round" stroke-linecap="round"';
  const WEAR = { // drawn over the Grandpa picture, 600 x 698
    glasses: '<g ' + PEN + '><path d="M150 190 300 200 470 190" fill="none" stroke-width="16"/><rect x="186" y="168" width="118" height="78" rx="30" fill="#191d2b"/><rect x="322" y="168" width="118" height="78" rx="30" fill="#191d2b"/></g><path d="m212 222 34-38M348 222l34-38" stroke="#fff" stroke-width="11" stroke-linecap="round" opacity=".75"/>',
    blogger: '<g ' + PEN + '><path d="M118 238C96 40 220-26 305-24S512 40 492 238" fill="none" stroke-width="40"/><path d="M118 238C96 40 220-26 305-24S512 40 492 238" fill="none" stroke="#7a45d6" stroke-width="17"/><rect x="78" y="180" width="62" height="120" rx="28" fill="#ff4d8d"/><rect x="470" y="180" width="62" height="120" rx="28" fill="#ff4d8d"/><path d="M108 296q6 78 92 74" fill="none"/><circle cx="208" cy="370" r="17" fill="#ff4d8d"/><path d="M556 700 520 470" stroke-width="24"/><rect x="462" y="330" width="100" height="164" rx="17" fill="#222838" transform="rotate(8 512 412)"/><rect x="486" y="386" width="54" height="30" rx="8" fill="#e8372c" stroke="none" transform="rotate(8 512 412)"/></g>',
    hat: '<g ' + PEN + '><path d="M168 62C176-86 236-106 306-102s132 26 138 164z" fill="#f2c14e"/><path d="M168 62c4-20 4-34 8-52 70 26 190 26 260 0 4 20 6 36 8 52-70 28-206 28-276 0z" fill="#c9302c"/><path d="M40 72C70 26 150 42 306 46S548 26 574 72c-60 58-460 58-534 0z" fill="#f2c14e"/><path d="M96 74q210 34 420 0" fill="none" stroke="#b98222" stroke-width="7"/></g>',
    medal: '<g ' + PEN + '><path d="m404 468-34 92 44 12 26-70 26 70 44-12-34-92z" fill="#1f6fb5"/><circle cx="440" cy="600" r="54" fill="#ffcf33"/></g><path d="m440 566 10 22 24 3-17 17 4 24-21-12-21 12 4-24-17-17 24-3z" fill="#b87600"/>',
    accordion: '<image href="' + pic('item_accordion') + '" x="118" y="500" width="290" height="250"/>'
  };
  const ownPics = list => (list || []).map(q => '<image href="' + pic(q[0]) + '" x="' + q[1] + '" y="' + q[2] + '" width="' + q[3] + '" height="' + q[4] + '"/>').join('');
  const WEAR_ORDER = ['medal', 'accordion', 'blogger', 'glasses', 'hat'], UP_IDS = E.UPGRADES.map(u => u.id);
  const ICON = { hat: '30 -125 555 260', medal: '340 450 200 220', accordion: '110 495 305 260', glasses: '140 130 340 150', blogger: '60 -60 520 580' };
  const icon = id => '<svg viewBox="' + ICON[id] + '">' + WEAR[id] + '</svg>';
  const grandpaHtml = (level, anim, wear) => { const o = O.OUTFITS[wear || P.wear]; return '<div class="body ' + (anim || 'breathe') + '"><img src="' + pic('grandpa') + '" alt="' + L('Дід', 'Grandpa') + '"><svg viewBox="0 0 600 698">' + (o ? '<g data-outfit="' + (wear || P.wear) + '">' + o.svg + ownPics(o.pics) + '</g>' : WEAR_ORDER.filter(id => UP_IDS.indexOf(id) < level).map(id => '<g data-wear="' + id + '">' + WEAR[id] + '</g>').join('')) + '</svg></div>'; };
  const personHtml = (img, anim) => '<div class="body ' + anim + '"><img src="' + pic(img) + '" alt=""><svg viewBox="0 0 100 116"></svg><svg class="steam" viewBox="0 0 100 116"></svg>' + (O.PROPS[img] ? '<svg viewBox="0 0 600 698">' + O.PROPS[img] + '</svg>' : '') + '</div>';

  // Faces: 0 calm, 1 uneasy, 2 angry, 3 happy. They show only what the patience bar already shows.
  function faceSvg(f, m) {
    if (!f || !m) return '';
    const R = 116, k = f.s, a = f.x[0] * 100, b = f.x[1] * 100, y = f.y * R, br = f.brow * R, w = 7.5 * k;
    if (m === 3) return [a - 4, b + 4].map(x => '<ellipse cx="' + x + '" cy="' + (y + 10) + '" rx="6" ry="3.600" fill="#ff5a5a" opacity=".55"/>').join('') + '<g fill="#ffcf33" stroke="' + INK + '" stroke-width="1.300">' + [[a - 26, y - 20, 1], [b + 24, y - 16, 1.25], [b + 28, y + 12, .8]].map(q => '<path transform="translate(' + q[0] + ' ' + q[1] + ') scale(' + q[2] + ')" d="m0-7 2 5 5 2-5 2-2 5-2-5-5-2 5-2z"/>').join('') + '</g>';
    const tilt = m === 2 ? 4.2 : 1.8, drop = m === 2 ? 2.4 : 0.4;
    let h = '<g stroke="' + INK + '" stroke-width="' + (m === 2 ? 4.4 : 3.4) * k + '" stroke-linecap="round"><path d="M' + (a - w) + ' ' + (br + drop - tilt * .5) + 'L' + (a + w * .9) + ' ' + (br + drop + tilt) + 'M' + (b + w) + ' ' + (br + drop - tilt * .5) + 'L' + (b - w * .9) + ' ' + (br + drop + tilt) + '"/></g>';
    h += '<path d="M' + (b + 13) + ' ' + (br - 7) + 'q-5 8 0 10 5-2 0-10z" fill="#7fd0ff" stroke="' + INK + '" stroke-width="1.200"/>';
    if (m === 2) h = '<ellipse cx="' + (a + b) / 2 + '" cy="' + (y + 5) + '" rx="22" ry="17" fill="#ff1e0a" opacity=".3"/>' + h;
    return h;
  }
  // Steam is its own light layer: animating it inside the face made Safari redraw the whole person.
  const steamSvg = f => { const R = 116, a = f.x[0] * 100, b = f.x[1] * 100, y = f.y * R; return '<g fill="#fff" stroke="' + INK + '" stroke-width="1.300">' + [[a - 27, -1], [b + 27, 1]].map(q => '<path d="M' + q[0] + ' ' + (y - 6) + 'q' + 6 * q[1] + '-9 ' + 13 * q[1] + '-4 ' + 8 * q[1] + ' 1 ' + 4 * q[1] + ' 7 ' + -6 * q[1] + ' 6 ' + -17 * q[1] + '-3z"></path>').join('') + '</g>'; };
  function setMood(m) {
    if (!deal || m === mood) return; mood = m;
    const p = deal.person;
    if (deal.enc.k !== 'buy' && deal.enc.who === 'goat') { const im = document.querySelector('#who img'); im.src = pic([deal.face || 'goat', 'goat_annoyed', 'goat_angry', 'goat_happy'][m]); }
    const svg = document.querySelector('#who svg'), st = document.querySelector('#who .steam'); st.innerHTML = m === 2 && p.face ? steamSvg(p.face) : '';
    if (svg) svg.innerHTML = p.face ? faceSvg(p.face, m) : (m === 3 && p.id === 'edik' ? faceSvg({ x: [0.38, 0.62], y: 0.3, brow: 0.2, s: 1 }, 3) : '');
  }

  /* ---------- small effects ---------- */
  function pop(text, kind) { const e = document.createElement('div'); e.className = 'pop ' + (kind || ''); e.textContent = text; $('fx').appendChild(e); setTimeout(() => e.remove(), 1300); }
  function burst(box, n, coins, near) {
    if (calm.matches) return;
    const colors = ['#ffcf33', '#1f6fb5', '#d5342a', '#2f9e3f', '#fff6df', '#ff4d8d'];
    for (let i = 0; i < n; i++) {
      const e = document.createElement(coins ? 'img' : 'i'); e.className = 'bit' + (coins ? '' : ' c'); if (coins) { e.src = pic('item_coin'); e.alt = ''; }
      const a = rnd() * 6.28, r = 90 + rnd() * 170;
      e.style.cssText = '--x:' + (coins ? 45 : rnd() * 100) + '%;--y:' + (coins ? 50 : -5) + '%;--dx:' + (coins ? Math.cos(a) * r : rnd() * 120 - 60) + 'px;--dy:' + (near ? 60 + rnd() * 120 : coins ? Math.sin(a) * r + 90 : 300 + rnd() * 300) + 'px;--r:' + (rnd() * 900 - 450) + 'deg;--d:' + (coins ? .8 + rnd() * .5 : 1.4 + rnd() * 1.8) + 's;--c:' + pick(colors);
      box.appendChild(e); setTimeout(() => e.remove(), 3400);
    }
  }
  // Coins fly from the price tag into the purse at the top.
  function coinsToPurse(n) {
    if (calm.matches || !Element.prototype.animate) return;
    const app = $('app').getBoundingClientRect(), a = $('tag').getBoundingClientRect(), b = $('money').getBoundingClientRect();
    for (let i = 0; i < n; i++) {
      const e = document.createElement('img'); e.src = pic('item_coin'); e.alt = ''; e.className = 'coin'; $('app').appendChild(e);
      const x = a.left - app.left + a.width * (0.2 + 0.6 * rnd()), y = a.top - app.top, X = b.left - app.left + 20 + rnd() * 50, Y = b.top - app.top + 2, mid = x + (rnd() - 0.5) * 220;
      const m = e.animate([{ transform: 'translate(' + x + 'px,' + y + 'px) scale(.4)' }, { transform: 'translate(' + mid + 'px,' + (y - 70 - rnd() * 90) + 'px) scale(1.15) rotate(180deg)', offset: 0.4 }, { transform: 'translate(' + X + 'px,' + Y + 'px) scale(.6) rotate(420deg)' }], { duration: 620 + i * 38, easing: 'cubic-bezier(.4,0,.6,1)', fill: 'both' });
      m.onfinish = m.oncancel = () => e.remove();
    }
  }
  const notes = []; let noting = false, loud = false, noteTimer = 0;
  // After the last deal nothing pops up over the ending: everything goes to the summary, where nobody has to hurry.
  const over = () => /^(final|end[ABC]|over|result)$/.test(S.phase);
  function toast(text, art, ms) { if (over() && !ms) { if (!art) gained({ k: 'note', t: text }); return; } notes.push([text, art, ms]); if (!noting) nextNote(); }
  function gained(x) { S.gains = S.gains || []; if (S.gains.length < 80 && !(x.id && S.gains.some(y => y.k === x.k && y.id === x.id))) { S.gains.push(x); save(); } }
  function hush() { notes.splice(0).forEach(n => { if (n[2]) toast(n[0], n[1], n[2]); else if (!n[1]) gained({ k: 'note', t: n[0] }); }); if (noting && !loud) { clearTimeout(noteTimer); noting = false; $('toast').className = ''; if (notes.length) nextNote(); } }
  function nextNote() {
    const n = notes.shift(), t = $('toast'); noting = !!n; if (!n) return; const art = n[1]; loud = !!n[2];
    t.innerHTML = (art ? '<div class="medal">' + (art === true ? STAR : art) + '</div>' : '') + '<span></span>'; t.lastChild.textContent = T(n[0]); t.className = 'on' + (art ? ' star' : ''); if (art) burst(t, 12, false, true);
    noteTimer = setTimeout(() => { t.className = art ? 'star' : ''; noteTimer = setTimeout(nextNote, 240); }, n[2] || (art ? 2500 : 1900));
  }
  const STAR = '<svg viewBox="0 0 24 24"><path d="m12 2 3 7 7.500 .500-5.800 4.800 1.900 7.300L12 17.500l-6.600 4.100 1.900-7.300L1.500 9.500 9 9z"/></svg>';
  function unlockOutfit(id) { if (P.outfits[id]) return; P.outfits[id] = 1; keep(); gained({ k: 'outfit', id }); const n = D.OUTFITS[id][0]; toast(['Новий костюм: ' + n[0], 'New outfit: ' + n[1]], '<div class="mini">' + grandpaHtml(0, '', id) + '</div>'); if (Object.keys(D.OUTFITS).every(k => P.outfits[k])) award('closet'); }
  function invite(id) { if (P.guests[id]) return; P.guests[id] = 1; keep(); gained({ k: 'guest', id }); const n = D.PEOPLE[id].name; toast(['Скоро прийде: ' + n[0], 'Coming soon: ' + n[1]], '<div class="mini">' + personHtml(id, '') + '</div>'); }
  function met(id) { if (P.guests[id] === 2) return; P.guests[id] = 2; keep(); if (E.SECRETS.every(k => P.guests[k] === 2)) award('guests'); }
  function award(id) { if (ach[id]) return; ach[id] = 1; ST.set('achievements', ach); gained({ k: 'award', id }); const a = D.ACHIEVEMENTS[id][0]; toast(['Досягнення: ' + a[0], 'Achievement: ' + a[1]], true); if (!over()) A.award(); emit('achievement', { id }); if (REWARD[id]) unlockOutfit(REWARD[id]); if (INVITE[id]) invite(INVITE[id]); }
  const fill = (p, o) => T(p).replace(/\{(\w+)\}/g, (x, k) => o[k]);
  const named = x => T(D.GOODS[x.id]) + ' (' + money(x.value) + ')';
  // Lines that exist as recordings, by their Ukrainian text.
  const VOICE = { 'Оце торг! Моя школа!': 'g_great', 'Танцюють усі!': 'g_dance', 'Я ж казав: відпускай!': 'g_letgo', 'Тільки не козі! Вона хропе!': 'g_notgoat', 'Тихо! Не дихай на нього!': 'g_quiet', 'Лоскотно!': 'g_tickle', 'Дорожче! Я ще ого-го!': 'g_higher', 'Я вдома! Сумували?': 'g_home', 'Швиденько, у мене борщ на плиті!': 'k_quick', 'Ой, серце!': 'k_heart', 'Тримай, дитино, і пиріжок візьми.': 'k_pie', 'Та щоб тобі дощ на сіно!': 'k_rain' };
  const speak = text => { const v = VOICE[text[0]]; if (v) A.voice(v, lang); };
  function restart(el, cls) { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); }
  function talk(text) { bubble.text = text; speak(text); renderBubble(); restart($('bubble'), 'jolt'); }
  let gsayText = null, gsayTimer = 0;
  function grandpaSays(text) { gsayText = text; speak(text); $('gsay').textContent = T(text); $('gsay').classList.add('on'); clearTimeout(gsayTimer); gsayTimer = setTimeout(() => $('gsay').classList.remove('on'), 2300); }
  function renderBubble() { if (!bubble) return; $('bubble').firstChild.textContent = T(bubble.name) + (bubble.trait ? '. ' + T(bubble.trait) : ''); $('bubble').lastChild.textContent = T(bubble.text); const w = $('bubble').children[1], t = deal ? twistText() : ''; w.textContent = t; w.hidden = !t; }

  /* ---------- top bar and texts ---------- */
  let shown = -1, rollFrom = 0, rollAt = 0;
  function rollMoney(now) { if (shown === S.money || shown < 0) return; const k = calm.matches ? 1 : E.clamp((now - rollAt) / 480, 0, 1); shown = k >= 1 ? S.money : Math.round(rollFrom + (S.money - rollFrom) * k * (2 - k)); $('money').textContent = money(shown); }
  function twistText() {
    const c = deal.enc, a = []; if (S.special) a.push(T(D.SPECIALS[S.special].name)); if (c.ev && D.TWISTS[c.ev]) a.push(fill(D.TWISTS[c.ev], { g: c.gift ? named(c.gift) : '' }));
    if (c.ad) a.push(L('Бачили рекламу Олесі: одразу дають більше', 'Saw Olesia’s ad: opens higher')); if (c.rush) a.push(L('Едік налякав покупця: терпіння менше', 'Edik scared the buyer: less patience'));
    if (c.reveal) a.push(L('Огірки кажуть: піде на позначці', 'Cucumbers say: leaves at the mark')); if (!a.length && c.k === 'buy' && c.item.id === S.hot) a.push(L('Сьогодні такий товар продаси вдвічі дорожче!', 'You can sell this for double today!'));
    return a.join('. ');
  }
  function renderTop() {
    if (shown < 0) { shown = S.money; $('money').textContent = money(shown); } else if (shown !== S.money) { rollFrom = shown; rollAt = performance.now(); restart($('money'), S.money > shown ? 'bump' : 'dip'); }
    $('day').innerHTML = S.mode === 'daily' ? L('День ', 'Day ') + S.day + '/' + E.DAILY.days : L('День ', 'Day ') + S.day + (S.mode === 'endless' ? '<i class="lives" role="img" aria-label="' + L('Можна зірвати угод: ', 'Deals you may lose: ') + S.lives + '">' + [0, 1, 2].map(i => '<u class="' + (i < S.lives ? 'ok' : '') + '"></u>').join('') + '</i>' : ''); $('money').classList.toggle('long', S.money >= 1e6);
    $('goal').firstElementChild.style.width = 100 * (S.mode === 'daily' ? E.clamp(S.day / E.DAILY.days, 0, 1) : S.mode === 'endless' ? E.clamp(S.money / Math.max(1, P.top.money), 0, 1) : E.clamp(Math.log(Math.max(1, S.money)) / Math.log(E.GOAL), 0, 1)) + '%';
    $('stage').dataset.sky = S.special || (S.mode === 'endless' ? 'endless' : '');
    $('lang').textContent = lang ? 'УКР' : 'EN'; $('lang').setAttribute('aria-label', lang ? 'Switch to Ukrainian' : 'Перемкнути на англійську');
    $('sound').classList.toggle('off', !A.on); $('sound').setAttribute('aria-label', A.on ? L('Вимкнути звук', 'Mute') : L('Увімкнути звук', 'Unmute')); $('home').setAttribute('aria-label', L('Меню', 'Menu'));
    document.documentElement.lang = lang ? 'en' : 'uk'; document.title = L('Продай діда', 'Sell Grandpa');
const contest = S.quest && deal && deal.sell && !deal.closed;
    $('board').innerHTML = contest ? L('Конкурс: від ', 'Contest: over ') + money(deal.fair * E.CONTEST) + '<b>+' + money(S.quest) + '</b>' : S.hot ? '<img src="' + pic('item_' + S.hot) + '" alt="">' + L('Попит дня: ', 'Hot today: ') + T(D.GOODS[S.hot]) + '<b>' + L('продаж ×2', 'sells ×2') + '</b>' : L('Мета: мільйон гривень', 'Goal: one million hryvnias');
    $('bag').innerHTML = S.inv.length ? '<span>' + L('Товар', 'Goods') + '</span>' + S.inv.map(x => '<img src="' + pic('item_' + x.id) + '" alt="' + T(D.GOODS[x.id]) + '"' + (x.id === S.hot ? ' class="hot"' : '') + '>').join('') : '';
  }
  function renderDealTexts() {
    if (!deal) return; const k = deal.enc.k; renderBubble();
    $('ref').textContent = (k === 'grandpa' ? L('нормальна ціна за діда: ', 'fair price for Grandpa: ') : T(D.GOODS[deal.enc.item.id]) + (deal.hot ? L(', з попитом ×2: ', ', hot today ×2: ') : L(', на базарі: ', ', market price: '))) + money(deal.fair);
    $('plabel').firstChild.textContent = L('Терпіння', 'Patience'); $('plabel').lastChild.textContent = L('у червоному може піти', 'in the red they may leave');
    $('hold').firstChild.textContent = holding ? L('Відпусти!', 'Release!') : L('Тримай', 'Hold');
    $('hold').lastChild.textContent = deal.sell ? (holding ? L('і продаси за цю ціну', 'and sell at this price') : L('Відпустиш, і продано', 'Release to sell')) : (holding ? L('і купиш за цю ціну', 'and buy at this price') : L('Відпустиш, і куплено', 'Release to buy'));
    $('skip').textContent = k === 'buy' ? L('Не треба', 'No, thanks') : k === 'sell' ? L('Не продам', 'Not selling') : L('Дід сьогодні вдома', 'Keep Grandpa home');
    $('skip').style.visibility = S.day === 1 ? 'hidden' : 'visible'; renderCoach();
  }
  /* The first purchase shows itself: a hand presses the button, the price slides down and patience melts. Gone after the first thing bought. */
  let taught = 1;
  const coaching = () => !taught && !!deal && !deal.closed && deal.enc.k === 'buy';
  function renderCoach() {
    const c = coaching(), late = c && holding && deal.t > deal.rule.safe * 0.6 && deal.price <= S.money; $('desk').classList.toggle('coach', c); $('desk').classList.toggle('live', c && holding); $('desk').classList.toggle('now', late); $('tip').hidden = !c; if (!c) return;
    const t = late ? L('Досить дешево? Відпускай!', 'Cheap enough? Let go!') : L('Тримай: ціна падає', 'Hold: the price drops'); if ($('tip').firstChild.textContent !== t) $('tip').firstChild.textContent = t;
    $('plabel').firstChild.textContent = L('Терпіння тане', 'Patience melts');
  }
  function renderPrice() {
    const p = E.priceAt(deal, deal.t), q = p / deal.fair; deal.price = p; $('price').textContent = money(p);
    $('price').className = deal.sell ? (q >= 1.1 ? 'hi' : q < 0.9 ? 'lo' : '') : (q <= 0.75 ? 'hi' : q > 0.95 ? 'lo' : '');
    const danger = deal.t >= deal.rule.safe && !deal.closed; $('patience').classList.toggle('danger', danger); $('stage').style.setProperty('--danger', danger ? (0.35 + 0.65 * E.clamp((deal.t - deal.rule.safe) / (deal.rule.max - deal.rule.safe), 0, 1)).toFixed(2) : 0);
    $('patience').firstElementChild.style.setProperty('--t', 100 * E.clamp(deal.t / deal.rule.max, 0, 1) + '%'); if (!taught) renderCoach();
  }

  /* ---------- a deal ---------- */
  function next(quiet) {
    clearTimeout(timer); screen = null; $('over').hidden = true; $('over').innerHTML = ''; $('app').classList.remove('cover'); $('app').dataset.scene = ''; $('home').style.visibility = '';
    if (S.phase === 'final') return finale(); if (/^end[ABC]$/.test(S.phase)) return ending(S.phase); if (S.phase === 'over' || S.phase === 'result') return finish();
    if (S.phase === 'dayend') return dayEnd(); if (S.special && !S.told) return announce(true);
    const enc = E.current(S, rnd); if (!enc) { closeDay(); return S.phase === 'dayend' ? dayEnd(true) : next(); }
    save(); if (enc.k === 'event') return choice(true);
    deal = E.makeDeal(S, enc, rnd); renderTop(); holding = false; mood = -1; tickLeft = 0;
    const k = enc.k, seller = k === 'buy' ? D.SELLERS[enc.who] : null, person = seller || Object.assign({ id: enc.who }, D.PEOPLE[enc.who]), lines = seller ? D.SELLER_LINES : person;
    deal.person = person; deal.lines = lines; deal.drama = [0.3 + rnd() * 0.25, 0.7 + rnd() * 0.15]; deal.spoke = 0;
    bubble = { name: person.name, trait: seller ? ['Ціна падає, поки торгуєшся', 'The price drops while you haggle'] : person.trait, text: pick(k === 'grandpa' ? D.GRANDPA.ask : lines.ask) };
    if (enc.who === 'goat') { const taste = enc.k === 'sell' && D.GOAT_TASTE[enc.item.id]; if (taste && rnd() < 0.75) bubble.text = taste; deal.face = enc.ev === 'full' ? 'goat_sly' : enc.k === 'sell' && ['cabbage', 'field', 'moon', 'socks'].includes(enc.item.id) ? 'goat_love' : enc.k === 'sell' && ['goose', 'cow', 'tv', 'dinosaur'].includes(enc.item.id) ? 'goat_wow' : 'goat'; }
    if (P.guests[enc.who]) met(enc.who); if (S.quest === 0 && !seller) speak(bubble.text);
    const w = $('who'); w.className = ''; w.innerHTML = (enc.ev === 'friend' || enc.ev === 'cousin' ? '<img class="pal" src="' + pic(enc.ev === 'cousin' ? 's24' : 's34') + '" alt="">' : '') + personHtml(seller ? seller.img : enc.who, person.anim); void w.offsetWidth; w.className = 'in';
    $('gp').className = k === 'grandpa' ? 'sale' : ''; $('gp').innerHTML = grandpaHtml(S.level); $('gsay').classList.remove('on');
    const g = $('good'); g.style.transition = 'none'; g.className = ''; g.innerHTML = k === 'grandpa' ? '' : '<img src="' + pic('item_' + enc.item.id) + '" alt="' + T(D.GOODS[enc.item.id]) + '">'; void g.offsetWidth; g.style.transition = ''; if (k !== 'grandpa') g.className = 'in';
    $('patience').firstElementChild.style.setProperty('--r', 100 * (1 - deal.rule.safe / deal.rule.max) + '%');
    $('mark').hidden = !enc.reveal; $('mark').style.transform = 'rotate(' + 360 * (1 - deal.leaveAt / deal.rule.max) + 'deg)'; $('stage').classList.toggle('rain', enc.ev === 'rain');
    $('hold').classList.remove('on'); $('hold').classList.toggle('hint', S.day <= 2); setMood(0); renderDealTexts(); renderPrice();
    if (!seller && enc.who === 'goat') A.goat(deal.face === 'goat_love' ? 'love' : deal.face === 'goat_wow' ? 'mad' : 'hi'); if (enc.ev) A.event();
    const walk = enc.ev === 'goatwalk'; $('chick').firstChild.src = pic(walk ? 'goat' : 'item_chicken'); $('chick').className = '';
    if (walk) restart($('chick'), 'stroll'); else if (rnd() < 0.3) { $('chick').classList.add('on'); setTimeout(() => $('chick').classList.remove('on'), 1500); }
    if (!quiet) greet(enc);
  }
  // Grandpa notices who came and what is on the counter.
  function greet(enc) {
    const G = D.GRANDPA, x = rnd(), say = k => grandpaSays(pick(G[k])); if (S.paid) { S.paid = 0; return say('paid'); }
    const combo = G.combo[enc.who + '+' + P.wear] || (enc.item && G.combo[enc.who + '+' + enc.item.id]); if (combo && x < 0.7) return grandpaSays(combo);
    if (S.money === 0) { award('zero'); return say('broke'); } if (S.inv.length >= 6 && x < 0.6) return say('full'); if (S.fails >= 2 && x < 0.4) return say('fails');
    if (S.mode === 'endless' && x < 0.2) return say('endless');
    if (enc.who === 'goat' && x < 0.7) return say(enc.k === 'grandpa' ? 'goatBuys' : x < 0.35 ? 'goat' : S.run.goat > 1 ? 'goatFriend' : 'goatAngry');
    if (enc.k !== 'grandpa' && E.tierOf(enc.item.value) >= 4 && x < 0.45) return say('dear');
    if (deal.hot && x < 0.5) return say('hot'); if (G.about[enc.who] && x < (E.BUYERS[enc.who] && E.BUYERS[enc.who].secret ? 0.8 : 0.22)) grandpaSays(G.about[enc.who]);
  }
  function press() {
    if (!deal || deal.closed || holding || screen) return false;
    A.unlock(); holding = true; pressedAt = performance.now(); $('hold').classList.add('on'); $('hold').classList.remove('hint'); renderDealTexts(); return true;
  }
  // The finger was taken away by the system (call, notification, lost focus): nothing is sold or bought.
  function abort() { if (!holding) return; holding = false; pointer = null; $('hold').classList.remove('on'); $('who').classList.remove('shake'); if (deal && !deal.closed) { deal.enc.t = deal.t; save(); renderDealTexts(); } }
  function release() {
    if (!holding || !deal || deal.closed) return; const price = deal.price, quick = performance.now() - pressedAt < MIN_HOLD && deal.t < 0.3; abort();
    if (quick) { grandpaSays(['Тримай кнопку довше!', 'Hold the button longer!']); return; }
    const d = deal, res = E.settle(S, d, price);
    if (!res.ok) { if (res.reason === 'money') { A.sad(); pop(L('Не вистачає!', 'Not enough!'), 'bad'); grandpaSays(['Торгуйся далі, буде дешевше!', 'Keep haggling, it gets cheaper!']); } return; }
    save(); if (!d.sell && !taught) { taught = 1; ST.set('taught', 1); } renderCoach(); const q = price / d.fair, great = d.sell ? q >= 1.3 : q <= 0.55, G = D.GRANDPA;
    setMood(3); talk(pick(d.lines.yes)); $('who').className = 'happy'; A.coins(great); pop((d.sell ? '+' : '−') + money(price), d.sell ? '' : 'out');
    if (d.enc.k === 'grandpa') $('gp').className = 'gone'; else $('good').className = d.sell ? 'toWho' : 'toBag';
    if (d.sell) coinsToPurse(great ? 12 : 6); if (great && d.enc.k !== 'grandpa') $('gp').className = 'party';
    if (S.streak === 5) grandpaSays(pick(G.streak)); else if (d.enc.k === 'grandpa') { if (rnd() < 0.6) grandpaSays(pick(G.sold)); } else if (great) grandpaSays(pick(G.great)); else if (d.sell && q < 0.85 && rnd() < 0.6) grandpaSays(pick(G.low));
    if (res.bonus) toast(['Старий борг: +' + money(res.bonus), 'Old debt: +' + money(res.bonus)]);
    if (res.gift) toast(['У подарунок: ' + D.GOODS[res.gift.id][0], 'Thrown in: ' + D.GOODS[res.gift.id][1]]);
    if (res.prize) { toast(['Конкурс виграно: +' + money(res.prize), 'Contest won: +' + money(res.prize)]); burst($('fx'), 30, false); award('winner'); } else if (res.missed) toast(['Конкурс виграв хтось інший', 'Someone else won the contest']);
    if (res.stamp) { A.stamp(); toast(res.stamp > 0 ? ['Інспектор задоволений: +' + money(res.stamp), 'The inspector approves: +' + money(res.stamp)] : ['Штраф за жадібність: −' + money(-res.stamp), 'Fined for greed: −' + money(-res.stamp)]); }
    if (res.omen) { const n = D.SPECIALS[res.omen].name; toast(['Зоряна бачить завтра: ' + n[0], 'Zoriana sees tomorrow: ' + n[1]]); }
    if (d.sell && d.enc.who === 'goat' && d.leaveAt - d.t <= E.SHAKE_TIME) award('tamer'); if (d.sell && price >= 100000) invite('rich'); if (d.sell && d.enc.who === 'farmer' && ++P.farmer) { keep(); if (P.farmer >= 5) unlockOutfit('farmer'); }
    if (d.enc.k === 'sell') { if (d.enc.item.id === 'moon') award('moon'); if (d.enc.item.id === 'rocket' || E.tierOf(d.enc.item.value) >= 6) unlockOutfit('space'); } if (d.enc.k === 'grandpa' && q >= 1.7) award('gold'); if (S.money === 0) award('zero');
    if (d.sell && d.leaveAt - d.t <= 0.3) award('perfect'); if (S.streak >= 5) award('streak'); if (d.enc.k === 'grandpa' && q >= 1.4) award('star'); if (!d.sell && q <= 0.5) award('bargain'); if (d.hot && price >= d.enc.item.value * 2) award('demand');
    if (great) { restart($('app'), 'quake'); burst($('fx'), d.sell ? 16 : 8, true); if (navigator.vibrate) navigator.vibrate(60); }
    renderTop(); later(next, S.phase === 'final' ? 1500 : 1300);
  }
  function walkOut() {
    const d = deal, res = E.drop(S, d, true); abort(); if (!res.ok) return; save(); renderCoach();
    setMood(2); talk(pick(d.lines.no)); const charge = d.enc.who === 'goat' && d.enc.k === 'grandpa'; $('who').className = 'x-' + (charge ? 'charge' : d.person.exit || 'walk'); A.sad(); if (d.enc.who === 'goat' && d.sell) A.goat('mad'); if (charge) setTimeout(() => restart($('gp'), 'poke'), 520);
    if (res.eaten) { A.crunch(); award('lunch'); $('good').className = 'eaten'; pop(L('З’їла!', 'Eaten!'), 'bad'); grandpaSays(['Смачного, рогата!', 'Bon appetit, horns!']); }
    else { pop(L('Задовго!', 'Too long!'), 'bad'); if (d.enc.k === 'grandpa') grandpaSays(pick(D.GRANDPA.unsold)); else { if (d.enc.k === 'buy') $('good').className = 'toWho'; if (rnd() < 0.6) grandpaSays(pick(D.GRANDPA.lost)); } }
    renderTop(); if (S.mode === 'endless') restart($('day'), 'hurt'); $('stage').style.setProperty('--danger', 0); later(next, S.phase === 'over' ? 2100 : 1650);
  }
  function refuse() {
    if (!deal || deal.closed || holding || screen || S.day === 1) return; const d = deal; if (!E.drop(S, d, false).ok) return; save(); renderCoach(); A.tap();
    $('who').className = 'x-' + (d.person.exit || 'walk'); if (d.enc.k === 'grandpa') grandpaSays(pick(D.GRANDPA.stay)); else $('good').className = d.sell ? 'home' : 'toWho'; later(next, d.enc.k === 'grandpa' ? 1300 : 750);
  }
  let last = 0;
  function frame(now) {
    const dt = Math.min(0.1, (now - last) / 1000); last = now; rollMoney(now);
    if (holding && deal && !deal.closed) {
      deal.t += dt; renderPrice(); const r = deal.rule, x = deal.t / deal.leaveAt; tickLeft -= dt;
      if (tickLeft <= 0) { tickLeft = 0.09; A.tick(deal.price / deal.fair); }
      if (deal.sell && !deal.green && deal.price >= deal.fair * 1.1) { deal.green = 1; restart($('tag'), 'leap'); }
      setMood(deal.t < r.safe * 0.55 ? 0 : deal.t < r.safe ? 1 : 2);
      const soon = r.cue !== 'none' && deal.leaveAt - deal.t <= E.SHAKE_TIME, drama = r.cue === 'drama' && deal.drama.some(q => x > q && x < q + 0.13);
      $('who').classList.toggle('shake', soon || drama);
      if (deal.enc.ev === 'selfie' && !deal.flash && deal.t > 0.5) { deal.flash = 1; restart($('stage'), 'flash'); }
      if (r.cue === 'count') { const n = Math.min(3, Math.floor((1.95 - (deal.leaveAt - deal.t)) / 0.65) + 1); if (n > (deal.count || 0)) { deal.count = n; if (n === 1) A.voice('c_count', lang, lang ? 1.17 : 1); bubble.text = D.COUNT[n - 1]; renderBubble(); restart($('bubble'), 'jolt'); } deal.spoke = 1; }
      if (deal.enc.jump && !deal.jumped && deal.t >= E.jumpAt(deal)) { deal.jumped = deal.spoke = 1; talk(pick(D.ZERO)); A.zero(); restart($('stage'), 'flash'); restart($('tag'), 'leap'); }
      if (!deal.spoke && deal.t > 0.7) { deal.spoke = 1; talk(pick(deal.enc.ev === 'full' ? deal.lines.hold.slice(0, 2) : deal.lines.hold)); if (rnd() < 0.55) grandpaSays(pick(deal.enc.k === 'grandpa' ? D.GRANDPA.hold : D.GRANDPA.goods)); }
      if (deal.t >= deal.leaveAt) walkOut();
    }
    requestAnimationFrame(frame);
  }

  /* ---------- screens ---------- */
  // Banner of the studio site: only at .../dida/ on the web, under the evening paper and the endings, never during a deal.
  const WEB = /^https?:$/.test(location.protocol) && /\/dida\/(index\.html)?$/.test(location.pathname);
  if (WEB) { const s = document.createElement('script'); s.src = '../ads.js?2'; s.async = true; document.head.appendChild(s); }
  const banner = () => { if (WEB && window.BabaiAds) $('over').appendChild(window.BabaiAds.slot(lang)); };
  function show(html, cls, noHome) { const o = $('over'); o.dataset.home = noHome ? 'no' : 'yes'; o.className = cls || ''; o.innerHTML = html; o.hidden = false; o.scrollTop = 0; $('app').classList.add('cover'); $('app').dataset.scene = cls || ''; $('home').style.visibility = o.dataset.home === 'no' ? 'hidden' : ''; renderTop(); }
  // A new screen ignores taps until the player pauses, so frantic tapping never buys an upgrade or skips an ending.
  let lockedUntil = 0;
  const guard = () => { lockedUntil = performance.now() + 450; };
  addEventListener('pointerdown', () => { if (performance.now() < lockedUntil) lockedUntil = performance.now() + 450; }, true);
  const on = (id, fn) => { const b = $(id); if (b) b.addEventListener('click', () => { A.unlock(); if (performance.now() >= lockedUntil) fn(b); }); };
  const T_ICON = { // tiles of the main menu
    daily: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 2v5M16 2v5m-7.500 8 2.500 2.500 4.500-5"/>', endless: '<path d="M7.500 8.500c-6 0-6 7.500 0 7.500 4.500 0 4.500-7.500 9-7.500 6 0 6 7.500 0 7.500-4.500 0-4.500-7.500-9-7.500z"/>',
    album: '<path d="M12 9V7a2.500 2.500 0 1 1 2.500-2.500M12 9 3 16.500c-1 1-.500 2.500 1 2.500h16c1.500 0 2-1.500 1-2.500z"/>', settings: '<path d="M4 7h9m5 0h2M4 17h2m5 0h9"/><circle cx="15.500" cy="7" r="2.500"/><circle cx="8.500" cy="17" r="2.500"/>', lock: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>', share: '<path d="M12 15V3m0 0L7.500 7.500M12 3l4.500 4.500M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7"/>' };
  const line = id => '<svg class="ln" viewBox="0 0 24 24">' + T_ICON[id] + '</svg>';
  const LOGO = '<span class="logo"><svg viewBox="0 0 40 40"><rect width="40" height="40" rx="11" fill="#2a160a"/><path d="M5 40C5 20 10 9 20 9s15 11 15 31z" fill="#6d3b1b"/><path d="m11 13-3-6 7 3m14 3 3-6-7 3" fill="#6d3b1b"/><ellipse cx="14.500" cy="22" rx="4.500" ry="5" fill="#ffcf33"/><ellipse cx="25.500" cy="22" rx="4.500" ry="5" fill="#ffcf33"/><circle cx="15.500" cy="23" r="2"/><circle cx="24.500" cy="23" r="2"/><path d="M14 31q6 4 12 0" fill="none" stroke="#fff6df" stroke-width="2" stroke-linecap="round"/></svg>Babai Games</span>';
  const ended = () => { const e = ST.get('ends', {}); return !!e && typeof e === 'object' && !!(e.endA || e.endB || e.endC); };
  const today = () => new Date().toISOString().slice(0, 10); // the same date for everybody, whatever the time zone
  const niceDate = k => { const d = new Date(k + 'T12:00:00Z'); try { return d.toLocaleDateString(lang ? 'en-GB' : 'uk-UA', { day: 'numeric', month: 'long', timeZone: 'UTC' }); } catch (e) { return k; } };
  const guestsNow = () => { const fresh = E.SECRETS.filter(k => P.guests[k] === 1); return fresh.length ? fresh : E.SECRETS.filter(k => P.guests[k]); };
  function start(state) { S = state; shown = S.money; $('money').textContent = money(shown); save(); next(); }

  // Shown on the menu, before the game starts, in both languages: without storage the chosen language is forgotten too.
  const NOSAVE = [
    ['Прогрес не збережеться', 'Браузер не дає записати гру: приватне вікно, заборонені cookie або скінчилося місце. Грати можна, але закриєш сторінку, і нове зникне.', 'Попередній прогрес на місці.', 'Перевірити ще раз'],
    ['Progress will not be saved', 'The browser will not let the game save: private window, blocked cookies or full storage. You can play, but close the page and new progress is gone.', 'Your earlier progress is still here.', 'Check again']];
  function noSave(going) {
    if (ST.persistent) return ''; const a = NOSAVE[lang], b = NOSAVE[1 - lang], old = !ST.closed && going;
    return '<div id="nosave" role="alert"><b>' + a[0] + '</b><span>' + a[1] + (old ? ' ' + a[2] : '') + '</span><small lang="' + (lang ? 'uk' : 'en') + '"><b>' + b[0] + '.</b> ' + (lang ? 'Закриєш сторінку, і нове зникне.' : 'Close the page and new progress is gone.') + (old ? ' ' + b[2] : '') + '</small>' + (ST.closed && going ? '' : '<button class="text" id="retry">' + a[3] + '</button>') + '</div>';
  }
  // only the latest word about saving matters: it replaces an earlier one at once
  ST.onchange(ok => { for (let i = notes.length; i--;) if (notes[i][2]) notes.splice(i, 1); if (loud && noting) { clearTimeout(noteTimer); noting = false; }
    toast(ok ? ['Прогрес знову зберігається', 'Progress is being saved again'] : ['Увага! Прогрес зараз не зберігається: браузер не дає записати', 'Careful! Progress is not being saved: the browser refuses to write'], false, 4500); if (screen === title) title(); });

  function title() {
    abort(); clearTimeout(timer); deal = null; S = open('main') || E.newState(); shown = S.money; $('money').textContent = money(shown); screen = title;
    const best = bestDays(), have = ACH.filter(id => ach[id]).length, going = S.day > 1 || S.phase !== 'play', free = ended(), done = P.daily[today()];
    const tile = (id, name, note, locked) => '<button class="tile' + (locked ? ' locked' : '') + '" id="t-' + id + '">' + line(locked ? 'lock' : id) + '<b>' + name + '</b><small>' + note + '</small></button>';
    show('<div class="pic home"><div class="rays"></div><h1>' + L('<span style="--n:6.1">Продай</span> <span style="--n:3.9">діда</span>', '<span style="--n:4">Sell</span> <span style="--n:7">Grandpa</span>') + '</h1><div class="p">' + personHtml('goat_sly', 'chew') + '</div><div class="p fl">' + grandpaHtml(S.level, 'breathe') + '<div class="price">1 ₴</div></div></div><div class="box"><p>' + (best ? L('Рекорд: мільйон за ', 'Best: a million in ') + days(best) : L('Тримай кнопку й торгуйся. Відпусти, поки покупець не втік. З однієї гривні зроби мільйон!', 'Hold the button to haggle. Release before the buyer runs off. Turn one hryvnia into a million!')) + '</p>' + noSave(going) + '<button class="go" id="play">' + (going ? L('Продовжити, день ', 'Continue, day ') + S.day : L('Продати діда', 'Sell Grandpa')) + '</button>' + (going ? '<button class="text" id="fresh">' + L('Почати спочатку', 'Start over') + '</button>' : '') +
      '<div class="tiles">' + tile('daily', L('Виклик дня', 'Daily'), done ? L('рекорд є', 'done') : L('новий!', 'new!')) + tile('endless', L('Без кінця', 'Endless'), free ? L('3 спроби', '3 tries') : L('після фіналу', 'after an ending'), !free) + tile('album', L('Альбом', 'Album'), have + '/' + ACH.length) + tile('settings', L('Звук', 'Sound'), L('і мова', '& language')) + '</div><div class="foot">' + LOGO + '<small>v' + SG.meta.version + '</small></div></div>', 'poster', true);
    on('retry', () => { if (ST.closed) { location.reload(); return; } ST.check() ? title() : restart($('nosave'), 'no'); });
    on('play', () => { A.tap(); if (S.day === 1 && S.phase === 'play') A.voice('g_sell', lang); next(); });
    on('fresh', b => { if (!b.dataset.sure) { b.dataset.sure = 1; b.classList.add('warn'); b.textContent = L('Точно? Гра почнеться з 1 ₴', 'Sure? The game restarts from 1 ₴'); return; } start(E.newState()); });
    on('t-daily', () => { A.tap(); dailyMenu(); }); on('t-album', () => { A.tap(); album('outfits'); }); on('t-settings', () => { A.tap(); settings(); });
    on('t-endless', b => { if (!free) { A.sad(); restart(b, 'no'); toast(['Спершу зароби мільйон і побач будь-який фінал', 'First make a million and see any ending']); return; } A.tap(); endlessMenu(); });
  }
  const backTo = fn => on('back', () => { A.tap(); fn(); }), BACK = () => '<button class="alt" id="back">' + L('Назад', 'Back') + '</button>';

  function dailyMenu() {
    abort(); deal = null; screen = dailyMenu; const k = today(), old = open('daily'), going = old && old.seed === k && old.phase !== 'result', last = Object.keys(P.daily).sort().slice(-4).reverse();
    show('<div class="pic"><div class="p">' + personHtml('mayor', 'breathe') + '</div><div class="p fl">' + grandpaHtml(0, 'sway') + '</div><div class="stamp blue">' + niceDate(k) + '</div></div><div class="box"><h2>' + L('Виклик дня', 'Daily challenge') + '</h2><p>' + L('5 днів і ' + money(E.DAILY.money) + ' на старті. Покупці, їхній настрій і події сьогодні в усіх однакові, а товар приносять по твоєму гаманцю. Скільки заробиш?', '5 days, ' + money(E.DAILY.money) + ' to start. Everyone gets the same buyers, moods and events today; the goods match your purse. How much can you make?') + '</p>' + (last.length ? '<div class="scores"><small>' + L('Твої рекорди на цьому пристрої', 'Your records on this device') + '</small>' + last.map(d => '<span' + (d === k ? ' class="now"' : '') + '>' + niceDate(d) + '<b>' + money(P.daily[d]) + '</b></span>').join('') + '</div>' : '') + '<button class="go" id="go">' + (going ? L('Продовжити, день ', 'Continue, day ') + old.day : P.daily[k] ? L('Побити рекорд', 'Beat the record') : L('Почати', 'Start')) + '</button>' + BACK() + '</div>', '', true);
    on('go', () => { A.tap(); start(going ? old : E.newState('daily', { seed: k })); }); backTo(title);
  }
  function endlessMenu() {
    abort(); deal = null; screen = endlessMenu; const old = open('endless'), going = old && old.phase !== 'over';
    show('<div class="pic"><div class="p">' + personHtml('goat_sly', 'chew') + '</div><div class="p fl">' + grandpaHtml(5, 'sway') + '</div></div><div class="box"><h2>' + L('Базар без кінця', 'Endless market') + '</h2><p>' + L('Мільйон у кишені, на прилавку стадіони й планети. Покупці щодня нетерплячіші. Зірвеш три угоди, і базар зачиняється.', 'A million in your pocket, stadiums and planets on the counter. Buyers get less patient every day. Lose three deals and the market closes.') + '</p>' + (P.top.money ? '<p>' + L('Рекорд: ', 'Best: ') + money(P.top.money) + ', ' + days(P.top.days) + '</p>' : '') + '<button class="go" id="go">' + (going ? L('Продовжити, день ', 'Continue, day ') + old.day : L('Відкрити базар', 'Open the market')) + '</button>' + BACK() + '</div>', '', true);
    on('go', () => { A.tap(); start(going ? old : E.newState('endless', { random: rnd, guests: guestsNow() })); }); backTo(title);
  }
  function settings() {
    screen = settings; const v = A.volume, row = (k, name) => '<label>' + name + '<input type="range" min="0" max="100" step="5" value="' + Math.round(v[k] * 100) + '" id="v-' + k + '"></label>';
    show('<div class="box all"><h2>' + L('Звук і мова', 'Sound and language') + '</h2><div class="sets">' + row('music', L('Музика й гомін базару', 'Music and market noise')) + row('fx', L('Звуки й коза', 'Sounds and the goat')) + row('voice', L('Голоси', 'Voices')) + '</div><button class="alt" id="mute">' + (A.on ? L('Вимкнути весь звук', 'Mute everything') : L('Увімкнути звук', 'Turn sound on')) + '</button><button class="alt" id="tongue">' + L('Switch to English', 'Перейти на українську') + '</button><p class="fine">' + LOGO + '<br>' + L('Продай діда ' + SG.meta.version + '. Гра не збирає даних і не потребує інтернету. Голоси й частину малюнків створено за допомогою ШІ.', 'Sell Grandpa ' + SG.meta.version + '. The game collects no data and needs no internet. Voices and some of the art were made with AI.') + '</p><button class="go" id="back">' + L('Назад', 'Back') + '</button></div>', '', true);
    ['music', 'fx', 'voice'].forEach(k => { const i = $('v-' + k); i.addEventListener('input', () => A.setVolume(k, i.value / 100)); i.addEventListener('change', () => { ST.set('volume', A.volume); A.unlock(); if (k === 'fx') A.goat('hi'); if (k === 'voice') A.voice('g_great', lang); }); });
    on('mute', () => { $('sound').click(); settings(); }); on('tongue', () => $('lang').click()); backTo(title);
  }
  // Outfits, guests and achievements in one place.
  function album(tab, note) {
    screen = () => album(tab, note); const tabs = [['outfits', L('Костюми', 'Outfits')], ['guests', L('Гості', 'Guests')], ['trophies', L('Нагороди', 'Awards')]]; let body = '';
    if (tab === 'outfits') { const ids = Object.keys(D.OUTFITS), pickd = note || P.wear, o = D.OUTFITS[pickd]; body = '<div class="look"><div class="p fl">' + grandpaHtml(5, 'breathe', pickd) + '</div><div><b>' + T(o[0]) + '</b><p>' + (P.outfits[pickd] ? L('«', '“') + T(o[2]) + L('»', '”') : L('Як отримати: ', 'How to get it: ') + low(T(o[1]))) + '</p></div></div><div class="grid">' + ids.map(k => '<button data-k="' + k + '" aria-label="' + T(D.OUTFITS[k][0]) + '" class="' + (P.outfits[k] ? '' : 'dark') + (k === P.wear ? ' on' : '') + '"><div class="fl">' + grandpaHtml(k === 'plain' ? 2 : 0, '', k) + '</div></button>').join('') + '</div>'; }
    if (tab === 'guests') body = '<ul>' + E.SECRETS.map(k => { const q = D.PEOPLE[k], ok = P.guests[k]; return '<li class="' + (ok ? 'has' : 'dark') + '"><div class="mini">' + personHtml(k, '') + '</div><div><b>' + (ok ? T(q.name) : L('Таємний гість', 'Secret guest')) + '</b><small>' + (ok ? T(q.gift) : L('Щоб прийшов: ', 'To meet: ') + low(T(q.how))) + (ok === 1 ? ' ' + L('Уже в дорозі!', 'On the way!') : '') + '</small></div></li>'; }).join('') + '</ul>';
    if (tab === 'trophies') body = '<ul>' + ACH.map(id => { const a = D.ACHIEVEMENTS[id], hid = a[2] && !ach[id]; return '<li class="' + (ach[id] ? 'has' : '') + '">' + STAR + '<div><b>' + (hid ? '???' : T(a[0])) + '</b><small>' + (hid ? L('Таємна нагорода', 'A secret award') : T(a[1])) + '</small></div></li>'; }).join('') + '</ul>';
    const keepScroll = !$('over').hidden && $('over').querySelector('.album') ? $('over').scrollTop : 0;
    show('<div class="box all album"><div class="tabs">' + tabs.map(x => '<button data-tab="' + x[0] + '" class="' + (x[0] === tab ? 'on' : '') + '">' + x[1] + '</button>').join('') + '</div>' + body + '<button class="go" id="back">' + L('Назад', 'Back') + '</button></div>', '', true); if (note) $('over').scrollTop = keepScroll;
    $('over').querySelectorAll('[data-tab]').forEach(b => b.addEventListener('click', () => { A.unlock(); A.tap(); album(b.dataset.tab); }));
    $('over').querySelectorAll('[data-k]').forEach(b => b.addEventListener('click', () => { const k = b.dataset.k; A.unlock(); if (P.outfits[k]) { if (P.wear !== k) { P.wear = k; keep(); A.up(); if (k !== 'plain') A.voice('g_look', lang); } else A.tap(); } else A.tap(); album('outfits', k); })); backTo(title);
  }
  const low = x => (/^.[A-ZА-ЯІЇЄҐ]/.test(x) ? x : x[0].toLowerCase() + x.slice(1));

  // Morning news: the special day is named before the first deal.
  function announce(first) {
    deal = null; screen = () => announce(false); const n = D.SPECIALS[S.special], goats = S.special === 'goats';
    show('<div class="pic news"><div class="rays"></div>' + (goats ? '<div class="p">' + personHtml('goat_wow', 'chew') + '</div>' : '') + '<div class="p fl">' + grandpaHtml(S.level, S.special === 'festival' || S.special === 'birthday' ? 'bounce' : 'sway', S.special === 'birthday' ? 'birthday' : '') + '</div>' + (goats ? '<div class="p">' + personHtml('goat_sly', 'chew') + '</div>' : S.special === 'inspect' ? '<div class="p">' + personHtml('edik', 'breathe') + '</div>' : S.special === 'contest' ? '<div class="p">' + personHtml('mayor', 'breathe') + '</div>' : '') + '<div class="say">' + T(D.GRANDPA.special[S.special]) + '</div></div><div class="box"><small>' + L('Сьогодні, день ', 'Today, day ') + S.day + '</small><h2>' + T(n.name) + '</h2><p>' + T(n.text) + '</p><button class="go" id="open">' + L('Відкрити базар', 'Open the market') + '</button></div>');
    if (first) { guard(); goats ? A.goat('laugh') : A.fanfare(); burst($('over').querySelector('.pic'), 24, false); }
    on('open', () => { S.told = true; save(); A.tap(); if (S.mode !== 'daily') { P.days[S.special] = 1; keep(); if (E.SPECIALS.every(k => P.days[k])) award('calendar'); } if (S.special === 'birthday') unlockOutfit('birthday'); next(true); });
  }
  // A question between two deals. Both answers say what they cost and what they change.
  function choice(first) {
    deal = null; screen = () => choice(false); const c = S.cur, t = D.CHOICES[c.id], o = E.options(S, c);
    const w = { i: c.item ? low(T(D.GOODS[c.item.id])) : c.items ? named(c.items[0]) : '', i2: c.items ? named(c.items[1]) : '', s: money(c.sums ? c.sums[0] : c.sum), s2: c.sums ? money(c.sums[1]) : '', p: c.prize ? money(c.prize) : '', v: c.item ? money(c.item.value) : '' };
    show('<div class="pic"><div class="p">' + personHtml(t.who, 'breathe') + '</div><div class="p fl">' + grandpaHtml(S.level, 'sway') + '</div>' + (c.items ? '<div class="two">' + c.items.map(x => '<img src="' + pic('item_' + x.id) + '" alt="">').join('') + '</div>' : c.item ? '<div class="two"><img src="' + pic('item_' + c.item.id) + '" alt=""></div>' : '') + '</div><div class="box"><h2>' + fill(t.title, w) + '</h2><p>' + fill(t.text, w) + (c.id === 'storm' ? ' ' + L('Це −', 'That is −') + money(c.loss) + '.' : '') + '</p>' +
      ['a', 'b', 'c'].slice(0, o.length).map((k, i) => '<button class="' + (o.length === 2 && i === 0 ? 'go pay' : 'alt') + '" id="c' + i + '"' + (o[i].can ? '' : ' disabled') + '>' + fill(t[k], w) + '</button>').join('') + '</div>');
    if (first) { guard(); t.who.startsWith('goat') ? A.goat() : A.event(); }
    o.forEach((x, i) => on('c' + i, () => {
      const res = E.choose(S, c, i, rnd); if (!res.ok) return; save(); if (c.id === 'teller' && i === 0) { P.teller++; keep(); if (P.teller >= 2) invite('seer'); } if (c.id === 'ransom' && i === 0) unlockOutfit('pirate'); if (c.id === 'song' && i === 0) unlockOutfit('rocker'); A.tap(); if (res.lost) { A.crunch(); award('lunch'); } else if (res.change > 0) A.coins(false);
      const alive = S.phase === 'play'; next(true); if (alive && deal) { grandpaSays(t.after[i]); if (res.change) pop((res.change > 0 ? '+' : '−') + money(Math.abs(res.change)), res.change > 0 ? '' : 'out'); }
    }));
  }
  const days = n => lang ? n + (n === 1 ? ' day' : ' days') : n + ' ' + (n % 10 === 1 && n % 100 !== 11 ? 'день' : n % 10 > 1 && n % 10 < 5 && (n % 100 < 12 || n % 100 > 14) ? 'дні' : 'днів');
  function closeDay() {
    E.endDay(S); S.event = null; if (S.special === 'contest' && S.prize) { toast(['Змагання виграно: +' + money(S.prize), 'Competition won: +' + money(S.prize)]); unlockOutfit('cossack'); }
    if (S.sold) { let free = D.RETURNS.map((x, i) => i).filter(i => !S.seen.includes(i)); if (!free.length) { S.seen = []; free = D.RETURNS.map((x, i) => i); } S.event = S.mode === 'main' && S.day === 1 ? 3 : pick(free); S.seen.push(S.event); P.back++; keep(); if (P.back >= 10) invite('postman'); }
    save(); if (!S.sold && (S.day > 1 || S.mode !== 'main')) award('home');
  }
  /* ---------- the village newspaper: every evening and the summary of the game ---------- */
  const LAMPS = '<svg class="lamps" viewBox="0 0 390 90" preserveAspectRatio="xMidYMin slice" aria-hidden="true"><path d="M-10 12Q95 84 195 46T400 18" fill="none" stroke="#120b2b" stroke-width="3"/>' + [[12, 24], [62, 45], [112, 55], [163, 53], [213, 38], [264, 25], [315, 19], [368, 18]].map((q, i) => '<g transform="translate(' + q[0] + ' ' + q[1] + ')"><circle cy="13" r="23" fill="#ffd35a" opacity=".2"/><rect x="-4" y="-2" width="8" height="8" fill="#120b2b"/><circle class="lamp" style="animation-delay:-' + i * 0.7 + 's" cy="13" r="8.500" fill="#ffe08a" stroke="#120b2b" stroke-width="2.500"/></g>').join('') + '</svg>';
  const PAPER = ['Базарний вісник', 'Market Herald'], COST = [['Ціна: одна капустина', 'Price: one cabbage'], ['Ціна: торгуйтеся', 'Price: haggle for it'], ['Ціна: дві цибулини', 'Price: two onions'], ['Козі безкоштовно', 'Free for the goat'], ['Ціна: чесне слово', 'Price: your word']];
  const masthead = left => '<header><b>' + T(PAPER) + '</b><div><span>' + left + '</span><span>' + T(COST[S.day % COST.length]) + '</span></div></header>';
  function upgradeWords(q) {
    const plus = L('+20% до ціни діда, зараз це\u00a0+', '+20% to Grandpa’s price, now\u00a0+') + money(q.gain) + L(' за продаж. ', ' per sale. ');
    if (q.state === 'poor') return plus + L('Ще бракує грошей.', 'Not enough money yet.');
    if (q.state === 'early') return plus + L('Поки що вигідніше купити товар. Раджу від\u00a0', 'For now goods pay better. Worth it from\u00a0') + money(q.from) + '.';
    return plus + (q.sales === 1 ? L('Окупиться за один продаж!', 'Pays for itself in one sale!') : L('Окупиться за ' + times(q.sales).replace(/раз.*$/, sold(q.sales)) + '!', 'Pays for itself in ' + q.sales + ' sales!'));
  }
  const sold = n => (n % 10 === 1 && n % 100 !== 11 ? 'продаж' : n % 10 > 1 && n % 10 < 5 && (n % 100 < 12 || n % 100 > 14) ? 'продажі' : 'продажів');
  function dayEnd(sound) {
    deal = null; screen = () => dayEnd(false); const back = S.event !== null && !!S.sold, endless = S.mode === 'endless', u = endless ? null : E.UPGRADES[S.level], tip = E.upgradeAdvice(S), buyer = back ? D.PEOPLE[S.sold] : null;
    show(LAMPS + '<article class="paper">' + masthead(L('Вечірній випуск № ', 'Evening edition No. ') + S.day) + '<h2>' + (back ? T(D.RETURNS[S.event]) : L('Дід сьогодні ночує вдома. Каже, що й не хотів нікуди.', 'Grandpa sleeps at home tonight. He says he never wanted to go.')) + '</h2>' +
      '<div class="pic photo">' + (back ? '<div class="p">' + personHtml(S.sold === 'goat' ? 'goat_annoyed' : S.sold, buyer.anim) + '</div>' : '') + '<div class="p fl ' + (back && sound ? 'knock' : '') + '" id="egp">' + grandpaHtml(S.level, 'sway') + '</div>' + (back ? '<div class="stamp">' + L('Повернули!', 'Returned!') + '</div>' : '') + '<div id="efx"></div></div>' +
      '<div class="cols"><div><small>' + L('Виторг за день', 'Earned today') + '</small><b class="' + (S.earned < 0 ? 'minus' : '') + '">' + (S.earned < 0 ? '−' : '+') + money(Math.abs(S.earned)) + '</b></div><div><small>' + L('Вдалих угод', 'Deals closed') + '</small><b>' + S.deals + L(' із ', ' of ') + S.tries + '</b></div></div>' +
      (S.prize ? '<p class="won">' + L('Приз змагань: +', 'Competition prize: +') + money(S.prize) + '</p>' : '') + (endless ? '<p>' + L('Ще можна зірвати угод: ', 'Deals you may still lose: ') + S.lives + '. ' + L('Завтра покупці нетерплячіші.', 'Tomorrow buyers are less patient.') + '</p>' : '<div class="ads"><small>' + L('Оголошення', 'Classified ads') + '</small><div class="ups">' + UP_IDS.map((id, i) => '<span class="' + (i < S.level ? 'has' : i === S.level ? 'nx' : '') + '" role="img" aria-label="' + T(D.UPGRADE_TEXT[id].name) + '">' + icon(id) + '</span>').join('') + '</div></div>') +
      (endless ? '' : u ? '<button class="alt ' + tip.state + '" id="up"' + (tip.state === 'poor' ? ' disabled' : '') + '>' + T(D.UPGRADE_TEXT[u.id].name) + L(' для діда: ', ' for Grandpa: ') + money(u.cost) + '<br><small>' + upgradeWords(tip) + '</small></button>' : '<p>' + L('Дід прокачаний на максимум!', 'Grandpa is fully upgraded!') + '</p>') + '</article><button class="go" id="next">' + L('Завтра на базар', 'Back to market') + '</button>', 'evening');
    banner();
    if (sound) { guard(); if (back) { A.back(); if (rnd() < 0.5) setTimeout(() => { if (S.phase === 'dayend' && screen) A.voice('g_home', lang); }, 1300); } else A.tap(); if (S.mode === 'endless' && S.day >= 10) award('marathon'); }
    on('up', b => {
      // too early is allowed, it only takes a second tap: the money is the player's
      if (tip.state === 'early' && !b.dataset.sure) { b.dataset.sure = 1; b.classList.add('sure'); b.innerHTML = L('Усе одно купити за ', 'Buy anyway for ') + money(u.cost) + '?<br><small>' + L('Натисни ще раз. На товар лишиться ', 'Tap again. Left for goods: ') + money(S.money - u.cost) + '</small>'; A.tap(); return; }
      if (!E.upgrade(S)) return; save(); A.up(); dayEnd(false); if (S.level === UP_IDS.length) award('wardrobe'); const g = $('egp'); g.querySelector('.body').className = 'body'; void g.offsetWidth; g.querySelector('.body').style.animation = 'happy .4s 4';
      const s = document.createElement('div'); s.className = 'say'; s.textContent = T(D.UPGRADE_TEXT[UP_IDS[S.level - 1]].line); g.parentNode.appendChild(s); burst($('efx'), 26, false); A.voice('g_look', lang);
    });
    on('next', b => { if (b.disabled || S.phase !== 'dayend') return; b.disabled = true; A.tap(); S.day++; E.startDay(S, rnd, guestsNow()); save(); next(); });
  }
  function record() { if (S.recorded) return; S.recorded = true; const b = bestDays(); if (!b || S.day < b) ST.set('best', S.day); save(); award('million'); if (S.day <= 10) award('fast'); }
  function finale() {
    deal = null; const first = !S.recorded; hush(); record(); screen = finale;
    show('<div class="pic"><div class="p">' + personHtml('goat_happy', 'chew') + '</div><div class="p fl">' + grandpaHtml(S.level, 'sway') + '</div><div class="stamp">' + money(S.money) + '</div><div id="efx"></div></div><div class="box"><h2>' + L('Мільйон! Але коза купила діда. І повертати не збирається.', 'A million! But the goat bought Grandpa. And she is not giving him back.') + '</h2><p>' + L('Мільйон за ', 'A million in ') + days(S.day) + '. ' + L('Хочеш діда назад? Віддавай усе.', 'Want Grandpa back? Hand over everything.') + '</p><button class="go" id="a">' + L('Викупити діда', 'Buy Grandpa back') + '</button><button class="alt" id="b">' + L('Лишити гроші собі', 'Keep the money') + '</button>' + (E.thirdWay(S) ? '<button class="alt odd" id="c">' + L('Запитати козу, чому', 'Ask the goat why') + '</button>' : '') + (prizes().length ? '<small>' + L('Нагороди цієї гри чекають у підсумках: ', 'Rewards of this game wait in the summary: ') + prizes().length + '</small>' : '') + '</div>');
    if (first) { guard(); A.fanfare(); burst($('efx'), 50, false); setTimeout(() => A.voice('g_million', lang), 900); }
    on('a', () => { if (S.phase !== 'final') return; S.phase = 'endA'; S.money = 1; S.inv = []; save(); ending('endA', true); });
    on('c', () => { if (S.phase !== 'final' || !E.thirdWay(S)) return; S.phase = 'endC'; S.money -= 1; save(); ending('endC', true); });
    on('b', () => { if (S.phase !== 'final') return; S.phase = 'endB'; save(); ending('endB', true); });
  }
  const BANK = () => '<svg class="facade" viewBox="0 0 600 470" preserveAspectRatio="xMidYMax meet"><g stroke="' + INK + '" stroke-width="8" stroke-linejoin="round"><path d="M20 150 300 20l280 130z" fill="#f3e6c8"/><rect x="34" y="150" width="532" height="58" fill="#7a2f2a"/>' + [54, 172, 384, 502].map(x => '<rect x="' + x + '" y="208" width="44" height="250" fill="#fff6df"/>').join('') + '<rect x="98" y="208" width="404" height="250" fill="#0000"/></g><circle cx="300" cy="98" r="30" fill="#ffcf33" stroke="' + INK + '" stroke-width="7"/><text x="300" y="112" text-anchor="middle" font-size="38" font-weight="800" fill="' + INK + '">₴</text><text class="sign" x="300" y="191" text-anchor="middle">' + L('Банк «Коза і дід»', 'Goat &amp; Grandpa Bank') + '</text></svg>';
  const RECEIPT = () => '<div class="receipt"><b>' + L('ЧЕК', 'RECEIPT') + '</b><span>' + L('12 травня 1970', '12 May 1970') + '</span><span>' + L('Коза, 1 шт.', 'Goat, 1 pc.') + '</span><span>' + L('Ціна: 1 карбованець', 'Price: 1 karbovanets') + '</span><span>' + L('Продавець: дід', 'Seller: Grandpa') + '</span><b>' + L('Гарантія 60 років', 'Warranty: 60 years') + '</b></div>';
  function ending(which, first) {
    deal = null; screen = () => ending(which); const best = bestDays() || S.day, seen = ST.get('ends', {}) || {}; let hint = which === 'endA' ? L('Є ще один фінал. Там дід стає банкіром.', 'There is another ending. Grandpa becomes a banker.') : L('Є ще один фінал. Там дід удома.', 'There is another ending. Grandpa comes home there.');
    if (which === 'endC') hint = L('Третій фінал знайдено. Коза нікому не розкаже.', 'You found the third ending. The goat will not tell.'); else if (seen.endA && seen.endB) hint = seen.endC ? L('Усі три фінали твої.', 'All three endings are yours.') : L('Кажуть, є й третій. Коза довіряє тому, хто нічого їй не продав і лишав діда ночувати вдома.', 'They say there is a third. The goat trusts those who never sold her a thing and let Grandpa sleep at home.');
    const result = '<p>' + L('Мільйон за ', 'A million in ') + days(S.day) + '. ' + L('Рекорд: ', 'Best: ') + days(best) + '</p><button class="go" id="recap">' + L('Підсумки гри', 'Game summary') + '</button><div class="duo"><button class="alt" id="share">' + line('share') + L('Похвалитися', 'Show off') + '</button><button class="alt" id="again">' + L('Грати ще раз', 'Play again') + '</button></div><small>' + hint + '</small></div>';
    if (which === 'endA') show('<div class="pic"><div class="say">' + L('А скільки за козу дадуть?', 'So, how much would they pay for the goat?') + '</div><div class="p big fl">' + grandpaHtml(S.level, 'bounce') + '</div><div class="p" style="width:min(30cqw,42cqh)">' + personHtml('goat_angry', 'fidget') + '</div><div id="efx"></div></div><div class="box"><h2>' + L('Дід удома! У кишені знову 1 гривня, зате чай уже на столі.', 'Grandpa is home! You have 1 hryvnia again, but the tea is ready.') + '</h2>' + result);
    else if (which === 'endC') show('<div class="pic tall"><div class="p">' + personHtml('goat_love', 'chew') + '</div>' + RECEIPT() + '<div class="p fl">' + grandpaHtml(S.level, 'nod') + '</div><div class="say">' + L('Я ж казав: чек не викидай!', 'I told you to keep the receipt!') + '</div><div id="efx"></div></div><div class="box"><h2>' + L('Коза дістала чек. Дід продав її ще 1970 року!', 'The goat pulled out a receipt. Grandpa sold her back in 1970!') + '</h2><p>' + L('Вона викуповувала не діда, а своє дитинство. Ти нічого їй не продав, тож вона повертається до вас за гарантією. Удома тепер дід, коза й мільйон без однієї гривні.', 'She was not buying Grandpa, she was buying back her childhood. You never sold her a thing, so she comes home under warranty. Now you have Grandpa, a goat and a million minus one hryvnia.') + '</p>' + result);
    else show('<div class="pic">' + BANK() + '<div class="p" style="width:min(33cqw,36cqh)">' + personHtml('goat_happy', 'chew') + '</div><div class="p fl" style="width:min(33cqw,36cqh)">' + grandpaHtml(S.level, 'nod') + '</div><div id="efx"></div></div><div class="box"><h2>' + L('У тебе мільйон і тиша. А коза з дідом відкрили банк.', 'You have a million and silence. The goat and Grandpa opened a bank.') + '</h2><div class="bill"><span>' + L('Рахунок за користування дідом', 'Invoice for the use of Grandpa') + '</span><b>' + money(S.money + 1) + '</b><small>' + L('Сплатити до вчора. З повагою, Коза', 'Due yesterday. Sincerely, the Goat') + '</small></div>' + result, 'bank');
    if (first) { const e = seen; e[which] = 1; ST.set('ends', e); emit('ending', { ending: which, days: S.day }); if (e.endA && e.endB) award('both'); if (which === 'endC') award('secret');
      guard(); which === 'endB' ? A.goat('laugh') : A.fanfare(); if (which === 'endC') setTimeout(() => A.goat('love'), 1100); if (which === 'endA') setTimeout(() => A.voice('g_howmuch', lang), 1100); burst($('efx'), which === 'endB' ? 30 : 60, which === 'endB'); }
    banner();
    on('recap', () => { A.tap(); recap(which); }); on('again', () => start(E.newState())); on('share', () => { A.tap(); shareResult(); });
  }
  /* ---------- one calm summary instead of a queue of pop-ups ---------- */
  const prizes = () => (S.gains || []).filter(x => (x.k === 'award' ? D.ACHIEVEMENTS[x.id] : x.k === 'outfit' ? D.OUTFITS[x.id] : x.k === 'guest' ? D.PEOPLE[x.id] : x.t));
  const safe = t => t.replace(/[&<>"]/g, c => '&#' + c.charCodeAt(0) + ';');
  function prizeList() {
    const by = { award: [], outfit: [], guest: [], note: [] }; prizes().forEach(x => by[x.k].push(x));
    const row = (art, name, note) => '<li class="has">' + art + '<div><b>' + name + '</b>' + (note ? '<small>' + note + '</small>' : '') + '</div></li>', mini = h => '<div class="mini">' + h + '</div>';
    return by.outfit.map(x => row(mini(grandpaHtml(0, '', x.id)), T(D.OUTFITS[x.id][0]), L('новий костюм', 'new outfit'))).concat(by.guest.map(x => row(mini(personHtml(x.id, '')), T(D.PEOPLE[x.id].name), L('скоро прийде на базар', 'coming to the market soon'))), by.award.map(x => row(STAR, T(D.ACHIEVEMENTS[x.id][0]), T(D.ACHIEVEMENTS[x.id][1]))), by.note.map(x => row(STAR, safe(T(x.t))))).join('');
  }
  const unsavedNote = () => (ST.persistent ? '' : '<p class="lost">' + L('Браузер не зберігає прогрес. Збережи картинку на згадку.', 'The browser is not saving progress. Save the picture as a keepsake.') + '</p>');
  const ENDS = { endA: ['Дід удома', 'Grandpa is home', 'Дід дорожчий за мільйон', 'Grandpa is worth more than a million'], endB: ['Банк «Коза і дід»', 'Goat & Grandpa Bank', 'Мільйон твій, дід банкір', 'You keep the million, Grandpa is a banker'], endC: ['Гарантія 60 років', 'Warranty: 60 years', 'Дід, коза й мільйон без гривні', 'Grandpa, the goat and a million minus one'] };
  function recap(which) {
    deal = null; screen = () => recap(which); const seen = ST.get('ends', {}) || {}, R = S.run, e = ENDS[which], list = prizeList(), fact = (a, b) => '<span>' + a + '<b>' + b + '</b></span>', all = Object.keys(ENDS);
    show(LAMPS + '<article class="paper recap">' + masthead(L('Підсумки гри', 'Game summary')) + '<div class="look"><div class="p fl">' + grandpaHtml(S.level, 'breathe') + '</div><div><small>' + L('Твій фінал', 'Your ending') + '</small><b>' + safe(e[lang]) + '</b><p>' + e[2 + lang] + '</p></div></div>' +
      '<div class="scores">' + fact(L('Мільйон за', 'A million in'), days(S.day)) + fact(L('Рекорд', 'Best'), days(bestDays() || S.day)) + (R.deals ? fact(L('Вдалих угод', 'Successful deals'), R.deals) : '') + (R.best ? fact(L('Найкраща угода', 'Best deal'), money(R.best)) : '') + (R.back ? fact(L('Діда повернули', 'Grandpa returned'), times(R.back)) : '') + '</div>' + unsavedNote() +
      '<h3>' + L('Фінали: ', 'Endings: ') + all.filter(k => seen[k]).length + L(' із ', ' of ') + all.length + '</h3><div class="ends">' + all.map(k => '<span class="' + (seen[k] ? 'has' : '') + (k === which ? ' me' : '') + '">' + (seen[k] ? safe(ENDS[k][lang]) : '???') + '</span>').join('') + '</div>' +
      '<h3>' + L('Отримано в цій грі', 'Earned in this game') + '</h3>' + (list ? '<ul>' + list + '</ul>' : '<p>' + L('Цього разу без нових нагород.', 'No new rewards this time.') + '</p>') + '<p>' + L('Усього нагород: ', 'Awards in total: ') + ACH.filter(id => ach[id]).length + '/' + ACH.length + '</p></article><div class="after">' +
      '<button class="go" id="share">' + line('share') + L('Похвалитися', 'Show off') + '</button><div class="duo"><button class="alt" id="again">' + L('Грати ще раз', 'Play again') + '</button><button class="alt" id="more">' + L('Базар без кінця', 'Endless market') + '</button></div><button class="text" id="back">' + L('Назад до фіналу', 'Back to the ending') + '</button></div>', 'evening');
    on('share', () => { A.tap(); shareResult(); }); on('again', () => start(E.newState())); on('more', () => { A.tap(); endlessMenu(); }); backTo(() => ending(which));
  }
  // Last screen of the daily challenge and of the endless market.
  function finish() {
    deal = null; const daily = S.mode === 'daily', first = !S.recorded, was = daily ? P.daily[S.seed] || 0 : P.top.money, record = S.money > was; hush(); screen = finish;
    if (first) {
      S.recorded = true; S.earned = record ? 1 : 0; save(); if (daily) { P.daily[S.seed] = Math.max(was, S.money); keep(); award('daily'); if (Object.keys(P.daily).length >= 3) award('week'); } else { P.top = { money: Math.max(was, S.money), days: Math.max(P.top.days, S.day) }; keep(); } emit('result', { mode: S.mode, money: S.money, days: S.day });
    }
    show('<div class="pic"><div class="p">' + personHtml(daily ? 'mayor' : 'goat_sly', 'breathe') + '</div><div class="p fl">' + grandpaHtml(S.level, S.earned ? 'bounce' : 'sway') + '</div><div class="stamp">' + (S.earned ? L('Рекорд!', 'Record!') : daily ? L('Готово!', 'Done!') : L('Зачинено', 'Closed')) + '</div><div id="efx"></div></div><div class="box"><h2>' + money(S.money) + '</h2><p>' + (daily ? L('Виклик дня, ', 'Daily challenge, ') + niceDate(S.seed) + '. ' : L('Базар простояв ', 'The market lasted ') + days(S.day) + '. ') + L('Угод: ', 'Deals: ') + S.run.deals + '. ' + L('Найкраща: ', 'Best: ') + money(S.run.best) + '</p><p>' + L('Твій рекорд: ', 'Your best: ') + money(daily ? P.daily[S.seed] || S.money : P.top.money) + '</p>' + unsavedNote() + (prizes().length ? '<div class="recap"><h3>' + L('Отримано в цій грі', 'Earned in this game') + '</h3><ul>' + prizeList() + '</ul></div>' : '') + '<button class="go" id="share">' + line('share') + L('Похвалитися', 'Show off') + '</button><div class="duo"><button class="alt" id="again">' + L('Ще раз', 'Try again') + '</button><button class="alt" id="menu">' + L('Меню', 'Menu') + '</button></div></div>', 'dusk');
    if (first) { guard(); record ? A.fanfare() : A.back(); if (record) burst($('efx'), 50, false); }
    on('share', () => { A.tap(); shareResult(); }); on('menu', () => { A.tap(); title(); }); on('again', () => start(daily ? E.newState('daily', { seed: S.seed === today() ? S.seed : today() }) : E.newState('endless', { random: rnd, guests: guestsNow() })));
  }

  /* ---------- showing off ---------- */
  function figureOf(wear, level) { const o = O.OUTFITS[wear], pics = o ? (o.pics || []) : level > 2 ? [['item_accordion', 118, 500, 290, 250]] : []; return { img: pic('grandpa'), flip: true, svg: o ? o.svg : WEAR_ORDER.filter(id => id !== 'accordion' && UP_IDS.indexOf(id) < level).map(id => WEAR[id]).join(''), pics: pics.map(q => [pic(q[0])].concat(q.slice(1))) }; }
  function resultWords() {
    const main = S.mode === 'main', d = days(S.day), R = S.run, sum = money(S.money);
    const head = main ? L('Мільйон за ' + d + '!', 'A million in ' + d + '!') : sum, badge = main ? '' : S.mode === 'daily' ? niceDate(S.seed) : d;
    const lines = [main ? L('З однієї гривні до мільйона', 'From one hryvnia to a million') : S.mode === 'daily' ? L('Виклик дня: 5 днів, однакові покупці', 'Daily challenge: 5 days, same buyers') : L('Базар без кінця', 'Endless market'), L('Діда повернули: ', 'Grandpa returned: ') + times(R.back), L('Вдалих угод: ', 'Successful deals: ') + R.deals, R.best ? L('Найкраща угода: ', 'Best deal: ') + money(R.best) : ''].filter(Boolean);
    return { head, badge, lines, text: L('Продай діда: ', 'Sell Grandpa: ') + head + ' ' + lines.slice(1).join('. ') + '. Babai Games' };
  }
  const times = n => (lang ? n + (n === 1 ? ' time' : ' times') : n + ' ' + (n % 10 > 1 && n % 10 < 5 && (n % 100 < 12 || n % 100 > 14) ? 'рази' : 'раз' + (n % 10 === 1 && n % 100 !== 11 ? '' : 'ів')));
  let cardUrl = null;
  function shareResult(statusText) {
    const from = screen, w = resultWords(), name = 'sell-grandpa-' + (S.mode === 'daily' ? S.seed : S.mode === 'endless' ? 'endless' : S.day + '-days') + '.png'; let blob = null; screen = () => { from(); shareResult(); };
    show('<div class="box all card"><div class="shot"><span>' + L('Малюю картку...', 'Drawing the card...') + '</span></div><p id="note" role="status">' + (statusText || '') + '</p><button class="go" id="send" hidden>' + line('share') + L('Поділитися', 'Share') + '</button><button class="alt" id="load" disabled>' + L('Зберегти картинку', 'Save the picture') + '</button><button class="alt" id="copy">' + L('Скопіювати текст', 'Copy the text') + '</button><button class="alt" id="back">' + L('Назад', 'Back') + '</button></div>', '', true);
    const note = t => { const n = $('note'); if (n) n.textContent = t; }, stage = $('over').querySelector('.shot');
    SG.card.draw({ background: pic('market'), font: 'Dela', serif: 'Oran', plain: 'Rub', paper: T(PAPER), issue: S.mode === 'main' ? L('Спецвипуск', 'Special edition') : S.mode === 'daily' ? L('Виклик дня', 'Daily challenge') : L('Базар без кінця', 'Endless market'), cost: T(COST[S.day % COST.length]), stamp: S.mode === 'main' ? L('Мільйон!', 'A million!') : L('Рахунок', 'Score'), title: L('Продай діда', 'Sell Grandpa'), studio: 'BABAI GAMES', headline: w.head, badge: w.badge, lines: w.lines, hero: figureOf(P.wear, S.level), friend: { img: pic('goat_happy') } }).then(b => {
      if (!stage.isConnected) return; blob = b; if (cardUrl) URL.revokeObjectURL(cardUrl); cardUrl = URL.createObjectURL(b); const i = new Image(); i.className = 'result'; i.alt = w.text; i.src = cardUrl; stage.innerHTML = ''; stage.appendChild(i); $('load').disabled = false;
      if (SG.card.canShare(b, name)) $('send').hidden = false; else note(L('Збережи картинку або затисни її пальцем.', 'Save the picture, or press and hold it.'));
    }, () => { stage.innerHTML = '<span>' + L('Тут браузер не дає намалювати картинку. Скопіюй текст.', 'This browser cannot draw the picture here. Copy the text instead.') + '</span>'; });
    on('send', () => { note(''); SG.card.share(blob, name, w.text).then(x => note(x === 'shared' ? L('Надіслано!', 'Shared!') : ''), () => note(L('Не вдалося. Збережи картинку й надішли сам.', 'That did not work. Save the picture and send it yourself.'))); });
    on('load', () => { SG.card.download(cardUrl, name); note(L('Картинка мала з’явитися в завантаженнях. Якщо ні, затисни її пальцем.', 'Look for the picture in your downloads. If it is not there, press and hold it.')); });
    on('copy', () => SG.card.copy(w.text).then(() => note(L('Текст скопійовано.', 'Text copied.')), () => note(w.text))); on('back', () => { A.tap(); from(); });
  }

  /* ---------- input ---------- */
  const hold = $('hold');
  hold.addEventListener('pointerdown', e => { if (!e.isPrimary || (e.pointerType === 'mouse' && e.button !== 0)) return; e.preventDefault(); if (press()) { pointer = e.pointerId; try { hold.setPointerCapture(pointer); } catch (x) { /* synthetic events */ } } });
  addEventListener('pointerup', e => { if (holding && pointer === e.pointerId) release(); });
  addEventListener('pointercancel', e => { if (holding && pointer === e.pointerId) abort(); });
  addEventListener('blur', abort); document.addEventListener('visibilitychange', () => { if (document.hidden) { abort(); A.pause(); } else A.resume(); }); addEventListener('pagehide', abort);
  addEventListener('keydown', e => {
    if (screen && !e.repeat && /^(Digit|Numpad)[1-3]$/.test(e.code) && $('c0')) { const b = $('c' + (+e.code.slice(-1) - 1)); if (b && !b.disabled) b.click(); return; }
    // questions that cost money are answered only on purpose: by a tap, a number key or a focused button
    if (screen && (e.code === 'Space' || e.code === 'Enter') && !e.repeat && (document.activeElement === document.body || !$('over').contains(document.activeElement))) { const g = $('over').querySelector('.go'); if ($('c0') || $('a')) { e.preventDefault(); return; } if (g) { e.preventDefault(); pointer = null; g.click(); } return; }
    if (e.code !== 'Space' || screen) return; e.preventDefault(); if (!e.repeat && press()) pointer = 'space'; });
  addEventListener('keyup', e => { if (e.code !== 'Space') return; if (screen) { if (!$('over').contains(document.activeElement)) e.preventDefault(); return; } e.preventDefault(); if (pointer === 'space') release(); });
  ['contextmenu', 'selectstart', 'dragstart', 'gesturestart'].forEach(n => document.addEventListener(n, e => { if (!(e.target.classList && e.target.classList.contains('result'))) e.preventDefault(); })); // the finished card may be pressed and saved
  hold.addEventListener('touchstart', e => e.preventDefault(), { passive: false });
  $('skip').addEventListener('click', refuse);
  $('gp').addEventListener('click', () => { if (screen || holding) return; pokes++; restart($('gp'), 'poke'); grandpaSays(pick(pokes % 10 ? D.GRANDPA.advice : D.GRANDPA.poked)); if (pokes === 10) award('doorbell'); });
  $('home').addEventListener('click', () => { if (deal && deal.closed) return; A.unlock(); title(); });
  $('sound').addEventListener('click', () => { A.set(!A.on); ST.set('sound', A.on ? 1 : 0); A.unlock(); renderTop(); });
  $('lang').addEventListener('click', () => { abort(); lang = 1 - lang; ST.set('lang', lang); renderTop(); if (deal) renderDealTexts(); if (gsayText) $('gsay').textContent = T(gsayText); if (screen) screen(); });

  const savedVolume = ST.get('volume', null); if (savedVolume && typeof savedVolume === 'object') ['music', 'fx', 'voice'].forEach(k => A.setVolume(k, savedVolume[k]));
  // awards earned in earlier versions bring their new presents quietly
  Object.keys(REWARD).forEach(k => { if (ach[k]) P.outfits[REWARD[k]] = 1; }); Object.keys(INVITE).forEach(k => { if (ach[k] && !P.guests[INVITE[k]]) P.guests[INVITE[k]] = 1; }); keep();
  S = open('main') || E.newState();
  // players of earlier versions already know how to buy
  taught = ST.get('taught', null); if (taught === null) { taught = S.day > 2 || S.phase !== 'play' || P.back > 1 || bestDays() ? 1 : 0; ST.set('taught', taught); }
  SG.game = { get state() { return S; }, get deal() { return deal; }, get holding() { return holding; }, get screen() { return !!screen; }, get album() { return P; }, pause() { abort(); A.pause(); }, resume() { A.resume(); } };
  renderTop(); title(); requestAnimationFrame(t => { last = t; frame(t); });
})();
