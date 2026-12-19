// BaliLocal: menu, sticky header state, reveal on scroll. No dependencies.
(() => {
  const d = document, root = d.documentElement;
  root.classList.add('js');
  const hdr = d.querySelector('.hdr'), btn = d.querySelector('.menu-btn');
  if (btn) btn.addEventListener('click', () => {
    const open = btn.getAttribute('aria-expanded') !== 'true';
    btn.setAttribute('aria-expanded', String(open));
    hdr.classList.toggle('open', open);
    d.body.style.overflow = open ? 'hidden' : '';
  });
  d.addEventListener('keydown', e => { if (e.key === 'Escape' && hdr.classList.contains('open')) btn.click() });
  const onScroll = () => hdr.classList.toggle('scrolled', scrollY > 8);
  addEventListener('scroll', onScroll, { passive: true }); onScroll();

  const els = d.querySelectorAll('[data-reveal]');
  if (!('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) { els.forEach(el => el.classList.add('in')); return }
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target) } }), { rootMargin: '0px 0px -8% 0px', threshold: .08 });
  els.forEach(el => io.observe(el));
})();
