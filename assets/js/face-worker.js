// Run the existing detector outside the rendering thread, once per uncached source.
importScripts('/assets/js/pico.js');
var classify;
var ready = fetch('/assets/js/facefinder').then(function (res) {
  if (!res.ok) throw new Error('Face model unavailable');
  return res.arrayBuffer();
}).then(function (buf) {
  classify = pico.unpack_cascade(new Int8Array(buf));
}).catch(function () { return false; });

  function picoBoxes(data, w, h) {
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


self.onmessage = async function (event) {
  var msg = event.data;
  var boxes = null;
  try {
    await ready;
    if (classify) boxes = picoBoxes(msg.data, msg.width, msg.height);
  } finally {
    self.postMessage({ id: msg.id, boxes: boxes });
  }
};
