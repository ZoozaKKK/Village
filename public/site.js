// Menu on phones, the monster's eyes, the letter form. No data leaves the page: the letter opens in the visitor's own mail app.
{
  const burger = document.getElementById('burger'), nav = document.querySelector('nav');
  burger.addEventListener('click', () => { const open = nav.classList.toggle('open'); burger.setAttribute('aria-expanded', open); });
  nav.addEventListener('click', () => { nav.classList.remove('open'); burger.setAttribute('aria-expanded', false); });
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  addEventListener('pointermove', e => {
    if (calm.matches) return;
    document.querySelectorAll('.monster .pupil').forEach(p => {
      const b = p.parentNode.getBoundingClientRect(); if (!b.width) return;
      const x = e.clientX - b.left - b.width / 2, y = e.clientY - b.top - b.height / 2, d = Math.hypot(x, y) || 1, k = Math.min(12, d / 14);
      p.setAttribute('transform', 'translate(' + (x / d * k).toFixed(1) + ' ' + (y / d * k).toFixed(1) + ')');
    });
  }, { passive: true });
  document.querySelectorAll('.filter button').forEach(b => b.addEventListener('click', () => {
    document.querySelectorAll('.filter button').forEach(x => x.setAttribute('aria-pressed', x === b));
    document.querySelectorAll('.game').forEach(g => { g.hidden = !!b.dataset.show && g.dataset.kind !== b.dataset.show; });
  }));
  const form = document.getElementById('letter'), MAIL = 'babaigamessupport@gmail.com';
  if (form) {
    const say = t => { document.getElementById('say').textContent = t; };
    form.addEventListener('submit', e => {
      e.preventDefault(); const v = id => document.getElementById(id).value.trim();
      const body = v('msg') + '\n\n' + v('name') + (v('mail') ? '\n' + v('mail') : '');
      location.href = 'mailto:' + MAIL + '?subject=' + encodeURIComponent('Лист із сайту Babai Games') + '&body=' + encodeURIComponent(body);
      say('Лист має відкритися у твоїй пошті, там натисни «Надіслати». Не відкрився? Скопіюй адресу нижче.');
    });
    document.getElementById('copy').addEventListener('click', () => (navigator.clipboard ? navigator.clipboard.writeText(MAIL) : Promise.reject()).then(() => say('Адресу скопійовано.'), () => say('Скопіюй адресу вручну: ' + MAIL)));
  }
}
