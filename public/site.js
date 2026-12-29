// Menu, slider, search, windows, the letter form. Nothing leaves the page: a letter opens in the visitor's own mail app.
{
  const $ = id => document.getElementById(id), all = (q, f) => document.querySelectorAll(q).forEach(f), en = document.documentElement.lang === 'en';
  const nav = document.querySelector('nav'), burger = $('burger');
  const menu = open => { nav.classList.toggle('open', open); burger.setAttribute('aria-expanded', nav.classList.contains('open')); };
  burger.addEventListener('click', () => menu()); nav.addEventListener('click', () => menu(false));
  document.addEventListener('click', e => { if (!e.target.closest('.top')) menu(false); all('.lang[open]', d => { if (!d.contains(e.target)) d.open = false; }); });
  all('[data-open]', b => b.addEventListener('click', () => { $(b.dataset.open).showModal(); }));
  all('dialog', d => d.addEventListener('click', e => { if (e.target === d || e.target.closest('.x')) d.close(); }));
  const track = $('track');
  if (track) {
    const n = track.children.length, dots = [...$('dots').children]; let now = 0;
    const go = i => track.scrollTo({ left: ((i + n) % n) * track.clientWidth, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    const mark = () => { now = Math.round(track.scrollLeft / track.clientWidth); dots.forEach((d, i) => { i === now ? d.setAttribute('aria-current', 'true') : d.removeAttribute('aria-current'); }); [...track.children].forEach((s, i) => { s.inert = i !== now; }); };
    $('prev').addEventListener('click', () => go(now - 1)); $('next').addEventListener('click', () => go(now + 1));
    dots.forEach((d, i) => d.addEventListener('click', () => go(i))); track.addEventListener('scroll', mark, { passive: true }); mark();
  }
  all('.filter button', b => b.addEventListener('click', () => {
    all('.filter button', x => x.setAttribute('aria-pressed', x === b));
    all('.game', g => { g.hidden = !!b.dataset.show && g.dataset.kind !== b.dataset.show; });
  }));
  $('q').addEventListener('input', () => { const w = $('q').value.trim().toLowerCase(); let n = 0; all('#found li', li => { li.hidden = !!w && !(li.textContent + li.dataset.k).toLowerCase().includes(w); if (!li.hidden) n++; }); $('none').hidden = n > 0; });
  $('seek').addEventListener('submit', e => { e.preventDefault(); const a = document.querySelector('#found li:not([hidden]) a'); if (a && $('q').value.trim()) location.href = a.href; });
  const form = $('letter'), MAIL = 'babaigamessupport@gmail.com';
  if (form) {
    const say = t => { $('say').textContent = t; }, v = id => $(id).value.trim();
    form.addEventListener('submit', e => {
      e.preventDefault(); const body = v('msg') + '\n\n' + v('name') + (v('mail') ? '\n' + v('mail') : '');
      location.href = 'mailto:' + MAIL + '?subject=' + encodeURIComponent(en ? 'Letter from the Babai Games site' : 'Лист із сайту Babai Games') + '&body=' + encodeURIComponent(body);
      say(en ? 'Your mail app should open now: press Send there. Nothing opened? Copy the address.' : 'Лист має відкритися у твоїй пошті, там натисни «Надіслати». Не відкрився? Скопіюй адресу.');
    });
    $('copy').addEventListener('click', () => (navigator.clipboard ? navigator.clipboard.writeText(MAIL) : Promise.reject()).then(() => say(en ? 'Address copied.' : 'Адресу скопійовано.'), () => say(MAIL)));
  }

  /* ---------- account: the same server and the same keys that «Село» reads, so the game sees the sign-in at once ---------- */
  const API = 'https://selo.mr-ivan3356.workers.dev/api/', KEYS = ['selo1', 'selo_end', 'selo_aend', 'selo_acr', 'selo_xp', 'selo_me', 'selo_streak', 'selo_streak_d', 'selo_bonus', 'selo_dl', 'selo_ds', 'selo_disc', 'selo_pro', 'selo_boss', 'selo_gear', 'selo_hun', 'selo_hads', 'selo_sx'];
  const get = k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, me = () => { try { return JSON.parse(get('selo_acc') || 'null'); } catch (e) { return null; } };
  const keep = a => { try { a ? localStorage.setItem('selo_acc', JSON.stringify(a)) : localStorage.removeItem('selo_acc'); } catch (e) {} badge(); return !a || !!me(); };
  const badge = () => { const a = me(), w = $('who'); if (w) { w.classList.toggle('on', !!a); w.querySelector('span').textContent = a ? a.nick : en ? 'Sign in' : 'Увійти'; w.setAttribute('aria-label', a ? (en ? 'Account: ' : 'Акаунт: ') + a.nick : en ? 'Account' : 'Акаунт'); } };
  badge();
  const L = (u, e) => (en ? e : u);
  const ERR = { nick: L('Нік: від 3 до 20 букв, цифр або _', 'Nickname: 3 to 20 letters, digits or _'), pass: L('Пароль: від 6 символів', 'Password: at least 6 characters'), taken: L('Такий нік уже зайнятий', 'This nickname is taken'), badnick: L('Такий нік не підійде, обери інший', 'This nickname is not allowed, pick another one'), wrong: L('Невірний нік або пароль', 'Wrong nickname or password'), rate: L('Забагато спроб. Спробуй через 15 хвилин', 'Too many attempts. Try again in 15 minutes'), auth: L('Вхід застарів, увійди знову', 'The session expired, sign in again'), email: L('Перевір адресу пошти', 'Check the email address'), code: L('Код не підходить або застарів', 'The code is wrong or has expired'), emtaken: L('Ця пошта вже прив’язана до іншого акаунта', 'This email is already linked to another account'), nomail: L('Лист зараз не надіслати. Спробуй пізніше', 'The letter cannot be sent right now. Try later'), name: L('Назва: від 2 знаків', 'Name: 2 characters or more'), agree: L('Познач, що гра твоя', 'Tick the box that the games are yours'), title: L('Назва гри: від 2 знаків', 'Game title: 2 characters or more'), desc: L('Опис: від 20 знаків', 'Description: 20 characters or more'), url: L('Адреса має починатися з https:// і вести на гру', 'The address must start with https:// and lead to the game'), cover: L('Додай обкладинку: png, jpg або webp', 'Add a cover: png, jpg or webp'), many: L('Можна додати до 10 ігор', 'Up to 10 games'), dev: L('Спершу заповни профіль', 'Fill in the profile first'), store: L('Браузер не дає зберегти вхід. Вийди з приватного вікна або дозволь cookie.', 'The browser does not let the site keep you signed in. Leave the private window or allow cookies.') };
  const NET = L('Немає зв’язку із сервером. Перевір інтернет', 'Cannot reach the server. Check your connection');
  const ask = async (op, b, token) => { const r = await fetch(API + op, { method: 'POST', headers: Object.assign({ 'content-type': 'application/json' }, token ? { authorization: 'Bearer ' + token } : {}), body: JSON.stringify(b || {}) }); let j = {}; try { j = await r.json(); } catch (e) {} if (!j.ok) throw Object.assign(new Error('api'), { why: ERR[j.e] || (r.status === 401 ? ERR.auth : NET), code: j.e }); return j; };
  const box = $('acc');
  if (box) {
    const snap = () => { const k = {}; KEYS.forEach(x => { const v = get(x); if (v !== null) k[x] = v; }); return { k, t: Date.now() }; };
    const apply = sv => { KEYS.forEach(x => localStorage.removeItem(x)); for (const x in sv.k) if (KEYS.includes(x)) localStorage.setItem(x, String(sv.k[x])); };
    const played = () => { const k = snap().k; if (+k.selo_xp > 0) return true; try { return !!(JSON.parse(k.selo1 || '{}').st); } catch (e) { return false; } };
    let view = '', pending = null, fresh = false;
    const fail = t => box.querySelectorAll('.err').forEach(p => { p.textContent = t; });
    const show = v => {
      view = v; fail(''); box.querySelectorAll('[data-v]').forEach(x => { x.hidden = !x.dataset.v.split(' ').includes(v); });
      box.querySelectorAll('.filter button').forEach(b => b.setAttribute('aria-pressed', b.dataset.go === v));
      $('ago').textContent = v === 'reg' ? L('Створити акаунт', 'Create an account') : L('Увійти', 'Sign in'); $('ap').autocomplete = v === 'reg' ? 'new-password' : 'current-password';
      if (v === 'mail') $('me').value = ''; if (v === 'me') { mails(); const a = me(); $('hi').textContent = (fresh ? L('Акаунт створено, ', 'Account created, ') : L('Привіт, ', 'Hello, ')) + a.nick + '!'; $('ast').textContent = a.st ? L('Останнє збереження: ', 'Last saved: ') + new Date(a.st).toLocaleString(en ? 'en-GB' : 'uk-UA', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }) + '.' : L('Прогрес збережеться, щойно почнеш грати.', 'Progress is saved as soon as you start playing.'); }
    };
    let info = null; // what the server knows: linked email, whether letters can be sent
    const mailOn = on => box.querySelectorAll('[data-mail]').forEach(x => { x.hidden = (x.dataset.mail === '1') !== on; });
    ask('catalog').then(j => mailOn(!!j.mail)).catch(() => {});
    const mails = () => { const a = me(); if (!a) return; ask('me', {}, a.token).then(j => { info = j; const on = j.mail || j.em; $('mb').hidden = !on; $('mt').textContent = j.em ? L('Прив’язано: ', 'Linked: ') + j.em : L('Не прив’язано. Якщо забудеш пароль, акаунт не повернути.', 'Not linked. If you forget the password, the account cannot be recovered.'); $('mgo').textContent = j.em ? L('Змінити пошту', 'Change the email') : L('Прив’язати пошту', 'Link an email'); $('mgo').hidden = !j.mail; }).catch(() => {}); };
    const busy = async (btn, fn) => { btn.disabled = true; fail(''); try { await fn(); } catch (e) { fail(e.why || NET); if (e.why === ERR.auth) { keep(null); show('log'); fail(ERR.auth); } } finally { btn.disabled = false; } };
    box.addEventListener('click', e => { const b = e.target.closest('[data-go]'); if (b) show(b.dataset.go); });
    $('as').addEventListener('change', () => { $('ap').type = $('as').checked ? 'text' : 'password'; });
    const signed = j => { if (!keep({ nick: j.nick, token: j.token, v: j.v, st: j.v ? j.st : 0 })) throw Object.assign(new Error('store'), { why: ERR.store }); $('ap').value = ''; setTimeout(() => document.dispatchEvent(new Event('signed')), 0); };
    const enter = j => {
      fresh = false; const cloud = j.save && j.save.k && Object.keys(j.save.k).length ? j.save : null;
      if (cloud && played() && JSON.stringify(cloud.k) !== JSON.stringify(snap().k)) { pending = j; show('pick'); return; } // nothing is written until the choice is made: leaving now changes neither save
      signed(j); if (cloud) apply(cloud); show('me');
    };
    $('af').noValidate = true;
    $('af').addEventListener('submit', e => {
      e.preventDefault(); const nick = $('an').value.trim(), pass = $('ap').value, reg = view === 'reg';
      if (!/^[\p{L}\p{N}_.-]{3,20}$/u.test(nick)) return fail(ERR.nick); if (pass.length < 6) return fail(reg ? ERR.pass : ERR.wrong);
      busy($('ago'), async () => {
        if (reg) { const j = await ask('register', { nick, pass, save: snap() }); fresh = true; signed(j); try { sessionStorage.setItem('selo_new', '1'); } catch (e) {} fetch(API + 'ev', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{"e":"reg","s":"site"}' }).catch(() => {}); show('me'); return; }
        enter(await ask('login', { nick, pass }));
      });
    });
    $('pa').addEventListener('click', () => busy($('pa'), async () => { signed(pending); apply(pending.save); pending = null; show('me'); }));
    $('pd').addEventListener('click', () => busy($('pd'), async () => { const j = await ask('save', { save: snap(), force: 1 }, pending.token); signed(Object.assign({}, pending, { v: j.v, st: j.st })); pending = null; show('me'); }));
    $('aout').addEventListener('click', () => busy($('aout'), async () => { const a = me(); keep(null); show('log'); await ask('logout', {}, a.token).catch(() => {}); }));
    $('df').addEventListener('submit', e => { e.preventDefault(); busy(e.submitter || $('df').querySelector('.btn'), async () => { const p = $('dp').value; $('dp').value = ''; await ask('delete', { pass: p }, me().token).catch(x => { throw x.code === 'wrong' ? Object.assign(x, { why: L('Невірний пароль', 'Wrong password') }) : x; }); keep(null); show('reg'); }); });
    const form = (id, fn) => { $(id).noValidate = true; $(id).addEventListener('submit', e => { e.preventDefault(); busy(e.submitter || $(id).querySelector('.btn'), fn); }); };
    const sent = to => L('Лист із кодом пішов на ', 'A letter with the code went to ') + to + L('. Код діє 15 хвилин. Перевір і папку «Спам».', '. The code is valid for 15 minutes. Check the spam folder too.');
    form('mf', async () => { const m = $('me').value.trim(), p = $('mp').value; await ask('email_set', { email: m, pass: p }, me().token).catch(x => { throw x.code === 'wrong' ? Object.assign(x, { why: L('Невірний пароль', 'Wrong password') }) : x; }); $('mp').value = ''; $('mc').value = ''; $('mw').textContent = sent(m); show('mcode'); });
    form('cf', async () => { await ask('email_ok', { code: $('mc').value }, me().token); show('me'); });
    let lost = '';
    form('ff', async () => { lost = $('fe').value.trim(); await ask('forgot', { email: lost }); $('rc').value = ''; $('rp').value = ''; $('rw').textContent = L('Якщо ця пошта прив’язана до акаунта, лист уже в дорозі. Код діє 15 хвилин, перевір і «Спам».', 'If this email is linked to an account, the letter is on its way. The code is valid for 15 minutes, check spam too.'); show('reset'); });
    form('rf', async () => { if ($('rp').value.length < 6) throw Object.assign(new Error(), { why: ERR.pass }); const j = await ask('reset', { email: lost, code: $('rc').value, pass: $('rp').value }); $('rp').value = ''; enter(j); });
    const to = new URLSearchParams(location.search).get('to'); if (to === 'dev') document.addEventListener('signed', () => { location.href = 'dev.html'; });
    if (new URLSearchParams(location.search).has('m')) $('back').hidden = false;
    show(me() ? 'me' : new URLSearchParams(location.search).get('m') === 'log' ? 'log' : 'reg');
  }

  /* ---------- developers ---------- */
  const API_COVER = API + 'cover?id=';
  const tag = (n, t, c) => { const e = document.createElement(n); if (t) e.textContent = t; if (c) e.className = c; return e; };
  const cat = $('cat');
  if (cat) ask('catalog').then(j => { for (const g of j.rows) { const a = tag('a'), i = tag('img'); a.href = /^https:\/\//.test(g.url) ? g.url : '#'; a.target = '_blank'; a.rel = 'noopener noreferrer nofollow ugc'; i.src = API_COVER + g.id; i.alt = ''; i.loading = 'lazy'; i.width = 640; i.height = 400; a.append(i, tag('h3', g.ti), tag('p', g.de), tag('small', L('Автор: ', 'By ') + g.by)); cat.querySelector('.cat').append(a); } cat.hidden = !j.rows.length; }).catch(() => {});
  const dv = $('dev');
  if (dv) {
    let data = null, edit = null, pic = null;
    const fail = t => dv.querySelectorAll('.err').forEach(p => { p.textContent = t; });
    const show = v => {
      fail(''); if (v === 'prof' && data) { $('pn').value = data.dev ? data.dev.name : ''; $('pb').value = data.dev && data.dev.about || ''; $('pk').checked = !!data.dev; $('pbk').hidden = !data.dev; }
      if (v === 'game') { pic = null; $('gp').hidden = true; $('gc').value = ''; $('gh').textContent = edit ? L('Змінити гру', 'Edit the game') : L('Нова гра', 'A new game'); $('gt').value = edit ? edit.ti : ''; $('gu').value = edit ? edit.url : ''; $('gd').value = edit ? edit.de : ''; $('gg').value = edit ? edit.ge : 'arcade'; }
      if (v === 'list') list(); dv.querySelectorAll('[data-v]').forEach(x => { x.hidden = x.dataset.v !== v; });
    };
    const ST = { new: [L('На перевірці', 'Waiting for review'), ''], ok: [L('У каталозі', 'In the catalogue'), 'ok'], no: [L('Не прийнято', 'Not accepted'), 'no'] };
    const list = () => { edit = null; $('dn').textContent = data.dev.name; $('da').textContent = data.games.length ? L('Твої ігри:', 'Your games:') : L('Ігор ще немає. Додай першу!', 'No games yet. Add the first one!'); const l = $('dl'); l.textContent = '';
      for (const g of data.games) { const a = tag('article'), s = ST[g.st] || ST.new, r = tag('div', '', 'row'), c = tag('button', L('Змінити', 'Edit'), 'link'), d = tag('button', L('Видалити', 'Delete'), 'link'); c.type = d.type = 'button'; c.onclick = () => { edit = g; show('game'); };
        d.onclick = () => { if (!d.dataset.sure) { d.dataset.sure = 1; d.textContent = L('Точно видалити?', 'Really delete?'); return; } busy(d, async () => { await ask('game_del', { id: g.id }, me().token); await load(); }); };
        r.append(c, d); a.append(tag('h3', g.ti), tag('small', s[0] + (g.note ? '. ' + g.note : ''), s[1]), r); l.append(a); } };
    const load = async () => { const a = me(); if (!a) { show('out'); return; } data = await ask('me', {}, a.token); show(data.dev ? 'list' : 'prof'); };
    const busy = async (b, fn) => { b.disabled = true; fail(''); try { await fn(); } catch (e) { if (e.why === ERR.auth) { keep(null); show('out'); } else fail(e.why || NET); } finally { b.disabled = false; } };
    dv.addEventListener('click', e => { const b = e.target.closest('[data-go]'); if (b) { if (b.dataset.go === 'game') edit = null; show(b.dataset.go); } });
    $('pf').noValidate = $('gf').noValidate = true;
    $('pf').addEventListener('submit', e => { e.preventDefault(); busy(e.submitter || $('pf').querySelector('.btn'), async () => { await ask('dev_set', { name: $('pn').value, about: $('pb').value, agree: $('pk').checked }, me().token); await load(); }); });
    // the cover is cut to 640x400 and squeezed here, so a phone photo of ten megabytes becomes a small file and loses its place data
    $('gc').addEventListener('change', async () => {
      pic = null; fail(''); const f = $('gc').files[0]; if (!f) return;
      try { const u = URL.createObjectURL(f), i = new Image(); await new Promise((y, n) => { i.onload = y; i.onerror = n; i.src = u; }); const c = document.createElement('canvas'); c.width = 640; c.height = 400; const k = Math.max(640 / i.naturalWidth, 400 / i.naturalHeight), w = i.naturalWidth * k, h = i.naturalHeight * k; const x = c.getContext('2d'); x.fillStyle = '#1b0d3a'; x.fillRect(0, 0, 640, 400); x.drawImage(i, (640 - w) / 2, (400 - h) / 2, w, h); URL.revokeObjectURL(u);
        for (const z of [.86, .7, .5, .3]) { pic = c.toDataURL('image/jpeg', z); if (pic.length < 150000) break; } $('gp').src = pic; $('gp').hidden = false; } catch (e) { fail(ERR.cover); }
    });
    $('gf').addEventListener('submit', e => { e.preventDefault(); busy($('gs'), async () => { const b = { ti: $('gt').value, url: $('gu').value, de: $('gd').value, ge: $('gg').value }; if (pic) b.cv = pic; else if (!edit) throw Object.assign(new Error(), { why: ERR.cover }); if (edit) b.id = edit.id; await ask(edit ? 'game_edit' : 'game_add', b, me().token); await load(); }); });
    load().catch(e => { if (e.why === ERR.auth) { keep(null); show('out'); } else fail(e.why || NET); });
  }

  /* ---------- advertising: one module for the site and the games ---------- */
  const adp = $('ads');
  if (adp) { const j = document.createElement('script'); j.src = adp.dataset.src; j.onload = () => adp.appendChild(window.BabaiAds.slot(en)); document.head.appendChild(j); }
}
