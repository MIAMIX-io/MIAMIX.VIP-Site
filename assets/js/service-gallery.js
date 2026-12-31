(() => {
  const gallery = document.querySelector('.story-photos');
  const dialog = gallery.querySelector('dialog');
  if (!dialog.showModal) return;
  const links = Array.from(gallery.querySelectorAll('.photo-strip a'));
  const image = dialog.querySelector('img');
  const label = dialog.querySelector('.photo-controls span');
  const [prev, next] = dialog.querySelectorAll('.photo-controls button');
  let index = 0;
  function display(i) {
    index = (i + links.length) % links.length;
    const link = links[index];
    image.src = link.href;
    image.alt = link.querySelector('img').alt;
    label.textContent = link.querySelector('figcaption').textContent.trim();
  }
  links.forEach((link, i) => link.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    display(i);
    dialog.showModal();
  }));
  prev.onclick = () => display(index - 1);
  next.onclick = () => display(index + 1);
  dialog.querySelector('.photo-close').onclick = () => dialog.close();
  dialog.addEventListener('click', event => {
    if (event.target === dialog) dialog.close();
  });
  dialog.addEventListener('keydown', event => {
    if (event.key === 'ArrowRight') display(index + 1);
    if (event.key === 'ArrowLeft') display(index - 1);
  });
})();
