/* Banner for the studio pages and the games. BabaiAds.slot(en) returns an element to put on the page.
   1. EU/EEA, UK, Switzerland: the network is contacted only after a yes, as the law there asks. Elsewhere the banner simply shows.
   2. No answer, a "no", or nothing to show: the studio's own banner stands there instead, so the place is never empty or white.
   3. The ad script runs in a frame from another address of the studio, away from accounts and saves.
   4. Nothing is tied to a reward: Adsterra forbids that. */
'use strict';
window.BabaiAds = (() => {
  const KEY = 'babai_ads', base = document.currentScript.src.replace(/ads\.js.*$/, ''), MAIN = 'selo1gryvnia.com', SECOND = 'selo.mr-ivan3356.workers.dev';
  const host = location.hostname, frameBase = window.BABAI_AD_BASE || (host === MAIN ? 'https://' + SECOND + '/' : host === SECOND ? 'https://' + MAIN + '/' : '');
  const ASK = 'AT BE BG HR CY CZ DK EE FI FR DE GR HU IE IT LV LT LU MT NL PL PT RO SK SI ES SE IS LI NO GB CH'.split(' ');
  const css = document.createElement('style');
  css.textContent = '.bads{box-sizing:border-box;width:100%;max-width:500px;margin:36px auto 0;padding:14px 14px 12px;border-radius:18px;background:#1a1030e6;color:#f4eaff;font:500 15px/1.45 system-ui,sans-serif;text-align:center;flex:none;position:relative;z-index:1}.bads p{margin:0 0 10px}.bads small{display:block;font-size:14px;opacity:.8;margin-top:6px}.bads a{color:#d9b8ff}.bads button{appearance:none;font:600 15px/1.2 system-ui,sans-serif;color:#f4eaff;background:none;border:2px solid #a25bff;border-radius:22px;min-height:44px;padding:0 18px;margin:0 4px;cursor:pointer;box-shadow:none;text-shadow:none;width:auto;display:inline-block}.bads .off{border:0;text-decoration:underline;font-weight:500;font-size:14px;opacity:.85}.bads iframe{display:block;border:0;margin:0 auto;max-width:100%;background:none}.bads .own{display:flex;align-items:center;gap:14px;text-align:left;text-decoration:none;color:#fff;min-height:60px}.bads .own img{width:104px;height:66px;object-fit:cover;border-radius:12px;flex:none}.bads .own b{display:block;font-size:18px;line-height:1.2}.bads .own span{font-size:15px;opacity:.85}.bads button:focus-visible,.bads a:focus-visible{outline:3px solid #ffd23f;outline-offset:2px}';
  document.head.appendChild(css);
  const get = () => { try { return localStorage.getItem(KEY); } catch (e) { return null; } };
  const set = v => { try { v === null ? localStorage.removeItem(KEY) : localStorage.setItem(KEY, v); } catch (e) {} said = v; };
  let said = null; const answer = () => get() || said;
  // true: this visitor must be asked first. Unknown country counts as "ask".
  let need = null; const country = () => need || (need = fetch('/cdn-cgi/trace').then(r => r.ok ? r.text() : '').then(t => { const m = /^loc=([A-Z]{2})$/m.exec(t); return !m || ASK.includes(m[1]); }).catch(() => true));
  const GAMES = [
    { id: 'koza', live: false, pic: 'pic/koza-cover.webp', ua: ['Коза тікає', 'Дід женеться, капуста чекає'], en: ['Goat on the Run', 'Grandpa is chasing, cabbage is waiting'] },
    { id: 'dida', live: true, pic: 'pic/dida-cover.webp', ua: ['Продай діда', 'Від однієї гривні до мільйона'], en: ['Sell Grandpa', 'From one hryvnia to a million'] },
    { id: 'selo', live: true, pic: 'pic/selo-cover.webp', ua: ['Село за 1 гривню', 'Кожен вибір має ціну'], en: ['Village for 1 Hryvnia', 'Every choice has a price'] }];
  let turn = Math.floor(Math.random() * 3);
  const live = new Set();
  addEventListener('message', e => { live.forEach(s => { if (!s.el.isConnected) live.delete(s); else if (s.frame && e.source === s.frame.contentWindow && e.data && e.data.ad === 0) s.own(); }); });
  function slot(en) {
    const el = document.createElement('aside'), s = { el, frame: null }; el.className = 'bads'; el.setAttribute('aria-label', en ? 'Advertising' : 'Реклама'); live.add(s);
    const again = ' <button type="button" class="off" data-a="">' + (en ? 'Ad choice' : 'Вибір щодо реклами') + '</button>';
    s.own = () => { // the studio's own banner
      s.frame = null; const here = location.pathname, l = GAMES.filter(g => g.live && !here.includes('/' + g.id + '/')), g = l[turn++ % l.length], t = en ? g.en : g.ua;
      el.innerHTML = '<a class="own" href="' + base + g.id + '/"><img alt="" width="104" height="66" src="' + base + g.pic + '"><div><b>' + t[0] + '</b><span>' + t[1] + '</span></div></a>' + (answer() === '0' ? again : '');
    };
    const net = asked => {
      const small = (el.clientWidth || innerWidth) < 500, f = s.frame = document.createElement('iframe'), w = small ? 160 : 468, h = small ? 300 : 60;
      el.innerHTML = '<small>' + (en ? 'Advertisement' : 'Реклама') + '</small>' + (asked ? again : '');
      f.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox allow-forms'); f.referrerPolicy = 'unsafe-url'; f.title = en ? 'Advertisement' : 'Реклама'; f.width = w; f.height = h; f.style.height = h + 'px';
      const go = () => { if (el.isConnected && s.frame === f && !f.src) { f.src = frameBase + 'ad.html#' + (small ? 's' : 'b'); setTimeout(() => { if (s.frame === f && !f.heard) s.own(); }, 14000); } };
      addEventListener('message', e => { if (e.source === f.contentWindow && e.data && 'ad' in e.data) f.heard = true; });
      el.prepend(f); if ('IntersectionObserver' in window) { const o = new IntersectionObserver(l => { if (l.some(x => x.isIntersecting)) { o.disconnect(); go(); } }); o.observe(f); } else go();
    };
    const ask = () => { s.frame = null; el.innerHTML = '<p><b>' + (en ? 'May we show an ad here?' : 'Показати тут рекламу?') + '</b> ' + (en ? 'It helps us make games. The Adsterra ad network may use cookies and your IP address.' : 'Вона допомагає робити ігри. Рекламна мережа Adsterra може використати cookie та твою IP-адресу.') + ' <a href="' + base + 'privacy.html" target="_blank" rel="noopener">' + (en ? 'More' : 'Докладніше') + '</a></p><button type="button" data-a="1">' + (en ? 'Show it' : 'Показати') + '</button><button type="button" data-a="0">' + (en ? 'No, thanks' : 'Ні, дякую') + '</button>'; };
    const paint = () => { if (!frameBase || navigator.onLine === false) { s.own(); return; } country().then(must => { if (!el.isConnected) return; const a = answer(); if (!must) net(false); else if (a === '1') net(true); else if (a === '0') s.own(); else ask(); }); };
    el.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (!b) return; e.stopPropagation(); set(b.dataset.a || null); paint(); });
    requestAnimationFrame(paint); return el; // it has a width only once it is on the page
  }
  return { slot };
})();
