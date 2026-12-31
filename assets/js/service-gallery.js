// Full-width snap carousel with a duplicate at either end for seamless swiping.
(() => {
  const gallery = document.getElementById('gallery');
  const track = gallery.querySelector('.gallery');
  const title = gallery.querySelector('h2');
  const photos = Array.from(track.children);
  const count = photos.length;
  if (count < 2) {
    gallery.querySelectorAll('button').forEach(button => button.hidden = true);
    return;
  }
  const duplicate = slide => {
    const copy = slide.cloneNode(true);
    copy.setAttribute('aria-hidden', 'true');
    return copy;
  };
  track.prepend(duplicate(photos[count - 1]));
  track.append(duplicate(photos[0]));
  let active = 0;
  let timer;
  const current = () => Math.round(track.scrollLeft / track.clientWidth);
  const jump = () => track.scrollTo({ left: (active + 1) * track.clientWidth, behavior: 'instant' });
  function sync() {
    const i = current();
    const index = (i + count - 1) % count;
    if (active !== index) {
      active = index;
      title.textContent = photos[active].dataset.caption;
    }
    clearTimeout(timer);
    timer = setTimeout(() => {
      if (current() === 0 || current() === count + 1) jump();
    }, 150);
  }
  function move(direction) {
    if (current() === 0 || current() === count + 1) jump();
    track.scrollTo({ left: (active + 1 + direction) * track.clientWidth });
  }
  gallery.querySelector('.prev').onclick = () => move(-1);
  gallery.querySelector('.next').onclick = () => move(1);
  track.addEventListener('keydown', event => {
    if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
    event.preventDefault();
    move(event.key === 'ArrowLeft' ? -1 : 1);
  });
  track.addEventListener('scroll', sync, { passive: true });
  window.addEventListener('resize', jump);
  jump();
})();
