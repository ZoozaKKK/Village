/* Продай діда / Sell Grandpa 5.0. Babai Games. Screens, input and the feel of the throw. Rules live in market.js, pictures of the market in scene.js. */
(function () {
  'use strict';
  const SG = window.SG, M = SG.market, D = SG.data, A = SG.audio, ST = SG.storage, O = SG.outfits, X = SG.scene, F = SG.photos;
  SG.meta = { id: 'sell-grandpa', title: ['Продай діда', 'Sell Grandpa'], version: '5.0', studio: 'Babai Games' };
  const $ = id => document.getElementById(id), rnd = Math.random, pick = list => list[Math.floor(rnd() * list.length)];
  const pic = name => (SG.img && SG.img[name]) || 'assets/images/' + name + '.webp'; // the one-file build puts pictures into SG.img
  const calm = window.matchMedia ? matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  // First visit: the language of the browser. Whoever has played before keeps what they had.
  const saved = ST.get('lang', null), tongue = String((navigator.languages && navigator.languages[0]) || navigator.language || 'uk').slice(0, 2);
  let lang = saved !== null ? (saved === 1 ? 1 : 0) : ST.get('state', null) || ST.get('best', 0) || ['uk', 'ru', 'be'].includes(tongue) ? 0 : 1; if (saved === null) ST.set('lang', lang);            // 0 Ukrainian (default), 1 English
  let S = null, screen = null, timer = 0, pokes = 0, w = null, mode = 'idle';
  A.set(ST.get('sound', 1) !== 0);

  const T = p => p[lang], L = (ua, en) => lang ? en : ua;
  const BIG = [[1e15, 'квдрлн', 'quadrillion'], [1e12, 'трлн', 'trillion'], [1e9, 'млрд', 'billion'], [1e6, 'млн', 'million']];
  const money = n => { const b = BIG.find(x => n >= x[0] && n >= 1e8); if (b) { const v = String(Math.floor(n / b[0] * 100) / 100); return (lang ? v : v.replace('.', ',')) + '\u00a0' + b[1 + lang] + '\u00a0₴'; } return digits(n) + '\u00a0₴'; };
  const digits = n => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, '\u00a0');
  // Three separate games, three separate saves. The main one keeps the key of the earlier versions.
  const SLOT = { main: 'state', daily: 'state.daily', endless: 'state.endless' }, save = () => { if (S !== demoState) ST.set(SLOT[S.mode], S); };
  let demoState = null;
  function open(mode) { const s = M.restore(ST.get(SLOT[mode], null)); return s && s.mode === mode ? (s.mode === 'main' && s.day === 1 ? s : M.forfeit(s)) : null; }
  const emit = (type, more) => { try { dispatchEvent(new CustomEvent('babai', { detail: Object.assign({ game: SG.meta.id, type }, more) })); } catch (e) { /* only a hint for a page that embeds the game */ } };
  // achievement -> what comes with it
  const REWARD = { bargain: 'fisher', streak: 'cowboy', lunch: 'chef', winner: 'cossack', perfect: 'hero', star: 'king', million: 'tycoon', daily: 'koliada', fire: 'rocker', places: 'pirate' }, INVITE = { streak: 'colonel', star: 'tourist' };
  let ach = ST.get('achievements', {}); if (!ach || typeof ach !== 'object' || Array.isArray(ach)) ach = {};
  const ACH = Object.keys(D.ACHIEVEMENTS), bestDays = () => { const b = ST.get('best', 0); return Number.isInteger(b) && b > 0 ? b : 0; };
  /* ---------- the player's album: guests, outfits, daily and endless records ---------- */
  const P = (raw => {
    const o = raw && typeof raw === 'object' ? raw : {}, map = x => (x && typeof x === 'object' && !Array.isArray(x) ? x : {}), n = x => (Number.isFinite(x) && x > 0 ? Math.floor(x) : 0), p = { guests: {}, outfits: { plain: 1 }, days: {}, daily: {}, back: n(o.back), farmer: n(o.farmer), top: { money: n(map(o.top).money), days: n(map(o.top).days) } };
    M.GUESTS.forEach(k => { if (map(o.guests)[k]) p.guests[k] = map(o.guests)[k] === 2 ? 2 : 1; }); Object.keys(D.OUTFITS).forEach(k => { if (map(o.outfits)[k]) p.outfits[k] = 1; }); M.EVENTS.forEach(k => { if (map(o.days)[k]) p.days[k] = 1; });
    Object.keys(map(o.daily)).filter(k => /^\d{4}-\d\d-\d\d$/.test(k) && n(o.daily[k])).sort().slice(-60).forEach(k => { p.daily[k] = n(o.daily[k]); });
    p.photos = {}; F.KEYS.forEach(k => { if (map(o.photos)[k]) p.photos[k] = 1; }); p.known = {}; Object.keys(map(o.known)).forEach(k => { if (M.PEOPLE[k] || k[0] === '*') p.known[k] = 1; }); p.wear = p.outfits[o.wear] ? o.wear : 'plain'; return p;
  })(ST.get('album', null));
  const keep = () => { if (!demoState) ST.set('album', P); }, later = (fn, ms) => { clearTimeout(timer); timer = setTimeout(fn, ms); };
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
  const WEAR_ORDER = ['medal', 'accordion', 'blogger', 'glasses', 'hat'], UP_IDS = M.UPGRADES;
  const ICON = { hat: '30 -125 555 260', medal: '340 450 200 220', accordion: '110 495 305 260', glasses: '140 130 340 150', blogger: '60 -60 520 580' };
  const icon = id => '<svg viewBox="' + ICON[id] + '">' + WEAR[id] + '</svg>';
  const worn = list => (typeof list === 'number' ? UP_IDS.slice(0, list) : list || []);
  const grandpaHtml = (ups, anim, wear) => { const o = O.OUTFITS[wear || P.wear], has = worn(ups); return '<div class="body ' + (anim || 'breathe') + '"><img src="' + pic('grandpa') + '" alt="' + L('Дід', 'Grandpa') + '"><svg viewBox="0 0 600 698">' + (o ? '<g data-outfit="' + (wear || P.wear) + '">' + o.svg + ownPics(o.pics) + '</g>' : WEAR_ORDER.filter(id => has.includes(id)).map(id => '<g data-wear="' + id + '">' + WEAR[id] + '</g>').join('')) + '</svg></div>'; };
  // the same clothes for the canvas: svg and stickers apart
  const wearNow = () => { const o = O.OUTFITS[P.wear], ups = S ? S.ups : []; return o ? { key: P.wear, svg: o.svg, pics: o.pics || [] } : { key: ups.join('-') || 'plain', svg: WEAR_ORDER.filter(id => id !== 'accordion' && ups.includes(id)).map(id => WEAR[id]).join(''), pics: ups.includes('accordion') ? [['item_accordion', 118, 500, 290, 250]] : [] }; };
  const personHtml = (img, anim) => '<div class="body ' + anim + '"><img src="' + pic(img) + '" alt="">' + (O.PROPS[img] ? '<svg viewBox="0 0 600 698">' + O.PROPS[img] + '</svg>' : '') + '</div>';

  /* ---------- small effects ---------- */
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
  const notes = []; let noting = false, loud = false, noteTimer = 0;
  // After the last deal nothing pops up over the ending: everything goes to the summary, where nobody has to hurry.
  const over = () => /^(final|end[ABC]|over|result)$/.test(S.phase);
  function toast(text, art, ms) { if (art && !ms && (!screen || S.phase === 'dayend')) return; // the evening paper lists what the day brought
    if (over() && !ms) { if (!art) gained({ k: 'note', t: text }); return; } notes.push([text, art, ms]); if (!noting) nextNote(); }
  function gained(x) { S.gains = S.gains || []; if (S.gains.length < 80 && !(x.id && S.gains.some(y => y.k === x.k && y.id === x.id))) { S.gains.push(x); save(); } }
  function hush() { notes.splice(0).forEach(n => { if (n[2]) toast(n[0], n[1], n[2]); else if (!n[1]) gained({ k: 'note', t: n[0] }); }); if (noting && !loud) { clearTimeout(noteTimer); noting = false; $('toast').className = ''; if (notes.length) nextNote(); } }
  function nextNote() {
    const n = notes.shift(), t = $('toast'); noting = !!n; if (!n) return; const art = n[1]; loud = !!n[2];
    t.innerHTML = (art ? '<div class="medal">' + (art === true ? STAR : art) + '</div>' : '') + '<span></span>'; t.lastChild.textContent = T(n[0]); t.className = 'on' + (art ? ' star' : ''); if (art) burst(t, 12, false, true);
    noteTimer = setTimeout(() => { t.className = art ? 'star' : ''; noteTimer = setTimeout(nextNote, 240); }, n[2] || (art ? 2500 : 1900));
  }
  const STAR = '<svg viewBox="0 0 24 24"><path d="m12 2 3 7 7.500 .500-5.800 4.800 1.900 7.300L12 17.500l-6.600 4.100 1.900-7.300L1.500 9.500 9 9z"/></svg>';
  function unlockOutfit(id) { if (P.outfits[id] || demoState) return; P.outfits[id] = 1; keep(); gained({ k: 'outfit', id }); const n = D.OUTFITS[id][0]; toast(['Новий костюм: ' + n[0], 'New outfit: ' + n[1]], '<div class="mini">' + grandpaHtml(0, '', id) + '</div>'); if (Object.keys(D.OUTFITS).every(k => P.outfits[k])) award('closet'); }
  function invite(id) { if (P.guests[id] || demoState) return; P.guests[id] = 1; keep(); gained({ k: 'guest', id }); const n = D.PEOPLE[id].name; toast(['Скоро прийде: ' + n[0], 'Coming soon: ' + n[1]], '<div class="mini">' + personHtml(id, '') + '</div>'); }
  function met(id) { if (P.guests[id] === 2 || demoState) return; P.guests[id] = 2; keep(); if (M.GUESTS.every(k => P.guests[k] === 2)) award('guests'); }
  function award(id) { if (ach[id] || demoState) return; ach[id] = 1; ST.set('achievements', ach); gained({ k: 'award', id }); const a = D.ACHIEVEMENTS[id][0]; toast(['Досягнення: ' + a[0], 'Achievement: ' + a[1]], true); if (!over()) A.award(); emit('achievement', { id }); if (REWARD[id]) unlockOutfit(REWARD[id]); if (INVITE[id]) invite(INVITE[id]); }

  // Lines that exist as recordings, by their Ukrainian text.
  const VOICE = { 'Оце торг! Моя школа!': 'g_great', 'Танцюють усі!': 'g_dance', 'Тільки не козі! Вона хропе!': 'g_notgoat', 'Тихо! Не дихай на нього!': 'g_quiet', 'Лоскотно!': 'g_tickle', 'Дорожче! Я ще ого-го!': 'g_higher', 'Я вдома! Сумували?': 'g_home', 'Тримай, дитино, і пиріжок візьми.': 'k_pie' };
  const speak = text => { const v = VOICE[text[0]]; if (v) A.voice(v, lang); };
  function restart(el, cls) { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); }
  let gsayText = null, gsayTimer = 0;
  function grandpaSays(text) { gsayText = text; speak(text); $('gsay').textContent = T(text); $('gsay').classList.add('on'); clearTimeout(gsayTimer); gsayTimer = setTimeout(() => $('gsay').classList.remove('on'), 2300); }
  const buzz = ms => { if (navigator.vibrate && A.on && !demoState && (!navigator.userActivation || navigator.userActivation.hasBeenActive)) try { navigator.vibrate(ms); } catch (e) { /* not allowed yet */ } };

  /* ---------- top bar ---------- */
  let shown = -1, rollFrom = 0, rollAt = 0;
  function rollMoney(now) { if (shown === S.money || shown < 0) return; const q = calm.matches ? 1 : M.clamp((now - rollAt) / 480, 0, 1); shown = q >= 1 ? S.money : Math.round(rollFrom + (S.money - rollFrom) * q * (2 - q)); $('money').textContent = money(shown); }
  function renderTop() {
    if (shown < 0) { shown = S.money; $('money').textContent = money(shown); } else if (shown !== S.money) { rollFrom = shown; rollAt = performance.now(); restart($('money'), S.money > shown ? 'bump' : 'dip'); }
    $('day').innerHTML = S.mode === 'daily' ? L('День ', 'Day ') + S.day + '/' + M.DAILY.days : L('День ', 'Day ') + S.day + (S.mode === 'endless' ? '<i class="lives" role="img" aria-label="' + L('Лишилося спроб: ', 'Drops left: ') + S.lives + '">' + [0, 1, 2].map(i => '<u class="' + (i < S.lives ? 'ok' : '') + '"></u>').join('') + '</i>' : ''); $('money').classList.toggle('long', S.money >= 1e5);
    $('goal').firstElementChild.style.width = 100 * (S.mode === 'daily' ? M.clamp(S.day / M.DAILY.days, 0, 1) : S.mode === 'endless' ? M.clamp(S.money / Math.max(1, P.top.money), 0, 1) : M.clamp(Math.log(Math.max(1, S.money)) / Math.log(M.GOAL), 0, 1)) + '%';
    $('lang').textContent = lang ? 'УКР' : 'EN'; $('lang').setAttribute('aria-label', lang ? 'Switch to Ukrainian' : 'Перемкнути на англійську');
    $('sound').classList.toggle('off', !A.on); $('sound').setAttribute('aria-label', A.on ? L('Вимкнути звук', 'Mute') : L('Увімкнути звук', 'Unmute')); $('home').setAttribute('aria-label', L('Меню', 'Menu'));
    document.documentElement.lang = lang ? 'en' : 'uk'; document.title = $('logo').textContent = L('Продай діда', 'Sell Grandpa'); renderLadder(); lastStatus = '';
  }
  // The six price steps. The one reached now is lit, so greed always has a face.
  const mult = m => '×' + (lang ? m : String(m).replace('.', ','));
  let litNow = null;
  function renderLadder() { const p = S.plan; if (!p) return; $('ladder').innerHTML = p.ladder.map(m => '<i>' + mult(m) + '</i>').join(''); $('ladder').setAttribute('aria-label', L('Щаблі ціни', 'Price steps')); litNow = null; }
  function light() {
    if (!w || screen) return; const b = w.balls[0], it = M.current(S), bonus = it ? M.bonusRungs(S, it) : 0, on = b && b.state !== 'lost' && b.state !== 'back' ? (b.rung < 0 ? -1 : M.rungOf(b)) : -1, start = b ? b.bonus : bonus, key = on + '/' + start; if (key === litNow) return; litNow = key;
    [...$('ladder').children].forEach((e, i) => { e.className = (i === on ? 'now' : i < on ? 'done' : i < start ? 'free' : '') + (on < 0 && i === Math.min(M.TOP, start) ? ' first' : ''); });
  }

  /* ---------- one line under the market: what this is, whose it is, what a tap does ---------- */
  let lastStatus = '', note = null, noteUntil = 0;
  const who = id => T(D.PEOPLE[id] ? D.PEOPLE[id].name : (D.SELLERS.find(x => x.img === id) || D.SELLERS[0]).name), thingName = it => (it.kind === 'gp' ? L('Дід', 'Grandpa') : T(D.GOODS[it.id]));
  const CLASS_TIP = { light: ['легке, падає повільно', 'light, falls slowly'], heavy: ['важке: ціна одразу щаблем вище', 'heavy: starts one step higher'], fragile: ['крихке: на четвертій голові розіб’ється', 'fragile: breaks on the fourth head'], alive: ['живе: упаде раз і прибіжить назад', 'alive: falls once and runs back'] };
  function status(big, small, cls) { const key = big + '|' + small + '|' + cls; if (key === lastStatus) return; lastStatus = key; const s = $('status'); s.className = cls || ''; s.firstElementChild.textContent = big; s.lastElementChild.textContent = small || ''; }
  function tell(big, small, cls, ms) { note = [big, small, cls]; noteUntil = performance.now() + (ms || 1300); }
  function renderStatus(now) {
    if (!w) return; const b = w.balls[0], live = mode === 'fly', green = live && w.balls.find(M.sellable);
    if (green) { const both = w.balls.filter(M.sellable).length > 1, h = w.heads.find(q => q.i === green.owner), sum = w.balls.filter(M.sellable).reduce((a, q) => a + M.priceOf(w, q), 0); note = null; return status(L('Тапни: продаж за ', 'Tap: sell for ') + money(sum), green.state === 'chew' ? L('Коза жує! Швидко!', 'The goat is chewing! Quick!') : green.state === 'count' ? L('Полковник: на «один» удвічі', 'The colonel: double on “one”') : both ? L('І товар, і посилка', 'The goods and the parcel') : L('Купує ', 'Buyer: ') + (h ? who(h.who) : ''), 'sell'); }
    if (note && now < noteUntil && !drag) return status(note[0], note[1], note[2]);
    if (live) { if (b.state === 'pocket') return status(L('Едік сховав у кишеню', 'Edik pocketed it'), L('Викине з іншого боку', 'It comes out the other side'), 'grey'); const fall = b.vy > 0, gp = b.kind === 'gp'; return status(L('Ще нічиє: ', 'Nobody’s yet: ') + low(thingName(b)), gp ? L('Веди пальцем: дід кермує', 'Drag: Grandpa steers') : fall && w.glide > 0 ? L('Тримай палець: планує', 'Hold: it glides') : fall && w.swipe ? L('Змахни вбік: підштовхнеш', 'Swipe to push it') : L('Хто зловить, той і купить', 'Whoever catches it, buys it'), 'grey'); }
    const it = M.current(S); if (!it) return status(L('Базар зачиняється', 'The market is closing'), '', 'grey');
    if (drag && drag.pull && !drag.v) return status(L('Тягни вниз', 'Pull down'), L('Відпустиш тут, і нічого не полетить', 'Let go here and nothing flies'), 'grey');
    if (drag && drag.v) return status(L('Відпускай!', 'Let go!'), drag.head ? L('Ловитиме ', 'To be caught by ') + drag.head : L('Поки що повз усіх', 'Misses everybody for now'), drag.head ? 'aim' : 'grey');
    const left = S.plan.goods.length - S.shot, tries = S.plan.gpTries > 1 ? L('дві спроби сьогодні', 'two throws today') : L('останній кидок дня', 'the last throw of the day');
    status(thingName(it) + ', ' + money(it.base) + (it.hot ? L(' (×2)', ' (×2)') : ''), it.kind === 'gp' ? L('Тягни й відпусти: ', 'Pull and let go: ') + tries : it.copy ? L('Копія від блогера', 'A blogger’s copy') : it.cls ? T(CLASS_TIP[it.cls]) : left > 1 ? L('Тягни й відпусти. Далі ще ', 'Pull and let go. Then ') + (left - 1) + L(' і дід', ' more and Grandpa') : L('Тягни й відпусти. Далі дід!', 'Pull and let go. Grandpa is next!'), it.kind === 'gp' ? 'gp' : '');
  }

  /* ---------- a card at the top: a new face, or a picture of where it landed ---------- */
  let cardTimer = 0; const cardsQ = [];
  function card(html, ms, cls) { const e = $('card'); e.innerHTML = html; e.className = 'on ' + (cls || ''); clearTimeout(cardTimer); cardTimer = setTimeout(() => { e.className = ''; cardTimer = setTimeout(nextFace, 200); }, ms); }
  let faceId = null, faceAt = 0;
  // The finger is down: the sky belongs to the arc. A face shown too briefly comes again later.
  function hideCard() { if (!$('card').className) return; if (faceId && performance.now() - faceAt < 1400) cardsQ.unshift(faceId); faceId = null; clearTimeout(cardTimer); $('card').className = ''; }
  function nextFace() { if (screen || mode === 'fly' || !cardsQ.length) return; const id = cardsQ.shift(); faceId = id; faceAt = performance.now(); P.known[id] = 1; keep(); card('<div class="mini">' + personHtml(id, '') + '</div><div><b>' + who(id) + '</b><span>' + (id === 's42' ? T(D.SPECIALS.inspect.text) : T(D.PEOPLE[id].trait)) + '</span></div>', 4200); }
  function landing(spot, it, line) { P.photos[spot] = 1; keep(); const s = F.spots[spot], gp = it.kind === 'gp'; card('<div class="snap">' + F.html(spot, gp ? grandpaHtml(S.ups, '') : '<img src="' + pic('item_' + it.id) + '" alt="">', !gp) + '</div><div><b>' + T(s.name) + '!</b><span>' + (line || (gp ? L('Фото піде у вечірню газету', 'The evening paper will print it') : L('Знайдено: ', 'Found: ') + low(thingName(it)))) + '</span></div>', 2600, 'photo'); if (F.KEYS.every(k => P.photos[k])) award('photos'); if (gp && Object.keys(P.photos).length >= 5) award('places'); }

  /* ---------- a throw ---------- */
  let drag = null, steer = null, readyAt = 0, hitStop = 0, slowMo = 0, acc = 0, twang = 0, bump = 0, jump = 0, sold = [], lesson = 0, waitTap = false, dayDone = false, padAim = null, moved = 0;
  const heatOn = () => S.heat > 0;
  function leave() { clearTimeout(timer); drag = steer = null; mode = 'idle'; w = null; waitTap = false; cardsQ.length = 0; clearTimeout(cardTimer); $('card').className = ''; X.clear(); $('gsay').classList.remove('on'); }
  // Shows what the saved state asks for: a screen or the market.
  function next(quiet) {
    clearTimeout(timer); screen = null; dayDone = false;
    if (S.phase === 'final') return finale(); if (/^end[ABC]$/.test(S.phase)) return ending(S.phase); if (S.phase === 'over' || S.phase === 'result') return finish();
    if (S.phase === 'dayend') return dayEnd(!S.plan.closed); if (S.plan.ev.length && S.told !== S.day) return announce(true);
    $('over').hidden = true; $('over').innerHTML = ''; $('app').classList.remove('cover'); $('app').dataset.scene = ''; $('home').style.visibility = '';
    w = M.world(S); mode = 'idle'; drag = steer = null; sold = []; readyAt = 0; hitStop = slowMo = acc = 0; padAim = null; note = null; X.clear(); shown = S.money; $('money').textContent = money(shown); renderTop(); lit(); lastStatus = '';
    lesson = S.mode === 'main' && S.day === 1 && !ST.get('taught5', 0) ? S.shot + 1 : 0; $('logo').className = lesson === 1 ? 'on' : ''; $('app').classList.toggle('first', lesson === 1); $('lang').hidden = lesson !== 1;
    cardsQ.length = 0; clearTimeout(cardTimer); S.plan.heads.forEach(h => { if (P.guests[h.who]) met(h.who); if ((M.PEOPLE[h.who].rule) && !P.known[h.who] && !cardsQ.includes(h.who)) cardsQ.push(h.who); }); if (!lesson) cardTimer = setTimeout(nextFace, 500);
    if (!quiet && S.shot === 0 && !lesson) greet(); save();
  }
  const lit = () => { litNow = null; light(); };
  function greet() {
    const G = D.GRANDPA, x = rnd(), say = k => grandpaSays(pick(G[k])), ids = S.plan.heads.map(h => h.who), hot = S.plan.goods.find(g => g.hot);
    const combo = Object.keys(G.combo).find(k => ids.includes(k.split('+')[0]) && k.split('+')[1] === P.wear); if (combo && x < 0.7) return grandpaSays(G.combo[combo]);
    if (S.plan.goods.length >= 10 && x < 0.6) return say('full'); if (S.mode === 'endless' && x < 0.3) return say('endless'); const guest = ids.find(k => M.GUESTS.includes(k)); if (guest && x < 0.8) return grandpaSays(G.about[guest]);
    if (ids.includes('goat') && x < 0.4) return say(S.run.goat > 1 ? 'goatFriend' : x < 0.2 ? 'goat' : 'goatAngry'); if (hot && x < 0.6) return say('hot'); const some = ids.find(k => G.about[k]); if (some) grandpaSays(G.about[some]);
  }
  const canAim = () => !screen && w && mode === 'idle' && !busy && M.current(S) && !dayDone;
  let busy = false; // an advert is open
  function arcFor(v, it) {
    const p = M.predict(w, it, v, 1, 420), h = p.who !== null && w.heads.find(q => q.i === p.who), out = { pts: p.pts, show: p.pts.length, target: h ? h.i : -1, head: h ? who(h.who) : '' };
    if (h && (S.ups.includes('glasses') || h.who === 'seer')) { const q = M.predict(w, it, v, 2, 700); out.more = q.pts.slice(p.pts.length); } return out;
  }
  // The very first throw may be clumsy: the nearest angle that reaches a head is used instead.
  function helped(v, it) { if (M.predict(w, it, v, 1, 420).who !== null) return v; const a0 = Math.atan2(v.vx, -v.vy); let best = null, far = 9; for (let a = -0.4; a <= 0.4; a += 0.03) for (let p = 0.7; p <= 1; p += 0.06) { const q = { vx: Math.sin(a) * p * M.TUNE.launch, vy: -Math.cos(a) * p * M.TUNE.launch }, d = Math.abs(a - a0) + Math.abs(p - Math.hypot(v.vx, v.vy) / M.TUNE.launch); if (d < far && M.predict(w, it, q, 1, 420).who !== null) { far = d; best = q; } } return best || v; }
  function fire(v) {
    const it = M.current(S); if (!it || mode !== 'idle' || performance.now() < readyAt) return false; if (lesson || S.day === 1 && S.mode === 'main') v = helped(v, it);
    M.launch(w, it, v.vx, v.vy, M.bonusRungs(S, it)); mode = 'fly'; S.plan.thrown = 1; save(); $('app').classList.remove('first'); sold = []; drag = null; padAim = null; twang = 1; note = null; $('card').className = ''; $('logo').className = ''; A.fling(Math.hypot(v.vx, v.vy) / M.TUNE.launch, it.kind === 'gp'); X.dust(M.SLING.x, 640, 7); buzz(12); if (it.kind === 'gp') { X.shake(5); if (rnd() < 0.8) grandpaSays(pick(D.GRANDPA.fly)); } return true;
  }
  function tapSell() {
    const list = M.tap(w); if (!list.length) return false; waitTap = false; hitStop = 0; slowMo = 0; sold = sold.concat(list); drain(); return true;
  }
  const PALE = '#fff6e2', GOLD = '#ffd23f', MINT = '#9dff7a', RED = '#ff8a70';
  function drain() { const q = w.out.splice(0); for (const e of q) react(e); }
  function react(e) {
    const b = e.b, main = b === w.balls[0], x = e.x, y = e.y, h = e.h;
    if (e.type === 'touch') {
      const r = e.rung; if (e.fresh) { A.rung(r); if (!/^(count|zero)$/.test(M.PEOPLE[h.who].rule || '')) { if (r >= 3) X.say(mult(M.multOf(w, b)), '#ffe14a', 52, -0.12, x < 195 ? 296 : 94); } } else A.knock(); { const low = b.kind === 'gp' ? 52 : 0; X.star(x, y - 4 + low, 4 + r * 2); X.dust(x, y + low, 3, '#fff'); if (!low) X.ring(x, y, '#8dff7a'); } bump = 1; buzz(15); if (r >= 3) hitStop = 0.06; if (r >= 3) X.shake(3 + r); if (r === M.TOP && e.fresh) { slowMo = calm.matches ? 0 : 0.35; X.confetti(26); award('ladder'); }
      if (main && b.kind === 'gp' && rnd() < 0.5) grandpaSays(pick(D.GRANDPA.hop)); if (lesson === 1 && main && b.hits === 1) { waitTap = true; } P.known['*touch'] = 1;
    } else if (e.type === 'chew') { A.goat(D.GOAT_TASTE[b.id] && b.id === 'cabbage' ? 'love' : 'hi'); A.crunch(); } else if (e.type === 'eaten') { A.crunch(); A.goat('laugh'); X.say(L('З’їла!', 'Eaten!'), RED, 34); X.dust(x, y, 8, '#9fd36a'); tell(L('Коза все з’їла', 'The goat ate it all'), T(['Смачного, рогата!', 'Bon appetit, horns!']), 'bad'); award('lunch'); }
    else if (e.type === 'pocket') { A.knock(); X.say(L('У кишеню!', 'Pocketed!'), PALE, 26); } else if (e.type === 'count') { A.count(e.n); if (e.n === 3) A.voice('c_count', lang, 1.2); } else if (e.type === 'stamp') { A.stamp(); X.say(L('Печатка: ½ твоя', 'Stamped: ½ is yours'), '#a8d0ff', 26); }
    else if (e.type === 'film') { X.flash(0.8); A.click(); X.say(L('Знімаю!', 'Filming!'), '#e6c8ff', 26); } else if (e.type === 'zero') { A.zero(); X.flash(0.6, '#ffd23f'); X.say(T(pick(D.ZERO)), GOLD, 26); } else if (e.type === 'fine') { A.sad(); X.shake(5); X.say(L('Мінус щабель', 'One step down'), RED, 26); }
    else if (e.type === 'refused') { A.knock(); X.say(L('Дешеве? Ні!', 'Too cheap!'), RED, 26); tell(L('Пан Гонорій повернув товар', 'Mister Honorius sent it back'), L('Йому неси вже після двох голів', 'Reach him after two other heads'), 'grey', 1900); }
    else if (e.type === 'parcel') { A.up(); X.say(L('І посилка!', 'And a parcel!'), '#a8d0ff', 26); } else if (e.type === 'butt') { A.goat('laugh'); A.thud(); X.shake(9); X.say(L('Буц!', 'Butt!'), GOLD, 38); } else if (e.type === 'broken') { A.crash(); X.star(x, y, 14); X.shake(5); X.say(L('Хрусь!', 'Crack!'), RED, 36); tell(thingName(b) + L(': тільки друзки', ': only shards left'), T(CLASS_TIP.fragile), 'bad', 1900); }
    else if (e.type === 'wall') { A.knock(); X.dust(x, y, 3, '#e8c48c'); } else if (e.type === 'medal') { A.stamp(); A.up(); X.dust(x, y, 10); X.say(L('Медаль рятує!', 'Saved by the medal!'), GOLD, 26); } else if (e.type === 'swipe') { A.accordion(); X.say(L('Гоп!', 'Hop!'), PALE, 26); }
    else if (e.type === 'runs') { A.thud(); X.dust(x, y, 10); X.say(L('Утік назад!', 'It ran back!'), PALE, 26); tell(thingName(b) + L(' біжить назад', ' runs back'), L('Другого разу не буде', 'Only once, mind you'), 'grey', 1700); }
    else if (e.type === 'ground') { A.thud(b.kind === 'gp'); X.dust(x, y, 14); X.shake(b.kind === 'gp' ? 10 : 5); buzz(b.kind === 'gp' ? 60 : 25); }
    else if (e.type === 'sold') sale(e);
  }
  function sale(e) {
    const b = e.b, great = e.mult >= 3, gp = e.kind === 'gp'; b.saleAt = 1; A.coins(great); X.coins(e.x, e.y, great ? 16 : 8); if (!gp) X.ring(e.x, e.y, GOLD); X.say('+' + money(e.price), GOLD, great ? 42 : 34); buzz(great ? [20, 30, 40] : 20); if (great) { X.shake(8); X.confetti(16); }
    const word = e.extra === 'one' ? L('На «один»! Удвічі!', 'On “one”! Double!') : e.extra === 'peak' ? L('На вершечку: +10%', 'At the very top: +10%') : e.extra === 'zero' ? L('Зайвий нуль: ×10!', 'An extra zero: ×10!') : ''; 
    const yes = pick(D.PEOPLE[e.who] ? D.PEOPLE[e.who].yes : D.CROWD.yes); speak(yes); tell(L('Продано: +', 'Sold: +') + money(e.price), word || T(yes), 'done', 1500);
    if (e.extra === 'peak') award('perfect'); if (e.kind === 'parcel') return; if (b.hits >= 2) award('bargain'); if (b.hits >= 4) invite('seer'); if (e.how === 'chew') award('tamer'); if (e.price >= 100000) invite('rich'); if (e.who === 'farmer' && !demoState && ++P.farmer) { keep(); if (P.farmer >= 5) unlockOutfit('farmer'); }
    if (gp) { if (e.mult >= 3) award('star'); if (e.mult >= 8) award('gold'); if (rnd() < 0.7) grandpaSays(pick(e.who === 'goat' ? D.GRANDPA.goatBuys : D.GRANDPA.sold)); } else { const it = S.plan.goods[S.shot]; if (it && it.hot && e.mult >= 3) award('demand'); if (e.id === 'moon') award('moon'); if (e.id === 'rocket' || M.tierOf(b.base) >= 6) unlockOutfit('space'); if (great && rnd() < 0.6) grandpaSays(pick(D.GRANDPA.great)); }
  }
  // The flight is over: money, the place where it fell, the next thing in the sling.
  function finishFlight() {
    const it = M.current(S), res = M.settle(S, w, sold); S.plan.thrown = 0; mode = 'idle'; steer = null; readyAt = performance.now() + M.TUNE.reload * 1000; w.balls = []; w.slow = 0; const again = S.phase === 'play' && M.current(S);
    if (res.spot) landing(res.spot, it); if (res.stamp) { A.coins(false); tell(L('Печатка врятувала ', 'The stamp saved ') + money(res.stamp), '', 'done', 1700); X.say('+' + money(res.stamp), GOLD, 32); }
    if (res.lost === 'ground' && !res.stamp) { tell(it.kind === 'gp' ? L('Дід приземлився сам', 'Grandpa landed by himself') : thingName(it) + L(': мимо', ': missed'), it.kind === 'gp' ? L('Сьогодні ночує вдома', 'He sleeps at home tonight') : T(pick(D.GRANDPA.lost)), 'bad', 1700); if (S.mode === 'endless') restart($('day'), 'hurt'); }
    if (S.streak >= 5) { award('streak'); if (S.streak === 5) grandpaSays(pick(D.GRANDPA.streak)); } if (res.contest) { A.fanfare(); X.confetti(40); X.say(L('Змагання виграно!', 'Competition won!'), MINT, 30); tell(L('Приз змагань: +', 'Competition prize: +') + money(res.contest), '', 'done', 2200); award('winner'); } if (res.copy) { A.click(); tell(L('Блогерська копія!', 'A blogger’s copy!'), L('Те саме ще раз, за пів ціни', 'The same again at half price'), 'done', 1500); }
    if (S.heat > 0 && !w.heat) { M.heatUp(w, S); A.fanfare(); X.confetti(30); X.say(L('Гарячий базар!', 'Hot market!'), '#ffb03c', 40); tell(L('Гарячий базар!', 'Hot market!'), L('Два кидки щаблем вище, людей більше', 'Two throws one step higher, more people'), 'done', 2200); award('fire'); } else if (!S.heat && w.heat) M.coolDown(w);
    if (lesson) { if (S.shot >= 2 && !demoState) ST.set('taught5', 1); lesson = S.day === 1 ? lesson + 1 : 0; }
    save(); renderTop(); sold = []; jump = 0;
    if (again) { if (M.current(S).kind === 'gp' && it.kind !== 'gp') { jump = 1; A.drum(); grandpaSays(pick(D.GRANDPA.turn)); if (S.mode === 'main' && S.day < 3) tell(S.day === 1 ? L('Дебют діда!', 'Grandpa’s debut!') : L('Дід набирає популярності!', 'Grandpa is getting popular!'), S.day === 1 ? L('Перша ж голова дає ×3,2', 'The very first head pays ×3.2') : L('Ціна одразу на два щаблі вища', 'His price starts two steps higher'), 'gp', 2400); if (res.pity) tell(L('Дідові аплодують!', 'The crowd cheers for Grandpa!'), L('Його ціна щаблем вища', 'His price is one step higher'), 'gp', 2200); } else if (!cardTimer || $('card').className === '') { clearTimeout(cardTimer); cardTimer = setTimeout(nextFace, 300); } }
    else { dayDone = true; timer = setTimeout(next, res.spot && it.kind === 'gp' ? 1900 : 1250); }
  }

  /* ---------- the clock ---------- */
  let last = 0; const FRAMES = { n: 0, slow: 0 };
  const view = { item: null, pull: null, arc: null, next: [], purse: [50, 0], money: b => money(M.priceOf(w, b)) };
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000 || 0); last = now; FRAMES.n++; if (dt > 0.034) FRAMES.slow++; rollMoney(now); if (!w || screen) { requestAnimationFrame(frame); return; }
    twang = Math.max(0, twang - dt * 3); bump = Math.max(0, bump - dt * 6); jump = Math.max(0, jump - dt * 0.7);
    if (demo) demo.think(dt); if (hitStop > 0) hitStop -= dt; else if (!waitTap && !busy) { if (slowMo > 0) slowMo -= dt; if (w.slow > 0) w.slow -= dt; const q = w.balls[0], choice = q && mode === 'fly' && q.state === 'fly' && q.owner >= 0 && !calm.matches && w.ladder[M.rungOf(q)] >= 3 && q.vy > -190 && q.vy < 40; const v = (ST_slow() ? 0.7 : 1) * (choice ? 0.4 : 1) * (slowMo > 0 ? 0.3 : w.slow > 0 ? 0.42 : 1); acc += dt * v; let guard = 0; while (acc >= M.DT && guard++ < 12) { acc -= M.DT; M.step(w); if (w.out.length) drain(); if (hitStop > 0 || waitTap) { acc = 0; break; } } if (guard >= 12) acc = 0; }
    if (mode === 'fly') { if (steer) { w.hold = true; } if (!M.flying(w)) finishFlight(); }
    if (!w || screen) { requestAnimationFrame(frame); return; } draw(now, dt); requestAnimationFrame(frame);
  }
  let slowFlag = -1; const ST_slow = () => (slowFlag < 0 ? (slowFlag = ST.get('slow', 0) ? 1 : 0) : slowFlag);
  function draw(now, dt) {
    const p = S.plan, it = M.current(S), left = p.goods.slice(S.shot).map(g => ({ kind: 'good', id: g.id, hot: g.hot })), all = left.concat(p.gpTries > 0 ? [{ kind: 'gp' }] : []);
    view.item = mode === 'fly' || dayDone ? it : it; view.gone = mode === 'fly' || dayDone || !it; view.next = all.slice(1); view.waiting = !!it && it.kind !== 'gp'; view.jump = jump; view.dusk = !!it && it.kind === 'gp' || dayDone; view.heat = S.heat > 0; view.close = slowMo > 0; view.bump = bump; view.twang = twang; view.arc = null; view.target = -1; view.pull = null; view.hand = null;
    const box = X.box, r = $('money'); view.purse = [(r.offsetLeft + 26 - box.ox) / box.k, (24 - box.oy) / box.k];
    if (drag && drag.v && mode === 'idle' && it) { const a = arcFor(drag.v, it); view.arc = a; view.target = a.target; drag.head = a.head; } else if (padAim && mode === 'idle' && it) { const a = arcFor(polar(padAim.a, padAim.p), it); view.arc = a; view.target = a.target; }
    if (mode === 'fly' && w.balls[0] && w.balls[0].seer && S.day) { const b = w.balls[0]; if (b.state === 'fly') { const q = M.predict(w, null, null, 1, 420); view.arc = { pts: q.pts, show: q.pts.length }; } }
    const pull = drag || (padAim ? { x: -Math.sin(padAim.a) * padAim.p * 60, y: Math.cos(padAim.a) * padAim.p * 60, power: padAim.p } : null); if (pull && mode === 'idle' && pull.power) view.pull = { x: pull.x, y: pull.y, power: pull.power };
    if (lesson === 1 && mode === 'idle' && !drag && !padAim && it && !demo) { const t = (now / 1000) % 2.2, q = M.clamp((t - 0.25) / 0.9, 0, 1), e = q * q * (3 - 2 * q); view.hand = { x: 210 - 8 * e, y: 590 + 62 * e, down: t > 0.2 && t < 1.6 }; if (t < 1.6) { view.pull = { x: -5 * e, y: 50 * e, power: 0.86 * e }; if (e > 0.25) { const a = arcFor(polar(0.06 * e, 0.86 * e), it); view.arc = a; view.target = a.target; } } }
    if (waitTap && !demo) { const b = w.balls[0]; view.hand = { x: b.x + 30, y: b.y + 74 + Math.sin(now / 130) * 5, down: Math.sin(now / 130) < 0 }; }
    if (lesson === 2 && mode === 'idle' && !note) tell(L('Не поспішай: друга голова дасть більше', 'Wait: the second head pays more'), L('Ціна росте з кожною головою', 'Every head raises the price'), 'aim', 2600);
    light(); renderStatus(now); X.frame(w, view, dt);
  }
  const polar = (a, p) => ({ vx: Math.sin(a) * p * M.TUNE.launch, vy: -Math.cos(a) * p * M.TUNE.launch });
  // finger moved by dx, dy on the screen
  function pullBy(dx, dy) { const k = X.k, u = dx / k, v = dy / k, d = Math.hypot(u, v), z = Math.min(1, d / M.MAX_PULL), a = M.aim(u, v); drag.pull = d >= M.MIN_PULL; drag.v = a && a.vy < -260 ? a : null; drag.power = z;  drag.x = d ? u / d * 62 * z : 0; drag.y = d ? v / d * 62 * z : 0; const n = Math.floor(z * 6); if (n !== drag.notch) { if (n > (drag.notch || 0)) A.creak(z); drag.notch = n; } }

  /* ---------- a skilled bot for videos and tests: SG.demo(seed) ---------- */
  let demo = null;
  function startDemo(seed) {
    const r = M.seeded('demo' + (seed || 1)), g = () => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(6.2832 * r()); demoState = M.newState('main', { seed: 'demo' + (seed || 1), guests: M.GUESTS }); S = demoState; S.told = 0; let plan = null, react0 = 0, seen = null, hold = false, idle = 0.4;
    // the whole flight as the bot would play it, seen slightly wrong
    const value = (from, it, bonus, a, p) => { const c = M.copyWorld(from), v = polar(a, p); M.launch(c, it, v.vx, v.vy, bonus); const b = c.balls[0]; let best = 0, n = 0; for (let i = 0; i < 1200 && M.flying(c); i++) { M.step(c); if (b.hits > n) { n = b.hits; if (M.sellable(b)) best = Math.max(best, M.priceOf(c, b) * Math.pow(0.86, n - 1)); if (n >= 7) break; } } return best; };
    demo = { think(dt) {
      if (!w || screen) return; if (mode === 'fly') { plan = null; const b = w.balls[0]; if (waitTap) { react0 += dt; if (react0 > 0.9) { react0 = 0; tapSell(); } return; } if (seen !== b || seen.n !== b.hits) { seen = b; seen.n = b.hits; react0 = 0; hold = false; if (b.hits) { const c = M.copyWorld(w); c.balls = [c.balls[0]]; const q = c.balls[0], h0 = q.hits, r0 = M.rungOf(q); q.vx += g() * 16; for (let i = 0; i < 330 && q.hits === h0 && q.state === 'fly'; i++) M.step(c); hold = q.hits > h0 && q.state !== 'lost' && M.rungOf(q) > r0 && c.ladder[M.rungOf(q)] > c.ladder[r0]; } } react0 += dt;
        if (!M.sellable(b)) return; if (b.zero > 0 && react0 > 0.2 || b.state === 'chew' && react0 > 0.35 || b.state === 'count' && b.wait < M.COUNT * 0.8 || b.state === 'fly' && !hold && react0 > 0.2 && (M.nearPeak(b) || b.vy > -60)) tapSell(); return; }
      if (dayDone || performance.now() < readyAt) { idle = 0.25; return; } const it = M.current(S); if (!it) return; if ((idle -= dt) > 0) return;
      if (!plan) { const c = M.copyWorld(w); c.balls = []; for (let i = 0; i < 168; i++) M.step(c); plan = { c, at: w.t + 168 * M.DT, k: 0, best: [-1, 0, 0.9], list: [] }; for (let a = -0.36; a <= 0.361; a += 0.04) for (let p = 0.7; p <= 1.001; p += 0.075) plan.list.push([a, p]); }
      const bonus = M.bonusRungs(S, it); for (let i = 0; i < 5 && plan.k < plan.list.length; i++, plan.k++) { const q = plan.list[plan.k], v = value(plan.c, it, bonus, q[0], q[1]); if (v > plan.best[0]) plan.best = [v, q[0], q[1]]; }
      const t = 1 - (plan.at - w.t) / (168 * M.DT), e = M.clamp((t - 0.25) / 0.5, 0, 1), s = e * e * (3 - 2 * e); padAim = { a: plan.best[1] * s, p: Math.max(0.05, plan.best[2] * s) }; if (w.t >= plan.at) { const q = plan.best; plan = null; idle = 0.2; fire(polar(q[1] + g() * 0.012, q[2])); } } };
    ST.set('taught5', ST.get('taught5', 0)); next(); return { stop: stopDemo };
  }
  function stopDemo() { if (!demo) return; demo = null; demoState = null; title(); }

  /* ---------- screens ---------- */
  // Banner of the studio site: only at .../dida/ on the web, under the evening paper and the endings, never during a deal.
  const WEB = /^https?:$/.test(location.protocol) && /\/dida\/(index\.html)?$/.test(location.pathname);
  if (WEB) { const s = document.createElement('script'); s.src = '../ads.js?4'; s.async = true; document.head.appendChild(s); }
  const banner = () => { if (WEB && window.BabaiAds) $('over').appendChild(window.BabaiAds.slot(lang)); };
  function show(html, cls, noHome) { const o = $('over'); $('lang').hidden = !noHome; o.dataset.home = noHome ? 'no' : 'yes'; o.className = cls || ''; o.innerHTML = html; o.hidden = false; o.scrollTop = 0; $('app').classList.add('cover'); $('app').dataset.scene = cls || ''; $('home').style.visibility = o.dataset.home === 'no' ? 'hidden' : ''; renderTop(); }
  // A new screen ignores taps until the player pauses, so frantic tapping never buys an upgrade or skips an ending.
  let lockedUntil = 0;
  const guard = () => { lockedUntil = performance.now() + 450; };
  addEventListener('pointerdown', () => { if (performance.now() < lockedUntil) lockedUntil = performance.now() + 450; }, true);
  const on = (id, fn) => { const b = $(id); if (b) b.addEventListener('click', () => { A.unlock(); if (performance.now() >= lockedUntil) fn(b); }); };
  const T_ICON = { // tiles of the main menu
    daily: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 2v5M16 2v5m-7.500 8 2.500 2.500 4.500-5"/>', endless: '<path d="M7.500 8.500c-6 0-6 7.500 0 7.500 4.500 0 4.500-7.500 9-7.500 6 0 6 7.500 0 7.500-4.500 0-4.500-7.500-9-7.500z"/>',
    album: '<path d="M12 9V7a2.500 2.500 0 1 1 2.500-2.500M12 9 3 16.500c-1 1-.500 2.500 1 2.500h16c1.500 0 2-1.500 1-2.500z"/>', settings: '<path d="M4 7h9m5 0h2M4 17h2m5 0h9"/><circle cx="15.500" cy="7" r="2.500"/><circle cx="8.500" cy="17" r="2.500"/>', lock: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>', share: '<path d="M12 15V3m0 0L7.500 7.500M12 3l4.500 4.500M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7"/>' };
  const line = id => '<svg class="ln" viewBox="0 0 24 24">' + T_ICON[id] + '</svg>';
  const LOGO = (WEB ? '<a class="logo" href="../">' : '<span class="logo">') + '<svg viewBox="0 0 40 40"><rect width="40" height="40" rx="11" fill="#2a160a"/><path d="M5 40C5 20 10 9 20 9s15 11 15 31z" fill="#6d3b1b"/><path d="m11 13-3-6 7 3m14 3 3-6-7 3" fill="#6d3b1b"/><ellipse cx="14.500" cy="22" rx="4.500" ry="5" fill="#ffcf33"/><ellipse cx="25.500" cy="22" rx="4.500" ry="5" fill="#ffcf33"/><circle cx="15.500" cy="23" r="2"/><circle cx="24.500" cy="23" r="2"/><path d="M14 31q6 4 12 0" fill="none" stroke="#fff6df" stroke-width="2" stroke-linecap="round"/></svg>' + (WEB ? '<u>Babai Games</u></a>' : 'Babai Games</span>');
  const ended = () => { const e = ST.get('ends', {}); return !!e && typeof e === 'object' && !!(e.endA || e.endB || e.endC); };
  const today = () => new Date().toISOString().slice(0, 10); // the same date for everybody, whatever the time zone
  const niceDate = k => { const d = new Date(k + 'T12:00:00Z'); try { return d.toLocaleDateString(lang ? 'en-GB' : 'uk-UA', { day: 'numeric', month: 'long', timeZone: 'UTC' }); } catch (e) { return k; } };
  const guestsNow = () => { const fresh = M.GUESTS.filter(k => P.guests[k] === 1); return fresh.length ? fresh : M.GUESTS.filter(k => P.guests[k]); };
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
    leave(); S = open('main') || M.newState(); shown = S.money; $('money').textContent = money(shown); screen = title;
    const best = bestDays(), have = ACH.filter(id => ach[id]).length, going = S.day > 1 || S.phase !== 'play', free = ended(), done = P.daily[today()];
    const tile = (id, name, note, locked) => '<button class="tile' + (locked ? ' locked' : '') + '" id="t-' + id + '">' + line(locked ? 'lock' : id) + '<b>' + name + '</b><small>' + note + '</small></button>';
    show('<div class="pic home"><div class="rays"></div><h1>' + L('<span style="--n:6.1">Продай</span> <span style="--n:3.9">діда</span>', '<span style="--n:4">Sell</span> <span style="--n:7">Grandpa</span>') + '</h1><div class="p">' + personHtml('goat_sly', 'chew') + '</div><div class="p fl">' + grandpaHtml(S.ups, 'breathe') + '<div class="price">1 ₴</div></div></div><div class="box"><p>' + (best ? L('Рекорд: мільйон за ', 'Best: a million in ') + days(best) : L('Кидай товар у натовп. Кожна голова піднімає ціну. Наприкінці дня летить дід!', 'Fling goods into the crowd. Every head raises the price. Grandpa flies last!')) + '</p>' + noSave(going) + '<button class="go" id="play">' + (going ? L('Продовжити, день ', 'Continue, day ') + S.day : L('Продати діда', 'Sell Grandpa')) + '</button>' + (going ? '<button class="text" id="fresh">' + L('Почати спочатку', 'Start over') + '</button>' : '') +
      '<div class="tiles">' + tile('daily', L('Виклик', 'Daily'), done ? L('рекорд є', 'done') : L('новий!', 'new!')) + tile('endless', L('Без кінця', 'Endless'), free ? L('3 спроби', '3 tries') : L('після фіналу', 'after an ending'), !free) + tile('album', L('Альбом', 'Album'), have + '/' + ACH.length) + tile('settings', L('Звук', 'Sound'), L('і мова', '& text')) + '</div><div class="foot">' + LOGO + '<small>v' + SG.meta.version + '</small></div></div>', 'poster', true);
    on('retry', () => { if (ST.closed) { location.reload(); return; } ST.check() ? title() : restart($('nosave'), 'no'); });
    on('play', () => { A.tap(); if (S.day === 1 && S.phase === 'play') A.voice('g_sell', lang); next(); });
    on('fresh', b => { if (!b.dataset.sure) { b.dataset.sure = 1; b.classList.add('warn'); b.textContent = L('Точно? Гра почнеться з 1 ₴', 'Sure? The game restarts from 1 ₴'); return; } start(M.newState()); });
    on('t-daily', () => { A.tap(); dailyMenu(); }); on('t-album', () => { A.tap(); album('outfits'); }); on('t-settings', () => { A.tap(); settings(); });
    on('t-endless', b => { if (!free) { A.sad(); restart(b, 'no'); toast(['Спершу зароби мільйон і побач будь-який фінал', 'First make a million and see any ending']); return; } A.tap(); endlessMenu(); });
  }
  const backTo = fn => on('back', () => { A.tap(); fn(); }), BACK = () => '<button class="alt" id="back">' + L('Назад', 'Back') + '</button>';

  function dailyMenu() {
    leave(); screen = dailyMenu; const k = today(), old = open('daily'), going = old && old.seed === k && old.phase !== 'result', last = Object.keys(P.daily).sort().slice(-4).reverse();
    show('<div class="pic"><div class="p">' + personHtml('mayor', 'breathe') + '</div><div class="p fl">' + grandpaHtml(0, 'sway') + '</div><div class="stamp blue">' + niceDate(k) + '</div></div><div class="box"><h2>' + L('Виклик дня', 'Daily challenge') + '</h2><p>' + L('5 днів і ' + money(M.DAILY.money) + ' на старті. Люди, товар і події сьогодні в усіх однакові. Скільки заробиш?', '5 days, ' + money(M.DAILY.money) + ' to start. Everyone gets the same people, goods and events today. How much can you make?') + '</p>' + (last.length ? '<div class="scores"><small>' + L('Твої рекорди на цьому пристрої', 'Your records on this device') + '</small>' + last.map(d => '<span' + (d === k ? ' class="now"' : '') + '>' + niceDate(d) + '<b>' + money(P.daily[d]) + '</b></span>').join('') + '</div>' : '') + '<button class="go" id="go">' + (going ? L('Продовжити, день ', 'Continue, day ') + old.day : P.daily[k] ? L('Побити рекорд', 'Beat the record') : L('Почати', 'Start')) + '</button>' + BACK() + '</div>', '', true);
    on('go', () => { A.tap(); start(going ? old : M.newState('daily', { seed: k })); }); backTo(title);
  }
  function endlessMenu() {
    leave(); screen = endlessMenu; const old = open('endless'), going = old && old.phase !== 'over';
    show('<div class="pic"><div class="p">' + personHtml('goat_sly', 'chew') + '</div><div class="p fl">' + grandpaHtml(5, 'sway') + '</div></div><div class="box"><h2>' + L('Базар без кінця', 'Endless market') + '</h2><p>' + L('Мільйон у кишені, у рогатці стадіони й планети. Прилавки щодня швидші. Три падіння, і базар зачиняється.', 'A million in your pocket, stadiums and planets in the sling. The counters move faster every day. Three drops and the market closes.') + '</p>' + (P.top.money ? '<p>' + L('Рекорд: ', 'Best: ') + money(P.top.money) + ', ' + days(P.top.days) + '</p>' : '') + '<button class="go" id="go">' + (going ? L('Продовжити, день ', 'Continue, day ') + old.day : L('Відкрити базар', 'Open the market')) + '</button>' + BACK() + '</div>', '', true);
    on('go', () => { A.tap(); start(going ? old : M.newState('endless', { guests: guestsNow() })); }); backTo(title);
  }
  function settings() {
    screen = settings; const v = A.volume, row = (k, name) => '<label>' + name + '<input type="range" min="0" max="100" step="5" value="' + Math.round(v[k] * 100) + '" id="v-' + k + '"></label>';
    show('<div class="box all"><h2>' + L('Звук і мова', 'Sound and language') + '</h2><div class="sets">' + row('music', L('Музика й гомін базару', 'Music and market noise')) + row('fx', L('Звуки й коза', 'Sounds and the goat')) + row('voice', L('Голоси', 'Voices')) + '</div><label class="tick"><input type="checkbox" id="slow"' + (ST.get('slow', 0) ? ' checked' : '') + '><span>' + L('Спокійна гра: усе летить повільніше', 'Calm game: everything flies slower') + '</span></label><button class="alt" id="mute">' + (A.on ? L('Вимкнути весь звук', 'Mute everything') : L('Увімкнути звук', 'Turn sound on')) + '</button><button class="alt" id="tongue">' + L('Switch to English', 'Перейти на українську') + '</button><p class="fine">' + LOGO + '<br>' + L('Продай діда ' + SG.meta.version + '. Прогрес зберігається лише на цьому пристрої. На сайті студії є банери та знеособлений лічильник відвідувань. Голоси й частину малюнків створено за допомогою ШІ.', 'Sell Grandpa ' + SG.meta.version + '. Progress stays on this device only. The studio site shows banners and counts visits anonymously. Voices and some of the art were made with AI.') + '</p><button class="go" id="back">' + L('Назад', 'Back') + '</button></div>', '', true);
    ['music', 'fx', 'voice'].forEach(k => { const i = $('v-' + k); i.addEventListener('input', () => A.setVolume(k, i.value / 100)); i.addEventListener('change', () => { ST.set('volume', A.volume); A.unlock(); if (k === 'fx') A.goat('hi'); if (k === 'voice') A.voice('g_great', lang); }); });
    $('slow').addEventListener('change', e => ST.set('slow', e.target.checked ? 1 : 0)); on('mute', () => { $('sound').click(); settings(); }); on('tongue', () => $('lang').click()); backTo(title);
  }
  // Outfits, guests and achievements in one place.
  function album(tab, note) {
    screen = () => album(tab, note); const tabs = [['outfits', L('Костюми', 'Outfits')], ['guests', L('Гості', 'Guests')], ['photos', L('Фото', 'Photos')], ['trophies', L('Нагороди', 'Awards')]]; let body = '';
    if (tab === 'outfits') { const ids = Object.keys(D.OUTFITS), pickd = note || P.wear, o = D.OUTFITS[pickd]; body = '<div class="look"><div class="p fl">' + grandpaHtml(5, 'breathe', pickd) + '</div><div><b>' + T(o[0]) + '</b><p>' + (P.outfits[pickd] ? L('«', '“') + T(o[2]) + L('»', '”') : L('Як отримати: ', 'How to get it: ') + low(T(o[1]))) + '</p></div></div><div class="grid">' + ids.map(k => '<button data-k="' + k + '" aria-label="' + T(D.OUTFITS[k][0]) + '" class="' + (P.outfits[k] ? '' : 'dark') + (k === P.wear ? ' on' : '') + '"><div class="fl">' + grandpaHtml(k === 'plain' ? 2 : 0, '', k) + '</div></button>').join('') + '</div>'; }
    if (tab === 'guests') body = '<ul>' + M.GUESTS.map(k => { const q = D.PEOPLE[k], ok = P.guests[k]; return '<li class="' + (ok ? 'has' : 'dark') + '"><div class="mini">' + personHtml(k, '') + '</div><div><b>' + (ok ? T(q.name) : L('Таємний гість', 'Secret guest')) + '</b><small>' + (ok ? T(q.gift) : L('Щоб прийшов: ', 'To meet: ') + low(T(q.how))) + (ok === 1 ? ' ' + L('Уже в дорозі!', 'On the way!') : '') + '</small></div></li>'; }).join('') + '</ul>';
    if (tab === 'photos') body = '<p>' + L('Куди падав дід і товар: ', 'Where Grandpa and the goods landed: ') + Object.keys(P.photos).length + '/' + F.KEYS.length + '</p><div class="shots">' + F.KEYS.map(k => '<figure class="' + (P.photos[k] ? '' : 'dark') + '">' + (P.photos[k] ? F.html(k, grandpaHtml(0, '')) : '<div class="land"><b>?</b></div>') + '<figcaption>' + (P.photos[k] ? T(F.spots[k].name) : L('Ще не падав', 'Not yet')) + '</figcaption></figure>').join('') + '</div>';
    if (tab === 'trophies') body = '<ul>' + ACH.map(id => { const a = D.ACHIEVEMENTS[id], hid = a[2] && !ach[id]; return '<li class="' + (ach[id] ? 'has' : '') + '">' + STAR + '<div><b>' + (hid ? '???' : T(a[0])) + '</b><small>' + (hid ? L('Таємна нагорода', 'A secret award') : T(a[1])) + '</small></div></li>'; }).join('') + '</ul>';
    const keepScroll = !$('over').hidden && $('over').querySelector('.album') ? $('over').scrollTop : 0;
    show('<div class="box all album"><div class="tabs">' + tabs.map(x => '<button data-tab="' + x[0] + '" class="' + (x[0] === tab ? 'on' : '') + '">' + x[1] + '</button>').join('') + '</div>' + body + '<button class="go" id="back">' + L('Назад', 'Back') + '</button></div>', '', true); if (note) $('over').scrollTop = keepScroll;
    $('over').querySelectorAll('[data-tab]').forEach(b => b.addEventListener('click', () => { A.unlock(); A.tap(); album(b.dataset.tab); }));
    $('over').querySelectorAll('[data-k]').forEach(b => b.addEventListener('click', () => { const k = b.dataset.k; A.unlock(); if (P.outfits[k]) { if (P.wear !== k) { P.wear = k; keep(); A.up(); if (k !== 'plain') A.voice('g_look', lang); } else A.tap(); } else A.tap(); album('outfits', k); })); backTo(title);
  }
  const low = x => (/^.[A-ZА-ЯІЇЄҐ]/.test(x) ? x : x[0].toLowerCase() + x.slice(1));

  // Morning news: the special day is named before the first throw.
  function announce(first) {
    leave(); screen = () => announce(false); const ev = S.plan.ev, k = ev[0], goats = ev.includes('goats'), side = k === 'inspect' ? 's42' : k === 'contest' ? 'mayor' : k === 'rich' ? 'rich' : '';
    show('<div class="pic news"><div class="rays"></div>' + (goats ? '<div class="p">' + personHtml('goat_wow', 'chew') + '</div>' : '') + '<div class="p fl">' + grandpaHtml(S.ups, k === 'festival' || k === 'birthday' ? 'bounce' : 'sway', k === 'birthday' ? 'birthday' : '') + '</div>' + (goats ? '<div class="p">' + personHtml('goat_sly', 'chew') + '</div>' : side ? '<div class="p">' + personHtml(side, 'breathe') + '</div>' : '') + '<div class="say">' + T(D.GRANDPA.special[k]) + '</div></div><div class="box"><small>' + L('Сьогодні, день ', 'Today, day ') + S.day + '</small>' + ev.map(x => '<h2>' + T(D.SPECIALS[x].name) + '</h2><p>' + T(D.SPECIALS[x].text) + '</p>').join('') + '<button class="go" id="open">' + L('На базар!', 'To the market!') + '</button></div>');
    if (first) { guard(); goats ? A.goat('laugh') : A.fanfare(); burst($('over').querySelector('.pic'), 24, false); }
    on('open', () => { S.told = S.day; save(); A.tap(); if (S.mode !== 'daily') { ev.forEach(x => { P.days[x] = 1; }); keep(); if (M.EVENTS.every(x => P.days[x])) award('calendar'); } if (ev.includes('birthday')) unlockOutfit('birthday'); next(true); });
  }
  const days = n => lang ? n + (n === 1 ? ' day' : ' days') : n + ' ' + (n % 10 === 1 && n % 100 !== 11 ? 'день' : n % 10 > 1 && n % 10 < 5 && (n % 100 < 12 || n % 100 > 14) ? 'дні' : 'днів');
  /* ---------- the village newspaper: every evening and the summary of the game ---------- */
  const LAMPS = '<svg class="lamps" viewBox="0 0 390 90" preserveAspectRatio="xMidYMin slice" aria-hidden="true"><path d="M-10 12Q95 84 195 46T400 18" fill="none" stroke="#120b2b" stroke-width="3"/>' + [[12, 24], [62, 45], [112, 55], [163, 53], [213, 38], [264, 25], [315, 19], [368, 18]].map((q, i) => '<g transform="translate(' + q[0] + ' ' + q[1] + ')"><circle cy="13" r="23" fill="#ffd35a" opacity=".2"/><rect x="-4" y="-2" width="8" height="8" fill="#120b2b"/><circle class="lamp" style="animation-delay:-' + i * 0.7 + 's" cy="13" r="8.500" fill="#ffe08a" stroke="#120b2b" stroke-width="2.500"/></g>').join('') + '</svg>';
  const PAPER = ['Базарний вісник', 'Market Herald'], COST = [['Ціна: одна капустина', 'Price: one cabbage'], ['Ціна: торгуйтеся', 'Price: haggle for it'], ['Ціна: дві цибулини', 'Price: two onions'], ['Козі безкоштовно', 'Free for the goat'], ['Ціна: чесне слово', 'Price: your word']];
  const masthead = left => '<header><b>' + T(PAPER) + '</b><div><span>' + left + '</span><span class="cost">' + T(COST[S.day % COST.length]) + '</span></div></header>';
  // The evening: who brought Grandpa back, or where he landed.
  function closeDay() {
    const p = S.plan; if (p.closed) return; p.closed = 1; S.event = null;
    if (p.gpBest) { let free = D.RETURNS.map((x, i) => i).filter(i => !S.seen.includes(i)); if (!free.length) { S.seen = []; free = D.RETURNS.map((x, i) => i); } S.event = S.mode === 'main' && S.day === 1 ? 3 : pick(free); S.seen.push(S.event); if (!demoState) { P.back++; keep(); if (P.back >= 5) invite('postman'); } }
    else award('home'); if (!p.sales.length) award('zero'); if (S.ups.length >= 4) award('wardrobe'); if (S.mode === 'endless' && S.day >= 10) award('marathon'); save();
  }
  function todayGains() { const l = prizes().slice(S.plan.gains || 0).filter(x => x.k !== 'note'); return l.length ? '<div class="recap"><h3>' + L('Нове сьогодні', 'New today') + '</h3><ul>' + prizeList(l) + '</ul></div>' : ''; }
  function dayEnd(sound) {
    leave(); closeDay(); screen = () => dayEnd(false); const p = S.plan, back = S.event !== null && !!p.gpTo, endless = S.mode === 'endless', buyer = back ? D.PEOPLE[p.gpTo] : null, spot = p.spot || 'hay', side = p.photo;
    const money2 = (a, b, cls) => '<div class="pay"><span>' + a + '</span><b class="' + (cls || '') + '">' + b + '</b></div>';
    show(LAMPS + '<article class="paper news5"><header><b>' + T(PAPER) + '</b><span>' + L('День ', 'Day ') + S.day + '</span></header><h2>' + (back ? L('Діда повернули', 'Grandpa returned') : T(F.spots[spot].head)) + '</h2>' +
      (back ? '<div class="pic photo"><div class="p">' + personHtml(p.gpTo === 'goat' ? 'goat_annoyed' : p.gpTo, buyer ? buyer.anim : 'breathe') + '</div><div class="p fl ' + (sound ? 'knock' : '') + '" id="egp">' + grandpaHtml(S.ups, 'sway') + '</div><div id="efx"></div></div>' : '<div class="pic photo miss" id="egp">' + F.html(spot, grandpaHtml(S.ups, 'sway')) + '<div id="efx"></div></div>') +
      '<div class="stamp">' + (back ? L('Забирайте!', 'Take him!') : L('Не продано', 'Not sold')) + '</div><p class="lead">' + (back ? T(D.RETURNS[S.event]) : T(F.spots[spot].line)) + '</p></article>' +
      (S.offer ? '<div class="gift"><h3>' + L('Подарунок дідові: обери один', 'A present for Grandpa: pick one') + '</h3>' + S.offer.map(k => '<button class="alt" data-up="' + k + '"><span class="ic">' + icon(k) + '</span><span><b>' + T(D.UPGRADE_TEXT[k].name) + '</b><small>' + T(D.UPGRADE_TEXT[k].does) + '</small></span></button>').join('') + '</div>' : '') +
      money2(back ? L('За діда дали', 'Grandpa sold for') : L('За фото заплатили', 'Paid for the photo'), '+' + money(back ? p.gpBest : p.fee || 0)) + money2(L('Разом за день', 'The whole day'), (p.earned < 0 ? '−' : '+') + money(Math.abs(p.earned)), p.earned < 0 ? 'minus' : '') +
      '<button class="go" id="next">' + (S.offer ? L('Спершу подарунок', 'Pick a present first') : L('Завтра знову на базар', 'Back to market')) + '</button>' +
      (side ? '<div class="found"><div class="snap">' + F.html(side.spot, '<img src="' + pic('item_' + side.id) + '" alt="">', true) + '</div><p><b>' + L('Бюро знахідок', 'Lost and found') + '</b>' + T(D.GOODS[side.id]) + ': ' + T(F.spots[side.spot].good) + '.</p></div>' : '') + (endless ? '<p class="extra">' + L('Лишилося спроб: ', 'Drops left: ') + S.lives + '. ' + L('Завтра прилавки швидші.', 'Tomorrow the counters move faster.') + '</p>' : '') + todayGains(), 'evening');
    // presents to choose: they are brought into view by themselves, and no button lies over them
    $('over').classList.toggle('choose', !!S.offer); if (S.offer) setTimeout(() => { const g = $('over').querySelector('.gift'); if (g && S.phase === 'dayend' && screen) { const o = $('over'), top = o.scrollTop + g.getBoundingClientRect().bottom - o.getBoundingClientRect().bottom + 14; if (top > o.scrollTop) o.scrollTo({ top, behavior: calm.matches ? 'auto' : 'smooth' }); } }, sound ? 1500 : 60);
    banner();
    if (sound) { guard(); if (back) { A.back(); if (rnd() < 0.5) setTimeout(() => { if (S.phase === 'dayend' && screen) A.voice('g_home', lang); }, 1300); } else A.click(); }
    $('over').querySelectorAll('[data-up]').forEach(b => b.addEventListener('click', () => { if (performance.now() < lockedUntil || !M.takeUpgrade(S, b.dataset.up)) return; save(); A.up(); if (S.ups.length >= 4) award('wardrobe'); const k = b.dataset.up; dayEnd(false); const s = document.createElement('div'); s.className = 'say quote'; s.textContent = T(D.UPGRADE_TEXT[k].line); $('over').querySelector('.lead').after(s); $('over').scrollTop = 0; burst($('efx'), 26, false); A.voice('g_look', lang); }));
    on('next', b => { if (b.disabled || S.phase !== 'dayend') return; if (S.offer) { restart($('over').querySelector('.gift'), 'no'); $('over').querySelector('.gift').scrollIntoView({ block: 'center' }); A.knock(); return; } b.disabled = true; A.tap(); tomorrow(); });
    if (demo) { const s = S; setTimeout(() => { if (!demo || S !== s) return; const u = $('over').querySelector('[data-up]'); if (u) { lockedUntil = 0; u.click(); } setTimeout(() => { if (demo && S === s && s.phase === 'dayend') { lockedUntil = 0; tomorrow(); } }, 1600); }, 2200); }
  }
  // From the third day on the studio's advert may stand between two days, never inside a day.
  async function tomorrow() {
    if (S.day + 1 >= 3 && WEB && !demo && window.BabaiAds && window.BabaiAds.popup) { busy = true; try { await window.BabaiAds.popup(lang); } catch (e) { /* the game goes on */ } busy = false; }
    if (S.phase !== 'dayend') return; M.startDay(S, guestsNow()); S.plan.gains = prizes().length; save(); next();
  }

  function record() { if (S.recorded) return; S.recorded = true; const b = bestDays(); if (!b || S.day < b) ST.set('best', S.day); save(); award('million'); if (S.day <= 8) award('fast'); }
  function finale() {
    leave(); const first = !S.recorded; hush(); record(); screen = finale;
    show('<div class="pic"><div class="p">' + personHtml('goat_happy', 'chew') + '</div><div class="p fl">' + grandpaHtml(S.ups, 'sway') + '</div><div class="stamp">' + money(S.money) + '</div><div id="efx"></div></div><div class="box"><h2>' + L('Мільйон! Але коза купила діда. І повертати не збирається.', 'A million! But the goat bought Grandpa. And she is not giving him back.') + '</h2><p>' + L('Мільйон за ', 'A million in ') + days(S.day) + '. ' + L('Хочеш діда назад? Віддавай усе.', 'Want Grandpa back? Hand over everything.') + '</p><button class="go" id="a">' + L('Викупити діда', 'Buy Grandpa back') + '</button><button class="alt" id="b">' + L('Лишити гроші собі', 'Keep the money') + '</button>' + (M.thirdWay(S) ? '<button class="alt odd" id="c">' + L('Запитати козу, чому', 'Ask the goat why') + '</button>' : '') + (prizes().length ? '<small>' + L('Нагороди цієї гри чекають у підсумках: ', 'Rewards of this game wait in the summary: ') + prizes().length + '</small>' : '') + '</div>');
    if (first) { guard(); A.fanfare(); burst($('efx'), 50, false); setTimeout(() => A.voice('g_million', lang), 900); }
    on('a', () => { if (S.phase !== 'final') return; S.phase = 'endA'; S.money = 1; save(); ending('endA', true); });
    on('c', () => { if (S.phase !== 'final' || !M.thirdWay(S)) return; S.phase = 'endC'; S.money -= 1; save(); ending('endC', true); });
    on('b', () => { if (S.phase !== 'final') return; S.phase = 'endB'; save(); ending('endB', true); });
  }
  const BANK = () => '<svg class="facade" viewBox="0 0 600 470" preserveAspectRatio="xMidYMax meet"><g stroke="' + INK + '" stroke-width="8" stroke-linejoin="round"><path d="M20 150 300 20l280 130z" fill="#f3e6c8"/><rect x="34" y="150" width="532" height="58" fill="#7a2f2a"/>' + [54, 172, 384, 502].map(x => '<rect x="' + x + '" y="208" width="44" height="250" fill="#fff6df"/>').join('') + '<rect x="98" y="208" width="404" height="250" fill="#0000"/></g><circle cx="300" cy="98" r="30" fill="#ffcf33" stroke="' + INK + '" stroke-width="7"/><text x="300" y="112" text-anchor="middle" font-size="38" font-weight="800" fill="' + INK + '">₴</text><text class="sign" x="300" y="191" text-anchor="middle">' + L('Банк «Коза і дід»', 'Goat &amp; Grandpa Bank') + '</text></svg>';
  const RECEIPT = () => '<div class="receipt"><b>' + L('ЧЕК', 'RECEIPT') + '</b><span>' + L('12 травня 1970', '12 May 1970') + '</span><span>' + L('Коза, 1 шт.', 'Goat, 1 pc.') + '</span><span>' + L('Ціна: 1 карбованець', 'Price: 1 karbovanets') + '</span><span>' + L('Продавець: дід', 'Seller: Grandpa') + '</span><b>' + L('Гарантія 60 років', 'Warranty: 60 years') + '</b></div>';
  function ending(which, first) {
    leave(); screen = () => ending(which); const best = bestDays() || S.day, seen = ST.get('ends', {}) || {}; let hint = which === 'endA' ? L('Є ще один фінал. Там дід стає банкіром.', 'There is another ending. Grandpa becomes a banker.') : L('Є ще один фінал. Там дід удома.', 'There is another ending. Grandpa comes home there.');
    if (which === 'endC') hint = L('Третій фінал знайдено. Коза нікому не розкаже.', 'You found the third ending. The goat will not tell.'); else if (seen.endA && seen.endB) hint = seen.endC ? L('Усі три фінали твої.', 'All three endings are yours.') : L('Кажуть, є й третій. Коза довіряє тому, хто нічого їй не продав і лишав діда ночувати вдома.', 'They say there is a third. The goat trusts those who never sold her a thing and let Grandpa sleep at home.');
    const result = '<p>' + L('Мільйон за ', 'A million in ') + days(S.day) + '. ' + L('Рекорд: ', 'Best: ') + days(best) + '</p><button class="go" id="recap">' + L('Підсумки гри', 'Game summary') + '</button><div class="duo"><button class="alt" id="share">' + line('share') + L('Похвалитися', 'Show off') + '</button><button class="alt" id="again">' + L('Грати ще раз', 'Play again') + '</button></div><small>' + hint + '</small></div>';
    if (which === 'endA') show('<div class="pic"><div class="say">' + L('А скільки за козу дадуть?', 'So, how much would they pay for the goat?') + '</div><div class="p big fl">' + grandpaHtml(S.ups, 'bounce') + '</div><div class="p" style="width:min(30cqw,42cqh)">' + personHtml('goat_angry', 'fidget') + '</div><div id="efx"></div></div><div class="box"><h2>' + L('Дід удома! У кишені знову 1 гривня, зате чай уже на столі.', 'Grandpa is home! You have 1 hryvnia again, but the tea is ready.') + '</h2>' + result);
    else if (which === 'endC') show('<div class="pic tall"><div class="p">' + personHtml('goat_love', 'chew') + '</div><div class="p fl">' + grandpaHtml(S.ups, 'nod') + '</div><div class="say">' + L('Я ж казав: чек не викидай!', 'I told you to keep the receipt!') + '</div><div id="efx"></div></div><div class="box"><h2>' + L('Коза дістала чек. Дід продав її ще 1970 року!', 'The goat pulled out a receipt. Grandpa sold her back in 1970!') + '</h2>' + RECEIPT() + '<p>' + L('Вона викуповувала не діда, а своє дитинство. Ти нічого їй не продав, тож вона повертається до вас за гарантією. Удома тепер дід, коза й мільйон без однієї гривні.', 'She was not buying Grandpa, she was buying back her childhood. You never sold her a thing, so she comes home under warranty. Now you have Grandpa, a goat and a million minus one hryvnia.') + '</p>' + result);
    else show('<div class="pic">' + BANK() + '<div class="p" style="width:min(33cqw,36cqh)">' + personHtml('goat_happy', 'chew') + '</div><div class="p fl" style="width:min(33cqw,36cqh)">' + grandpaHtml(S.ups, 'nod') + '</div><div id="efx"></div></div><div class="box"><h2>' + L('У тебе мільйон і тиша. А коза з дідом відкрили банк.', 'You have a million and silence. The goat and Grandpa opened a bank.') + '</h2><div class="bill"><span>' + L('Рахунок за користування дідом', 'Invoice for the use of Grandpa') + '</span><b>' + money(S.money + 1) + '</b><small>' + L('Сплатити до вчора. З повагою, Коза', 'Due yesterday. Sincerely, the Goat') + '</small></div>' + result, 'bank');
    if (first) { const e = seen; e[which] = 1; ST.set('ends', e); emit('ending', { ending: which, days: S.day }); if (e.endA && e.endB) award('both'); if (which === 'endC') award('secret');
      guard(); which === 'endB' ? A.goat('laugh') : A.fanfare(); if (which === 'endC') setTimeout(() => A.goat('love'), 1100); if (which === 'endA') setTimeout(() => A.voice('g_howmuch', lang), 1100); burst($('efx'), which === 'endB' ? 30 : 60, which === 'endB'); }
    banner();
    on('recap', () => { A.tap(); recap(which); }); on('again', () => start(M.newState())); on('share', () => { A.tap(); shareResult(); });
  }
  /* ---------- one calm summary instead of a queue of pop-ups ---------- */
  const prizes = () => (S.gains || []).filter(x => (x.k === 'award' ? D.ACHIEVEMENTS[x.id] : x.k === 'outfit' ? D.OUTFITS[x.id] : x.k === 'guest' ? D.PEOPLE[x.id] : x.t));
  const safe = t => t.replace(/[&<>"]/g, c => '&#' + c.charCodeAt(0) + ';');
  function prizeList(list) {
    const by = { award: [], outfit: [], guest: [], note: [] }; (list || prizes()).forEach(x => by[x.k].push(x));
    const row = (art, name, note) => '<li class="has">' + art + '<div><b>' + name + '</b>' + (note ? '<small>' + note + '</small>' : '') + '</div></li>', mini = h => '<div class="mini">' + h + '</div>';
    return by.outfit.map(x => row(mini(grandpaHtml(0, '', x.id)), T(D.OUTFITS[x.id][0]), L('новий костюм', 'new outfit'))).concat(by.guest.map(x => row(mini(personHtml(x.id, '')), T(D.PEOPLE[x.id].name), L('скоро прийде на базар', 'coming to the market soon'))), by.award.map(x => row(STAR, T(D.ACHIEVEMENTS[x.id][0]), T(D.ACHIEVEMENTS[x.id][1]))), by.note.map(x => row(STAR, safe(T(x.t))))).join('');
  }
  const unsavedNote = () => (ST.persistent ? '' : '<p class="lost">' + L('Браузер не зберігає прогрес. Збережи картинку на згадку.', 'The browser is not saving progress. Save the picture as a keepsake.') + '</p>');
  const ENDS = { endA: ['Дід удома', 'Grandpa is home', 'Дід дорожчий за мільйон', 'Grandpa is worth more than a million'], endB: ['Банк «Коза і дід»', 'Goat & Grandpa Bank', 'Мільйон твій, дід банкір', 'You keep the million, Grandpa is a banker'], endC: ['Гарантія 60 років', 'Warranty: 60 years', 'Дід, коза й мільйон без гривні', 'Grandpa, the goat and a million minus one'] };
  function recap(which) {
    leave(); screen = () => recap(which); const seen = ST.get('ends', {}) || {}, R = S.run, e = ENDS[which], list = prizeList(), fact = (a, b) => '<span>' + a + '<b>' + b + '</b></span>', all = Object.keys(ENDS);
    show(LAMPS + '<article class="paper recap">' + masthead(L('Підсумки гри', 'Game summary')) + '<div class="look"><div class="p fl">' + grandpaHtml(S.ups, 'breathe') + '</div><div><small>' + L('Твій фінал', 'Your ending') + '</small><b>' + safe(e[lang]) + '</b><p>' + e[2 + lang] + '</p></div></div>' +
      '<div class="scores">' + fact(L('Мільйон за', 'A million in'), days(S.day)) + fact(L('Рекорд', 'Best'), days(bestDays() || S.day)) + (R.deals ? fact(L('Продажів', 'Sales'), R.deals) : '') + (R.best ? fact(L('Найдорожче', 'Best sale'), money(R.best)) : '') + (R.back ? fact(L('Діда повернули', 'Grandpa returned'), times(R.back)) : '') + '</div>' + unsavedNote() +
      '<h3>' + L('Фінали: ', 'Endings: ') + all.filter(k => seen[k]).length + L(' із ', ' of ') + all.length + '</h3><div class="ends">' + all.map(k => '<span class="' + (seen[k] ? 'has' : '') + (k === which ? ' me' : '') + '">' + (seen[k] ? safe(ENDS[k][lang]) : '???') + '</span>').join('') + '</div>' +
      '<h3>' + L('Отримано в цій грі', 'Earned in this game') + '</h3>' + (list ? '<ul>' + list + '</ul>' : '<p>' + L('Цього разу без нових нагород.', 'No new rewards this time.') + '</p>') + '<p>' + L('Усього нагород: ', 'Awards in total: ') + ACH.filter(id => ach[id]).length + '/' + ACH.length + '</p></article><div class="after">' +
      '<button class="go" id="share">' + line('share') + L('Похвалитися', 'Show off') + '</button><div class="duo"><button class="alt" id="again">' + L('Грати ще раз', 'Play again') + '</button><button class="alt" id="more">' + L('Базар без кінця', 'Endless market') + '</button></div><button class="text" id="back">' + L('Назад до фіналу', 'Back to the ending') + '</button></div>', 'evening');
    on('share', () => { A.tap(); shareResult(); }); on('again', () => start(M.newState())); on('more', () => { A.tap(); endlessMenu(); }); backTo(() => ending(which));
  }
  // Last screen of the daily challenge and of the endless market.
  function finish() {
    leave(); const daily = S.mode === 'daily', first = !S.recorded, was = daily ? P.daily[S.seed] || 0 : P.top.money, record = S.money > was; hush(); screen = finish;
    if (first) {
      S.recorded = true; S.earned = record ? 1 : 0; save(); if (daily) { P.daily[S.seed] = Math.max(was, S.money); keep(); award('daily'); if (Object.keys(P.daily).length >= 3) award('week'); } else { P.top = { money: Math.max(was, S.money), days: Math.max(P.top.days, S.day) }; keep(); } emit('result', { mode: S.mode, money: S.money, days: S.day });
    }
    show('<div class="pic"><div class="p">' + personHtml(daily ? 'mayor' : 'goat_sly', 'breathe') + '</div><div class="p fl">' + grandpaHtml(S.ups, S.earned ? 'bounce' : 'sway') + '</div><div class="stamp">' + (S.earned ? L('Рекорд!', 'Record!') : daily ? L('Готово!', 'Done!') : L('Зачинено', 'Closed')) + '</div><div id="efx"></div></div><div class="box"><h2>' + money(S.money) + '</h2><p>' + (daily ? L('Виклик дня, ', 'Daily challenge, ') + niceDate(S.seed) + '. ' : L('Базар простояв ', 'The market lasted ') + days(S.day) + '. ') + L('Продажів: ', 'Sales: ') + S.run.deals + '. ' + L('Найдорожче: ', 'Best: ') + money(S.run.best) + '</p><p>' + L('Твій рекорд: ', 'Your best: ') + money(daily ? P.daily[S.seed] || S.money : P.top.money) + '</p>' + unsavedNote() + (prizes().length ? '<div class="recap"><h3>' + L('Отримано в цій грі', 'Earned in this game') + '</h3><ul>' + prizeList() + '</ul></div>' : '') + '<button class="go" id="share">' + line('share') + L('Похвалитися', 'Show off') + '</button><div class="duo"><button class="alt" id="again">' + L('Ще раз', 'Try again') + '</button><button class="alt" id="menu">' + L('Меню', 'Menu') + '</button></div></div>', 'dusk');
    if (first) { guard(); record ? A.fanfare() : A.back(); if (record) burst($('efx'), 50, false); }
    on('share', () => { A.tap(); shareResult(); }); on('menu', () => { A.tap(); title(); }); on('again', () => start(daily ? M.newState('daily', { seed: S.seed === today() ? S.seed : today() }) : M.newState('endless', { guests: guestsNow() })));
  }

  /* ---------- showing off ---------- */
  function figureOf(wear, level) { const o = O.OUTFITS[wear], pics = o ? (o.pics || []) : level.includes('accordion') ? [['item_accordion', 118, 500, 290, 250]] : []; return { img: pic('grandpa'), flip: true, svg: o ? o.svg : WEAR_ORDER.filter(id => id !== 'accordion' && level.includes(id)).map(id => WEAR[id]).join(''), pics: pics.map(q => [pic(q[0])].concat(q.slice(1))) }; }
  function resultWords() {
    const main = S.mode === 'main', d = days(S.day), R = S.run, sum = money(S.money);
    const head = main ? L('Мільйон за ' + d + '!', 'A million in ' + d + '!') : sum, badge = main ? '' : S.mode === 'daily' ? niceDate(S.seed) : d;
    const lines = [main ? L('З однієї гривні до мільйона', 'From one hryvnia to a million') : S.mode === 'daily' ? L('Виклик дня: 5 днів, однакові люди', 'Daily challenge: 5 days, same buyers') : L('Базар без кінця', 'Endless market'), L('Діда повернули: ', 'Grandpa returned: ') + times(R.back), L('Продажів: ', 'Sales: ') + R.deals, R.best ? L('Найдорожчий продаж: ', 'Best sale: ') + money(R.best) : ''].filter(Boolean);
    return { head, badge, lines, text: L('Продай діда: ', 'Sell Grandpa: ') + head + ' ' + lines.slice(1).join('. ') + '. Babai Games' };
  }
  const times = n => (lang ? n + (n === 1 ? ' time' : ' times') : n + ' ' + (n % 10 > 1 && n % 10 < 5 && (n % 100 < 12 || n % 100 > 14) ? 'рази' : 'раз' + (n % 10 === 1 && n % 100 !== 11 ? '' : 'ів')));
  let cardUrl = null;
  function shareResult(statusText) {
    const from = screen, w = resultWords(), name = 'sell-grandpa-' + (S.mode === 'daily' ? S.seed : S.mode === 'endless' ? 'endless' : S.day + '-days') + '.png'; let blob = null; screen = () => { from(); shareResult(); };
    show('<div class="box all card"><div class="shot"><span>' + L('Малюю картку...', 'Drawing the card...') + '</span></div><p id="note" role="status">' + (statusText || '') + '</p><button class="go" id="send" hidden>' + line('share') + L('Поділитися', 'Share') + '</button><button class="alt" id="load" disabled>' + L('Зберегти картинку', 'Save the picture') + '</button><button class="alt" id="copy">' + L('Скопіювати текст', 'Copy the text') + '</button><button class="alt" id="back">' + L('Назад', 'Back') + '</button></div>', '', true);
    const note = t => { const n = $('note'); if (n) n.textContent = t; }, stage = $('over').querySelector('.shot');
    SG.card.draw({ background: pic('market'), font: 'Dela', serif: 'Oran', plain: 'Rub', paper: T(PAPER), issue: S.mode === 'main' ? L('Спецвипуск', 'Special edition') : S.mode === 'daily' ? L('Виклик дня', 'Daily challenge') : L('Базар без кінця', 'Endless market'), cost: T(COST[S.day % COST.length]), stamp: S.mode === 'main' ? L('Мільйон!', 'A million!') : L('Рахунок', 'Score'), title: L('Продай діда', 'Sell Grandpa'), studio: 'BABAI GAMES', headline: w.head, badge: w.badge, lines: w.lines, hero: figureOf(P.wear, S.ups), friend: { img: pic('goat_happy') } }).then(b => {
      if (!stage.isConnected) return; blob = b; if (cardUrl) URL.revokeObjectURL(cardUrl); cardUrl = URL.createObjectURL(b); const i = new Image(); i.className = 'result'; i.alt = w.text; i.src = cardUrl; stage.innerHTML = ''; stage.appendChild(i); $('load').disabled = false;
      if (SG.card.canShare(b, name)) $('send').hidden = false; else note(L('Збережи картинку або затисни її пальцем.', 'Save the picture, or press and hold it.'));
    }, () => { stage.innerHTML = '<span>' + L('Тут браузер не дає намалювати картинку. Скопіюй текст.', 'This browser cannot draw the picture here. Copy the text instead.') + '</span>'; });
    on('send', () => { note(''); SG.card.share(blob, name, w.text).then(x => note(x === 'shared' ? L('Надіслано!', 'Shared!') : ''), () => note(L('Не вдалося. Збережи картинку й надішли сам.', 'That did not work. Save the picture and send it yourself.'))); });
    on('load', () => { SG.card.download(cardUrl, name); note(L('Картинка мала з’явитися в завантаженнях. Якщо ні, затисни її пальцем.', 'Look for the picture in your downloads. If it is not there, press and hold it.')); });
    on('copy', () => SG.card.copy(w.text).then(() => note(L('Текст скопійовано.', 'Text copied.')), () => note(w.text))); on('back', () => { A.tap(); from(); });
  }
  /* ---------- input: pull and let go, then one tap sells ---------- */
  const stage = $('stage'), near = (x, y) => { const q = X.world(x, y); return q[0] < 105 && q[1] > 545 && q[1] < 655; }, spot = e => { const r = stage.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  stage.addEventListener('pointerdown', e => {
    if (!e.isPrimary || (e.pointerType === 'mouse' && e.button !== 0) || screen || !w || busy) return; e.preventDefault(); A.unlock(); padAim = null; const p = spot(e); moved = 0; if (demo) { stopDemo(); return; }
    if (mode === 'fly') { if (tapSell()) return; steer = { id: e.pointerId, x: p[0], y: p[1] }; } else if (canAim()) { hideCard(); drag = { id: e.pointerId, x0: p[0], y0: p[1], x: 0, y: 0, power: 0 }; } else return; $('logo').className = '';
    try { stage.setPointerCapture(e.pointerId); } catch (x) { /* synthetic events */ }
  });
  stage.addEventListener('pointermove', e => {
    const p = spot(e); if (drag && drag.id === e.pointerId) { moved = Math.max(moved, Math.hypot(p[0] - drag.x0, p[1] - drag.y0)); pullBy(p[0] - drag.x0, p[1] - drag.y0); }
    else if (steer && steer.id === e.pointerId && mode === 'fly') { const dx = p[0] - steer.x, b = w.balls[0]; if (b.kind === 'gp') w.steer = Math.abs(dx) > 12 ? M.clamp(dx / 45, -1, 1) : 0; else if (Math.abs(dx) > 28 && M.swipe(w, dx > 0 ? 1 : -1)) { drain(); steer.x = p[0]; } }
  });
  const letGo = () => { steer = null; if (w) { w.hold = false; w.steer = 0; } };
  addEventListener('pointerup', e => {
    if (steer && steer.id === e.pointerId) letGo(); if (!drag || drag.id !== e.pointerId) return; const d = drag; drag = null; if (d.v && mode === 'idle') { const v = d.v; if (performance.now() >= readyAt) fire(v); else setTimeout(() => { if (canAim() && !drag) fire(v); }, readyAt - performance.now() + 5); }
    else if (moved < 10 && near(d.x0, d.y0) && M.current(S) && M.current(S).kind !== 'gp') { pokes++; jump = 0.4; grandpaSays(pick(pokes % 10 ? D.GRANDPA.advice : D.GRANDPA.poked)); if (pokes === 10) award('doorbell'); } else if (moved < 10) tell(L('Тягни від рогатки й відпусти', 'Pull back and let go'), L('Можна з будь-якого місця', 'Start anywhere on the screen'), 'aim', 1500);
  });
  const abort = () => { drag = padAim = null; letGo(); }; // a call or a lost focus never throws anything
  addEventListener('pointercancel', e => { if (drag && drag.id === e.pointerId) drag = null; if (steer && steer.id === e.pointerId) letGo(); });
  addEventListener('blur', abort); document.addEventListener('visibilitychange', () => { if (document.hidden) { abort(); A.pause(); } else A.resume(); }); addEventListener('pagehide', () => { abort(); });
  addEventListener('keydown', e => {
    if (busy) return; const key = e.code, arrow = /^Arrow/.test(key);
    if (screen && (key === 'Space' || key === 'Enter') && !e.repeat && (document.activeElement === document.body || !$('over').contains(document.activeElement))) { const g = $('over').querySelector('.go'); if ($('a')) { e.preventDefault(); return; } if (g) { e.preventDefault(); g.click(); } return; }
    if (screen || !w || demo || (!arrow && key !== 'Space') || (document.activeElement && document.activeElement.tagName === 'BUTTON' && !arrow)) return; e.preventDefault(); A.unlock();
    if (mode === 'fly') { const b = w.balls[0], dir = key === 'ArrowLeft' ? -1 : key === 'ArrowRight' ? 1 : 0; if (key === 'Space') { if (e.repeat) return; if (!tapSell()) steer = { id: 'key' }; } else if (dir) { if (b.kind === 'gp') { steer = { id: 'key' }; w.steer = dir; } else if (M.swipe(w, dir)) drain(); } return; }
    if (!canAim()) return; if (!padAim) padAim = { a: 0, p: 0.86 }; if (key === 'ArrowLeft') padAim.a = Math.max(-1, padAim.a - 0.03); if (key === 'ArrowRight') padAim.a = Math.min(1, padAim.a + 0.03); if (key === 'ArrowUp') padAim.p = Math.min(1, padAim.p + 0.02); if (key === 'ArrowDown') padAim.p = Math.max(0.3, padAim.p - 0.02);
    if (key === 'Space' && !e.repeat && performance.now() >= readyAt) fire(polar(padAim.a, padAim.p));
  });
  addEventListener('keyup', e => { if (steer && steer.id === 'key') letGo(); if (e.code === 'Space' && !screen && !(document.activeElement && document.activeElement.tagName === 'BUTTON')) e.preventDefault(); });
  ['contextmenu', 'selectstart', 'dragstart', 'gesturestart'].forEach(n => document.addEventListener(n, e => { if (!(e.target.classList && e.target.classList.contains('result'))) e.preventDefault(); })); // the finished card may be pressed and saved
  stage.addEventListener('touchstart', e => e.preventDefault(), { passive: false });
  $('home').addEventListener('click', () => { if (dayDone) return; A.unlock(); $('home').blur(); if (demo) return stopDemo(); title(); });
  $('sound').addEventListener('click', () => { A.set(!A.on); ST.set('sound', A.on ? 1 : 0); A.unlock(); renderTop(); $('sound').blur(); });
  $('lang').addEventListener('click', () => { abort(); lang = 1 - lang; ST.set('lang', lang); renderTop(); if (gsayText) $('gsay').textContent = T(gsayText); if (screen) screen(); });

  const savedVolume = ST.get('volume', null); if (savedVolume && typeof savedVolume === 'object') ['music', 'fx', 'voice'].forEach(k => A.setVolume(k, savedVolume[k]));
  // awards earned in earlier versions bring their new presents quietly
  Object.keys(REWARD).forEach(k => { if (ach[k]) P.outfits[REWARD[k]] = 1; }); Object.keys(INVITE).forEach(k => { if (ach[k] && !P.guests[INVITE[k]]) P.guests[INVITE[k]] = 1; }); keep();
  X.init($('sky'), $('field'), { wear: wearNow, calm: calm.matches, dusk: $('dusk') }); if (calm.addEventListener) calm.addEventListener('change', () => X.calm(calm.matches));
  let sizeKey = ''; const fit = () => { const r = stage.getBoundingClientRect(), key = r.width + 'x' + r.height + '@' + devicePixelRatio; if (!r.width || !r.height || key === sizeKey) return; sizeKey = key; X.resize(r.width, r.height); const b = X.box, s = $('app').style; s.setProperty('--k', b.k.toFixed(3)); s.setProperty('--sky', (b.oy + 252 * b.k).toFixed(1) + 'px'); s.setProperty('--left', b.ox.toFixed(1) + 'px'); s.setProperty('--say', (b.H - b.oy - 530 * b.k).toFixed(1) + 'px'); };
  addEventListener('resize', fit); addEventListener('orientationchange', fit); if (window.ResizeObserver) new ResizeObserver(fit).observe(stage); fit();
  X.load('market').then(() => X.still()); X.warm(['item_coin', 'grandpa', 'farmer', 's31', 'khrystia', 's24', 'item_cabbage', 'item_broom', 'item_cucumbers']).then(() => X.warm(Object.keys(X.HEAD).concat(['goat_wow', 'goat_sly', 'goat_love', 'goat_angry']))).then(() => X.warm(Object.keys(D.GOODS).map(k => 'item_' + k)));
  // a save of version 4 was a game with other rules: records, outfits and awards stay, the run starts anew
  const old = ST.get('state', null), veteran = old && typeof old === 'object' && old.v !== M.VERSION; S = open('main') || M.newState();
  SG.game = { get state() { return S; }, get world() { return w; }, get mode() { return mode; }, get screen() { return !!screen; }, get album() { return P; }, get frames() { return FRAMES; }, get ready() { return canAim() && performance.now() >= readyAt; }, get waitTap() { return waitTap; }, get lesson() { return lesson; }, get busy() { return busy; }, current: () => M.current(S), pause() { abort(); A.pause(); }, resume() { A.resume(); } };
  SG.demo = startDemo;
  renderTop(); const fresh = !old && !ST.get('taught5', 0) && !bestDays() && ST.persistent; fresh ? next() : title();
  if (veteran) { save(); toast(['Версія 5.0: нова гра з рогаткою. Рекорди, костюми й нагороди на місці, партія починається з 1 ₴', 'Version 5.0: a new slingshot game. Records, outfits and awards are safe, the run starts from 1 ₴'], false, 6000); }
  requestAnimationFrame(t => { last = t; frame(t); });
})();
