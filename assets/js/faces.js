/* Shift cropped story photos so detected faces stay inside the frame.
   Chrome uses the built-in face detector. Every other browser uses pico. */
(function () {
  var classify = null;
  var cascadeReady = null;

  function loadCascade() {
    if (cascadeReady) return cascadeReady;
    cascadeReady = fetch('/assets/js/facefinder')
      .then(function (res) { return res.arrayBuffer(); })
      .then(function (buf) {
        if (window.pico) classify = pico.unpack_cascade(new Int8Array(buf));
      })
      .catch(function () { classify = null; });
    return cascadeReady;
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

  function picoBoxes(canvas) {
    if (!classify || !window.pico) return [];
    var w = canvas.width;
    var h = canvas.height;
    var data = canvas.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, w, h).data;
    var gray = new Uint8Array(w * h);
    for (var i = 0, p = 0; i < data.length; i += 4, p++) {
      gray[p] = (data[i] * 0.299 + data[i + 1] * 0.587 + data[i + 2] * 0.114) | 0;
    }
    var dets = pico.run_cascade(
      { pixels: gray, nrows: h, ncols: w, ldim: w },
      classify,
      {
        shiftfactor: 0.1,
        minsize: Math.max(24, Math.round(Math.min(w, h) * 0.06)),
        maxsize: Math.round(Math.max(w, h) * 0.95),
        scalefactor: 1.1
      }
    );
    return pico.cluster_detections(dets, 0.2).filter(function (d) { return d[3] >= 5; }).map(function (d) {
      return { x: d[1] - d[2] / 2, y: d[0] - d[2] / 2, w: d[2], h: d[2] };
    });
  }

  async function boxesOnCanvas(canvas) {
    if ('FaceDetector' in window) {
      try {
        var faces = await new FaceDetector({ fastMode: true, maxDetectedFaces: 12 }).detect(canvas);
        if (faces && faces.length) {
          return faces.map(function (f) {
            var b = f.boundingBox;
            return { x: b.x, y: b.y, w: b.width, h: b.height };
          });
        }
      } catch (e) { /* fall through to pico */ }
    }
    await loadCascade();
    return picoBoxes(canvas);
  }

  function sampleCanvas(img) {
    var maxEdge = 640;
    var scale = Math.min(1, maxEdge / Math.max(img.naturalWidth, img.naturalHeight));
    var canvas = document.createElement('canvas');
    canvas.width = Math.max(32, Math.round(img.naturalWidth * scale));
    canvas.height = Math.max(32, Math.round(img.naturalHeight * scale));
    canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
    return { canvas: canvas, scale: scale };
  }

  function whenReady(img) {
    if (img.complete && img.naturalWidth) return Promise.resolve();
    return new Promise(function (resolve) {
      img.addEventListener('load', resolve, { once: true });
      img.addEventListener('error', resolve, { once: true });
    });
  }

  async function place(root) {
    root = root || document;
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
      if (img.closest && img.closest('.row--featured, .partners, .brand-logos, .inter-crest')) return false;
      var src = img.getAttribute('src') || img.src || '';
      if (/logo/i.test(src) || /\/images\/partners\//i.test(src)) return false;
      return !!src;
    });
    var groups = {};
    imgs.forEach(function (img) {
      var src = img.currentSrc || img.src;
      (groups[src] = groups[src] || []).push(img);
    });
    var jobs = Object.keys(groups).map(function (src) {
      return (async function () {
        var sample = groups[src][0];
        await whenReady(sample);
        if (!sample.naturalWidth) return;
        var drawn = sampleCanvas(sample);
        var boxes = await boxesOnCanvas(drawn.canvas);
        var pos = positionFromBoxes(boxes, drawn.canvas.width, drawn.canvas.height);
        if (!pos) return;
        groups[src].forEach(function (el) { el.style.objectPosition = pos; });
      })();
    });

    var hero = document.querySelector('.post-hero');
    if (hero && hero.style.getPropertyValue('--hero-image')) {
      jobs.push((async function () {
        var raw = hero.style.getPropertyValue('--hero-image');
        var match = raw && raw.match(/url\((['"]?)(.*?)\1\)/);
        if (!match) return;
        var im = new Image();
        im.src = match[2];
        await whenReady(im);
        if (!im.naturalWidth) return;
        var drawn = sampleCanvas(im);
        var boxes = await boxesOnCanvas(drawn.canvas);
        var pos = positionFromBoxes(boxes, drawn.canvas.width, drawn.canvas.height);
        if (pos) hero.style.setProperty('--hero-pos', pos);
      })());
    }
    await Promise.all(jobs);
  }

  window.miamixPlaceFaces = place;

  if (document.querySelector('.poster-img img, .curated-card__media img, .inter-post-img, .ad-ring img, .ad-hero-media__sharp, .gallery-slide img, .post-content img')) {
    var start = function () { place(document); };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
    else start();
  }
})();
