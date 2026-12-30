(() => {
  const section = document.querySelector('.rn-episodes');
  const links = [...section.querySelectorAll('[data-episode]')];
  if (links.length < 2) return;
  const player = section.querySelector('iframe');
  const controls = section.querySelector('.rn-controls');
  const [prev, next] = controls.querySelectorAll('button');
  let active = 0;
  function select(index) {
    links[active].removeAttribute('aria-current');
    active = (index + links.length) % links.length;
    const link = links[active];
    const title = link.lastChild.textContent.trim();
    const url = 'https://open.spotify.com/embed/episode/' + link.dataset.episode + '?theme=0';
    if (player.src !== url) player.src = url;
    player.title = 'Spotify player for ' + title;
    link.setAttribute('aria-current', 'true');
    controls.querySelector('span').textContent = (active + 1) + ' / ' + links.length;
  }
  links.forEach((link, index) => {
    link.addEventListener('click', event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      select(index);
    });
  });
  prev.onclick = () => select(active - 1);
  next.onclick = () => select(active + 1);
  select(0);
  controls.hidden = false;
})();
