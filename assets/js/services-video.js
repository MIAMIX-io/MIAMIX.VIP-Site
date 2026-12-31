// The links are server-rendered. Load the decorative loop only on approach.
(function () {
  var video = document.querySelector('#services video[data-src]');
  if (!video || matchMedia('(prefers-reduced-motion: reduce)').matches ||
      (navigator.connection && navigator.connection.saveData)) return;

  var visible = false;
  function prepare() {
    if (video.hasAttribute('src')) return;
    video.preload = 'auto';
    video.muted = true;
    video.src = video.dataset.src;
  }
  function update() {
    if (!visible || document.hidden) return video.pause();
    prepare();
    video.play().catch(function () { /* Autoplay restrictions leave the section readable. */ });
  }
  document.addEventListener('visibilitychange', update);
  if (!('IntersectionObserver' in window)) {
    visible = true;
    update();
    return;
  }
  var preload = new IntersectionObserver(function (entries) {
    if (entries.some(function (entry) { return entry.isIntersecting; })) {
      prepare();
      preload.disconnect();
    }
  }, { rootMargin: '1300px 0px' });
  preload.observe(video);
  new IntersectionObserver(function (entries) {
    visible = entries[entries.length - 1].isIntersecting;
    update();
  }).observe(video);
})();
