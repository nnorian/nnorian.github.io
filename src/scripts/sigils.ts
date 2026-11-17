// Enhancement E1 (DV-52): each section crest draws itself once, the first time it scrolls into
// view. Only crests still below the fold are touched; everything else stays drawn. Nothing runs
// under prefers-reduced-motion or the footer toggle, and without JS every crest is drawn.

const root = document.documentElement;
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const crests = [...document.querySelectorAll<SVGElement>('.section-crest')];

if (!reduced && root.dataset.motion !== 'off' && 'IntersectionObserver' in window) {
  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        delete (e.target as SVGElement).dataset.draw;
        io.unobserve(e.target);
      }
    },
    { rootMargin: '0px 0px -15% 0px' },
  );

  for (const el of crests) {
    if (el.getBoundingClientRect().top < window.innerHeight) continue;
    el.dataset.draw = 'pending';
    io.observe(el);
  }
}

export {};
