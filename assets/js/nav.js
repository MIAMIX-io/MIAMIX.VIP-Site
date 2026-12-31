document.addEventListener('DOMContentLoaded', () => {
  const btn = document.querySelector('.menu-btn');
  const nav = document.querySelector('.main-nav');
  if (!btn || !nav) return;

  const mobile = matchMedia('(max-width: 900px)');
  const groups = [...nav.querySelectorAll('.has-dropdown')];
  let active = null;
  let hovered = null;

  function show(group) {
    active = group;
    hovered = null;
    groups.forEach(item => {
      const open = item === group;
      item.classList.toggle('open', open);
      item.querySelector('.nav-trigger').setAttribute('aria-expanded', String(open));
      // Also override legacy :focus-within on standalone pages when Escape closes a list.
      item.querySelector('.dropdown').style.display = open ? '' : 'none';
    });
  }

  function setMenu(open) {
    show(null);
    nav.classList.toggle('open', open);
    btn.setAttribute('aria-expanded', String(open));
    btn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    document.body.classList.toggle('menu-open', open);
  }

  btn.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
  groups.forEach(item => {
    const trigger = item.querySelector('.nav-trigger');
    item.addEventListener('pointerenter', event => {
      if (mobile.matches || event.pointerType !== 'mouse' || active === item) return;
      show(item);
      hovered = item;
    });
    item.addEventListener('pointerleave', event => {
      if (!mobile.matches && event.pointerType === 'mouse' && active === item &&
          !item.querySelector('.dropdown').contains(document.activeElement)) show(null);
    });
    trigger.addEventListener('click', () => {
      show(active === item && hovered !== item ? null : item);
    });
    trigger.addEventListener('keydown', event => {
      if (event.key !== 'ArrowDown') return;
      event.preventDefault();
      show(item);
      item.querySelector('.dropdown a').focus();
    });
  });

  document.addEventListener('click', event => {
    if (btn.contains(event.target)) return;
    if (!nav.contains(event.target) || event.target.closest('a')) setMenu(false);
  });
  document.addEventListener('focusin', event => {
    if (!nav.contains(event.target) && !btn.contains(event.target)) setMenu(false);
    // Keep the second trigger still between touch-down and click on narrow screens.
    else if (!mobile.matches && active && !active.contains(event.target)) show(null);
  });
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    if (active) {
      const trigger = active.querySelector('.nav-trigger');
      show(null);
      trigger.focus();
    } else if (nav.classList.contains('open')) {
      setMenu(false);
      btn.focus();
    }
  });
  mobile.addEventListener('change', () => setMenu(false));
  show(null);
});
