// Picking the part of a picture to send to the pad. Shared by the Receive page and the
// extension's snip page. Everything happens in memory: nothing is saved on the laptop.

// Shows `src` (an image or canvas) on `canvas` and lets you drag a box over the part you want.
// Returns { blob() }, which gives that part (or all of it, with no box) as a picture.
function makeCropper(canvas, src) {
  const sw = src.naturalWidth || src.width, sh = src.naturalHeight || src.height, g = canvas.getContext('2d');
  canvas.width = sw; canvas.height = sh;
  let box = null, start = null;
  const at = e => {
    const r = canvas.getBoundingClientRect();
    return { x: Math.max(0, Math.min(sw, (e.clientX - r.left) / r.width * sw)), y: Math.max(0, Math.min(sh, (e.clientY - r.top) / r.height * sh)) };
  };
  function draw() {
    g.drawImage(src, 0, 0);
    if (!box) return;
    const { x, y, w, h } = box, line = Math.max(2, sw / canvas.getBoundingClientRect().width * 2);
    g.fillStyle = 'rgba(0, 0, 0, .5)';
    g.fillRect(0, 0, sw, y); g.fillRect(0, y + h, sw, sh - y - h); g.fillRect(0, y, x, h); g.fillRect(x + w, y, sw - x - w, h);
    g.strokeStyle = '#5fc2a8'; g.lineWidth = line; g.strokeRect(x, y, w, h);
  }
  canvas.onpointerdown = e => { start = at(e); box = null; canvas.setPointerCapture(e.pointerId); draw(); };
  canvas.onpointermove = e => {
    if (!start) return;
    const p = at(e);
    box = { x: Math.min(start.x, p.x), y: Math.min(start.y, p.y), w: Math.abs(p.x - start.x), h: Math.abs(p.y - start.y) };
    draw();
  };
  canvas.onpointerup = canvas.onpointercancel = () => { start = null; if (box && (box.w < 10 || box.h < 10)) box = null; draw(); };
  draw();
  return {
    // Kept at full size up to 2400 pixels on the long side, and sent as a PNG, which keeps text
    // perfectly sharp. Only a big, photo-like picture that would be slow to send or too big to
    // keep on the iPad is sent as a high-quality JPEG instead.
    async blob() {
      const b = box || { x: 0, y: 0, w: sw, h: sh }, k = Math.min(1, 2400 / Math.max(b.w, b.h));
      const out = document.createElement('canvas');
      out.width = Math.max(1, Math.round(b.w * k)); out.height = Math.max(1, Math.round(b.h * k));
      const o = out.getContext('2d'); o.fillStyle = '#fff'; o.fillRect(0, 0, out.width, out.height);
      o.imageSmoothingQuality = 'high';
      o.drawImage(src, b.x, b.y, b.w, b.h, 0, 0, out.width, out.height);
      const as = (type, q) => new Promise((res, rej) => out.toBlob(x => x ? res(x) : rej(new Error('no image')), type, q));
      const png = await as('image/png');
      return png.size <= 1.5e6 ? png : as('image/jpeg', 0.95);
    },
  };
}

// One picture of the screen, a window or a tab, chosen in the browser's own picker. The
// recording stops as soon as the picture is taken.
async function grabScreen() {
  const stream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: false });
  try {
    const v = document.createElement('video'); v.srcObject = stream; v.muted = true;
    await v.play();
    await new Promise(r => setTimeout(r, 300));          // the first frames can still be blank
    const c = document.createElement('canvas'); c.width = v.videoWidth; c.height = v.videoHeight;
    c.getContext('2d').drawImage(v, 0, 0);
    return c;
  } finally { for (const t of stream.getTracks()) t.stop(); }
}
