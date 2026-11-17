// Header enhancements (05-spec §2.0). Progressive: the header works without this file.
// 1. Close the popover menu when one of its links is followed.
// 2. Mark the section in view with aria-current="true" on its nav links.

const menu = document.getElementById('site-menu');

if (menu && 'hidePopover' in menu) {
  menu.addEventListener('click', (event) => {
    const link = (event.target as Element).closest('[data-menu-link]');
    if (link && menu.matches(':popover-open')) menu.hidePopover();
  });
}

const links = Array.from(document.querySelectorAll<HTMLAnchorElement>('a[data-nav-link]'));
const ids = [...new Set(links.map((a) => a.hash.slice(1)))];
const sections = ids
  .map((id) => document.getElementById(id))
  .filter((el): el is HTMLElement => el !== null);

if ('IntersectionObserver' in window && sections.length > 0) {
  const setCurrent = (id: string | null) => {
    for (const a of links) {
      if (a.hash === `#${id}`) a.setAttribute('aria-current', 'true');
      else a.removeAttribute('aria-current');
    }
  };

  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) setCurrent(entry.target.id);
      }
    },
    { rootMargin: '-40% 0px -55% 0px' },
  );

  sections.forEach((s) => observer.observe(s));
}
