(() => {
  const show = document.querySelector('.rn-show');
  const stage = show.querySelector('.rn-stage');
  const cards = [...stage.querySelectorAll('.rn-card')];
  const count = cards.length;
  if (!count) return;
  const controls = show.querySelector('.rn-controls');
  const [previous, next] = controls.querySelectorAll('button');
  const picker = controls.querySelector('select');
  // Create only one Spotify player, and only when someone asks to listen.
  let controller, mount, api;
  function loadSpotify() {
    if (!api) api = new Promise(resolve => {
      window.onSpotifyIframeApiReady = resolve;
      const script = document.createElement('script');
      script.src = 'https://open.spotify.com/embed/iframe-api/v1';
      script.onerror = () => resolve(null);
      document.head.append(script);
    });
    return api;
  }
  function stop() {
    if (!mount) return;
    controller?.destroy();
    controller = null;
    mount.remove();
    mount = null;
    cards[index].querySelector('.rn-play').hidden = false;
  }
  async function play(card) {
    if (mount) return;
    const button = card.querySelector('.rn-play');
    button.hidden = true;
    const panel = document.createElement('div');
    mount = panel;
    panel.className = 'rn-player';
    panel.setAttribute('role', 'status');
    panel.textContent = 'Loading Spotify…';
    card.querySelector('.rn-cover').append(panel);
    const spotify = await Promise.race([loadSpotify(), new Promise(resolve => setTimeout(resolve, 5000))]);
    if (mount !== panel) return;
    const target = document.createElement('div');
    panel.replaceChildren(target);
    const title = 'Spotify player for ' + card.querySelector('h3').textContent;
    function nativePlayer() {
      const frame = document.createElement('iframe');
      frame.title = title;
      frame.allow = 'encrypted-media; fullscreen; picture-in-picture';
      frame.src = 'https://open.spotify.com/embed/episode/' + card.dataset.id + '?theme=0';
      panel.replaceChildren(frame);
    }
    if (!spotify) return nativePlayer();
    try {
      spotify.createController(target, {
        width: '100%', height: 152, uri: 'spotify:episode:' + card.dataset.id
      }, instance => {
        if (mount !== panel) return instance.destroy();
        controller = instance;
        const frame = panel.querySelector('iframe');
        if (frame) frame.title = title;
        instance.addListener('ready', () => {
          if (controller === instance) instance.play();
        });
      });
    } catch {
      nativePlayer();
    }
  }
  let index = 0;
  function select(i) {
    stop();
    index = (i + count) % count;
    cards.forEach((card, j) => {
      let offset = j - index;
      if (offset > count / 2) offset -= count;
      if (offset < -count / 2) offset += count;
      card.style.setProperty('--offset', Math.max(-2, Math.min(2, offset)));
      card.classList.toggle('near', Math.abs(offset) === 1);
      card.classList.toggle('current', !offset);
      card.querySelector('a').tabIndex = offset ? -1 : 0;
      card.setAttribute('aria-hidden', String(!!offset));
    });
    picker.value = String(index);
    controls.querySelector('span').textContent = (index + 1) + ' / ' + count;
  }
  previous.onclick = () => select(index - 1);
  next.onclick = () => select(index + 1);
  picker.onchange = () => select(Number(picker.value));
  show.addEventListener('keydown', event => {
    if (event.target === picker || !['ArrowLeft','ArrowRight'].includes(event.key)) return;
    event.preventDefault();
    select(index + (event.key === 'ArrowLeft' ? -1 : 1));
    if (stage.contains(event.target)) cards[index].querySelector('.rn-play').focus({preventScroll: true});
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
    card.querySelector('a').draggable = false;
    card.onclick = event => {
      if (swiped && event.detail) {
        event.preventDefault();
        swiped = false;
      } else if (i !== index) {
        event.preventDefault();
        select(i);
      } else if (event.target.closest('.rn-play')) {
        play(card);
      }
    };
  });
  select(0);
  show.classList.add('rn-ready');
  controls.hidden = count < 2;
})();
