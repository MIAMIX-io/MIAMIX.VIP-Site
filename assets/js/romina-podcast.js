(() => {
  const show = document.querySelector('.rn-show');
  const stage = show.querySelector('.rn-stage');
  const cards = [...stage.querySelectorAll('.rn-card')];
  const count = cards.length;
  if (!count) return;
  const controls = show.querySelector('.rn-controls');
  const [previous, next] = controls.querySelectorAll('button');
  const picker = controls.querySelector('select');
  const player = document.createElement('iframe');
  player.loading = 'lazy';
  player.height = '152';
  player.allow = 'encrypted-media; fullscreen; picture-in-picture';
  show.querySelector('.rn-player').append(player);
  let index = 0;
  function select(i) {
    index = (i + count) % count;
    cards.forEach((card, j) => {
      let offset = j - index;
      if (offset > count / 2) offset -= count;
      if (offset < -count / 2) offset += count;
      card.style.setProperty('--offset', Math.max(-2, Math.min(2, offset)));
      card.classList.toggle('near', Math.abs(offset) === 1);
      card.classList.toggle('current', !offset);
      card.tabIndex = offset ? -1 : 0;
      card.setAttribute('aria-hidden', String(!!offset));
    });
    const selected = cards[index];
    picker.value = String(index);
    controls.querySelector('span').textContent = (index + 1) + ' / ' + count;
    player.title = 'Spotify player for ' + selected.querySelector('h3').textContent;
    const url = 'https://open.spotify.com/embed/episode/' + selected.dataset.id + '?theme=0';
    if (player.src !== url) player.src = url;
  }
  previous.onclick = () => select(index - 1);
  next.onclick = () => select(index + 1);
  picker.onchange = () => select(Number(picker.value));
  show.addEventListener('keydown', event => {
    if (event.target === picker || !['ArrowLeft','ArrowRight'].includes(event.key)) return;
    event.preventDefault();
    select(index + (event.key === 'ArrowLeft' ? -1 : 1));
    if (stage.contains(event.target)) cards[index].focus({preventScroll: true});
  });
  let start, swiped = false;
  stage.addEventListener('pointerdown', e => {
    swiped = false;
    start = e.clientX;
  });
  stage.addEventListener('pointercancel', () => { start = undefined; });
  stage.addEventListener('pointerup', e => {
    if (start === undefined) return;
    const dx = e.clientX - start;
    start = undefined;
    if (Math.abs(dx) < 38) return;
    swiped = true;
    select(index + (dx < 0 ? 1 : -1));
  });
  cards.forEach((card, i) => {
    card.draggable = false;
    card.onclick = event => {
      if (swiped && event.detail) {
        event.preventDefault();
        swiped = false;
      } else if (i !== index) {
        event.preventDefault();
        select(i);
      }
    };
  });
  select(0);
  show.classList.add('rn-ready');
  controls.hidden = count < 2;
})();
