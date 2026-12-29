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
  const box = $('acc');
  if (box) {
    const L = (u, e) => (en ? e : u), snap = () => { const k = {}; KEYS.forEach(x => { const v = get(x); if (v !== null) k[x] = v; }); return { k, t: Date.now() }; };
    const apply = sv => { KEYS.forEach(x => localStorage.removeItem(x)); for (const x in sv.k) if (KEYS.includes(x)) localStorage.setItem(x, String(sv.k[x])); };
    const played = () => { const k = snap().k; if (+k.selo_xp > 0) return true; try { return !!(JSON.parse(k.selo1 || '{}').st); } catch (e) { return false; } };
    const ERR = { nick: L('Нік: від 3 до 20 букв, цифр або _', 'Nickname: 3 to 20 letters, digits or _'), pass: L('Пароль: від 6 символів', 'Password: at least 6 characters'), taken: L('Такий нік уже зайнятий', 'This nickname is taken'), badnick: L('Такий нік не підійде, обери інший', 'This nickname is not allowed, pick another one'), wrong: L('Невірний нік або пароль', 'Wrong nickname or password'), rate: L('Забагато спроб. Спробуй через 15 хвилин', 'Too many attempts. Try again in 15 minutes'), auth: L('Вхід застарів, увійди знову', 'The session expired, sign in again'), store: L('Браузер не дає зберегти вхід. Вийди з приватного вікна або дозволь cookie.', 'The browser does not let the site keep you signed in. Leave the private window or allow cookies.') };
    const NET = L('Немає зв’язку із сервером. Перевір інтернет', 'Cannot reach the server. Check your connection');
    const ask = async (op, b, token) => { const r = await fetch(API + op, { method: 'POST', headers: Object.assign({ 'content-type': 'application/json' }, token ? { authorization: 'Bearer ' + token } : {}), body: JSON.stringify(b || {}) }); let j = {}; try { j = await r.json(); } catch (e) {} if (!j.ok) throw Object.assign(new Error('api'), { why: ERR[j.e] || (r.status === 401 ? ERR.auth : NET), code: j.e }); return j; };
    let view = '', pending = null, fresh = false;
    const fail = t => box.querySelectorAll('.err').forEach(p => { p.textContent = t; });
    const show = v => {
      view = v; fail(''); box.querySelectorAll('[data-v]').forEach(x => { x.hidden = !x.dataset.v.split(' ').includes(v); });
      box.querySelectorAll('.filter button').forEach(b => b.setAttribute('aria-pressed', b.dataset.go === v));
      $('ago').textContent = v === 'reg' ? L('Створити акаунт', 'Create an account') : L('Увійти', 'Sign in'); $('ap').autocomplete = v === 'reg' ? 'new-password' : 'current-password';
      if (v === 'me') { const a = me(); $('hi').textContent = (fresh ? L('Акаунт створено, ', 'Account created, ') : L('Привіт, ', 'Hello, ')) + a.nick + '!'; $('ast').textContent = a.st ? L('Останнє збереження: ', 'Last saved: ') + new Date(a.st).toLocaleString(en ? 'en-GB' : 'uk-UA', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }) + '.' : L('Прогрес збережеться, щойно почнеш грати.', 'Progress is saved as soon as you start playing.'); }
    };
    const busy = async (btn, fn) => { btn.disabled = true; fail(''); try { await fn(); } catch (e) { fail(e.why || NET); if (e.why === ERR.auth) { keep(null); show('log'); fail(ERR.auth); } } finally { btn.disabled = false; } };
    box.addEventListener('click', e => { const b = e.target.closest('[data-go]'); if (b) show(b.dataset.go); });
    $('as').addEventListener('change', () => { $('ap').type = $('as').checked ? 'text' : 'password'; });
    const signed = j => { if (!keep({ nick: j.nick, token: j.token, v: j.v, st: j.v ? j.st : 0 })) throw Object.assign(new Error('store'), { why: ERR.store }); $('ap').value = ''; };
    $('af').noValidate = true;
    $('af').addEventListener('submit', e => {
      e.preventDefault(); const nick = $('an').value.trim(), pass = $('ap').value, reg = view === 'reg';
      if (!/^[\p{L}\p{N}_.-]{3,20}$/u.test(nick)) return fail(ERR.nick); if (pass.length < 6) return fail(reg ? ERR.pass : ERR.wrong);
      busy($('ago'), async () => {
        if (reg) { const j = await ask('register', { nick, pass, save: snap() }); fresh = true; signed(j); try { sessionStorage.setItem('selo_new', '1'); } catch (e) {} fetch(API + 'ev', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{"e":"reg","s":"site"}' }).catch(() => {}); show('me'); return; }
        const j = await ask('login', { nick, pass }); fresh = false; const cloud = j.save && j.save.k && Object.keys(j.save.k).length ? j.save : null;
        if (cloud && played() && JSON.stringify(cloud.k) !== JSON.stringify(snap().k)) { pending = j; show('pick'); return; } // nothing is written until the choice is made: leaving now changes neither save
        signed(j);
        if (cloud) apply(cloud); show('me');
      });
    });
    $('pa').addEventListener('click', () => busy($('pa'), async () => { signed(pending); apply(pending.save); pending = null; show('me'); }));
    $('pd').addEventListener('click', () => busy($('pd'), async () => { const j = await ask('save', { save: snap(), force: 1 }, pending.token); signed(Object.assign({}, pending, { v: j.v, st: j.st })); pending = null; show('me'); }));
    $('aout').addEventListener('click', () => busy($('aout'), async () => { const a = me(); keep(null); show('log'); await ask('logout', {}, a.token).catch(() => {}); }));
    $('df').addEventListener('submit', e => { e.preventDefault(); busy(e.submitter || $('df').querySelector('.btn'), async () => { const p = $('dp').value; $('dp').value = ''; await ask('delete', { pass: p }, me().token).catch(x => { throw x.code === 'wrong' ? Object.assign(x, { why: L('Невірний пароль', 'Wrong password') }) : x; }); keep(null); show('reg'); }); });
    if (new URLSearchParams(location.search).has('m')) $('back').hidden = false;
    show(me() ? 'me' : new URLSearchParams(location.search).get('m') === 'log' ? 'log' : 'reg');
  }

  /* ---------- advertising: nothing is requested from the ad network before a yes; the script lives in a sandboxed frame ---------- */
  const ads = $('ads');
  if (ads) {
    const ask = ads.querySelector('.ask'), slot = ads.querySelector('.slot'), choice = () => get('babai_ads'); let frame = null, seen = null;
    const load = () => {
      if (frame) return; const small = ads.clientWidth < 510; frame = document.createElement('iframe');
      frame.setAttribute('sandbox', 'allow-scripts allow-popups allow-popups-to-escape-sandbox'); frame.title = en ? 'Advertisement' : 'Реклама';
      frame.width = small ? 160 : 468; frame.height = small ? 300 : 60; frame.src = ads.dataset.src + (small ? '#s' : ''); slot.appendChild(frame);
    };
    const paint = () => {
      const c = choice(); ask.hidden = c !== null; slot.hidden = c !== '1'; ads.hidden = c === '0'; if (seen) { seen.disconnect(); seen = null; }
      if (c !== '1') { if (frame) { frame.remove(); frame = null; } return; }
      if (!('IntersectionObserver' in window)) return load();
      seen = new IntersectionObserver(l => { if (l.some(x => x.isIntersecting)) { seen.disconnect(); load(); } }, { rootMargin: '200px' }); seen.observe(ads);
    };
    ads.addEventListener('click', e => { const b = e.target.closest('[data-ads]'); if (b) { try { localStorage.setItem('babai_ads', b.dataset.ads); } catch (x) {} if (choice() === null) ads.hidden = true; else paint(); } });
    $('adset').addEventListener('click', () => { try { localStorage.removeItem('babai_ads'); } catch (x) {} paint(); ads.scrollIntoView({ block: 'center' }); });
    addEventListener('message', e => { if (frame && e.source === frame.contentWindow && e.data && e.data.ad === 0) ads.hidden = true; });
    paint();
  }
}
