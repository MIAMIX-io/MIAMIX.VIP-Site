// Static homepage crops are rendered by Liquid. Only inspect uncropped sources near the viewport.
(function () {
  if (window.miamixPlaceFaces) return;
  var known = new Map();
  var seen = new WeakSet();
  var jobs = new Map();
  var pending = new Map();
  var worker, detector, nextId = 0;
  var key = 'miamix:focus:v4';
  try {
    known = new Map(JSON.parse(localStorage.getItem(key) || '[]'));
  } catch (_) {}

  function remember(src, position) {
    known.set(src, position);
    while (known.size > 200) known.delete(known.keys().next().value);
    clearTimeout(remember.timer);
    remember.timer = setTimeout(function () {
      try { localStorage.setItem(key, JSON.stringify(Array.from(known))); } catch (_) {}
    }, 500);
  }

  function positionFromBoxes(boxes, nw, nh) {
    if (!boxes.length || !nw || !nh) return null;
    var x1 = Infinity, y1 = Infinity, x2 = 0, y2 = 0;
    boxes.forEach(function (b) {
      x1 = Math.min(x1, b.x);
      y1 = Math.min(y1, b.y);
      x2 = Math.max(x2, b.x + b.w);
      y2 = Math.max(y2, b.y + b.h);
    });
    var bw = Math.max(1, x2 - x1);
    var bh = Math.max(1, y2 - y1);
    x1 = Math.max(0, x1 - bw * 0.18);
    y1 = Math.max(0, y1 - bh * 0.42);
    x2 = Math.min(nw, x2 + bw * 0.18);
    y2 = Math.min(nh, y2 + bh * 0.12);
    var cx = Math.min(84, Math.max(16, ((x1 + x2) / 2 / nw) * 100));
    var cy = Math.min(80, Math.max(10, ((y1 + y2) / 2 / nh) * 100));
    return cx.toFixed(1) + '% ' + cy.toFixed(1) + '%';
  }


  function detect(canvas) {
    if (worker === null) return Promise.resolve(null);
    if (!worker) {
      worker = new Worker('/assets/js/face-worker.js?v=1');
      worker.onmessage = function (event) {
        var resolve = pending.get(event.data.id);
        pending.delete(event.data.id);
        if (resolve) resolve(event.data.boxes);
      };
      worker.onerror = function () {
        worker.terminate();
        worker = null;
        pending.forEach(function (resolve) { resolve(null); });
        pending.clear();
      };
    }
    var pixels = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data;
    return new Promise(function (resolve) {
      var id = ++nextId;
      pending.set(id, resolve);
      worker.postMessage({ id: id, data: pixels, width: canvas.width, height: canvas.height }, [pixels.buffer]);
    });
  }

  async function analyze(img, src) {
    var scale = Math.min(1, 640 / Math.max(img.naturalWidth, img.naturalHeight));
    var canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
    canvas.getContext('2d', { willReadFrequently: true }).drawImage(img, 0, 0, canvas.width, canvas.height);
    var boxes;
    if ('FaceDetector' in window && detector !== null) {
      try {
        detector = detector || new FaceDetector({ fastMode: true, maxDetectedFaces: 12 });
        var faces = await detector.detect(canvas);
        boxes = faces.map(function (face) {
          var b = face.boundingBox;
          return { x: b.x, y: b.y, w: b.width, h: b.height };
        });
      } catch (_) { detector = null; }
    }
    if (!boxes || !boxes.length) boxes = await detect(canvas);
    if (!boxes) return;
    var position = positionFromBoxes(boxes, canvas.width, canvas.height) || '';
    remember(src, position);
    return position;
  }

  function focus(img, apply) {
    var src = img.currentSrc || img.src;
    if (known.has(src)) return apply(known.get(src));
    if (!img.complete) {
      img.addEventListener('load', function () { focus(img, apply); }, { once: true });
      return;
    }
    if (!img.naturalWidth) return;
    if (!jobs.has(src)) {
      jobs.set(src, analyze(img, src).catch(function () {
        // Remote images may disallow canvas access. Keep the CSS crop.
      }).finally(function () { jobs.delete(src); }));
    }
    jobs.get(src).then(apply);
  }

  function positionImage(img) {
    focus(img, function (pos) {
      if (pos) img.style.objectPosition = pos;
    });
  }

  var observer = 'IntersectionObserver' in window && new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (!entry.isIntersecting) return;
      observer.unobserve(entry.target);
      positionImage(entry.target);
    });
  }, { rootMargin: '650px 350px' });

  function place(root) {
    root = root || document;
    var hero = root.querySelector('.post-hero');
    if (hero && !seen.has(hero)) {
      seen.add(hero);
      var match = hero.style.getPropertyValue('--hero-image').match(/url\((['"]?)(.*?)\1\)/);
      if (match) {
        var im = new Image();
        im.src = match[2];
        focus(im, function (pos) { if (pos) hero.style.setProperty('--hero-pos', pos); });
      }
    }
    var imgs = Array.prototype.filter.call(root.querySelectorAll([
      '.post-content img',
      '.poster-img img',
      '.curated-card__media img',
      '.curated-page .gallery-grid img',
      '.curated-page .portrait-wrap img',
      '.curated-page .bio-photo',
      '.curated-page .mid-break-figure img',
      '.inter-post-img',
      '.ad-ring img',
      '.ad-hero-media__sharp',
      '.gallery-slide img'
    ].join(',')), function (img) {
      if (img.hasAttribute('data-focus-ready')) return false;
      if (img.closest && img.closest('.row--featured, .partners, .brand-logos, .inter-crest')) return false;
      var src = img.getAttribute('src') || img.src || '';
      if (/logo/i.test(src) || /\/images\/partners\//i.test(src)) return false;
      return !!src;
    });
    imgs.forEach(function (img) {
      if (seen.has(img)) return;
      seen.add(img);
      if (known.has(img.currentSrc || img.src) || !observer) positionImage(img);
      else observer.observe(img);
    });
  }

  window.miamixPlaceFaces = place;
  // Wait until post galleries have been arranged, without scanning them twice.
  if (document.readyState === 'complete') place(document);
  else document.addEventListener('DOMContentLoaded', function () { place(document); }, { once: true });
})();
