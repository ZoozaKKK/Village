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
}
