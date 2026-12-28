// The bright rim of the glass has less light where Menu stands. As an svg it was a gradient of five stops, a blur and a clip in one, and the graphics card had to build a program for it when the hour appeared (25 December).
// Now it is one small picture, put together by the processor once per size, and the card only shows it.
const INK = '13,17,24', STOPS = [[.22, .5], [.415, .422], [.61, .25], [.805, .078], [1, 0]], BOX = [2560, 0, 600, 1060]

/** In two pieces, so that no picture waits for both: the first lays the band down, the function it gives puts the light in and shows it.
 *  f: where the frame of the render lies in the window (x, y, q: css px for one of its 3600 units). menu: the box of the word. cv lies in .obj, whose corner is at f.x, f.y. */
export function shade(cv, band, GLASS, f, menu) {
  const d = devicePixelRatio, mx = menu.left + menu.width / 2, my = menu.top + menu.height / 2, r = 4.2 * menu.width
  // only as far as the shade reaches, and not what lies above the window: half of the points, half of the time
  const x0 = Math.floor(Math.max(f.x + BOX[0] * f.q, mx - r) * d), y0 = Math.floor(Math.max(f.y + BOX[1] * f.q, my - r, -24) * d), w = Math.ceil(Math.min(f.x + (BOX[0] + BOX[2]) * f.q, mx + r) * d) - x0, h = Math.ceil(Math.min(f.y + (BOX[1] + BOX[3]) * f.q, my + r) * d) - y0
  if (w < 1 || h < 1) { cv.removeAttribute('data-live'); return () => {} }
  // on whole points of the screen, so that nothing is drawn twice soft
  Object.assign(cv.style, { left: `${x0 / d - f.x}px`, top: `${y0 / d - f.y}px`, width: `${w / d}px`, height: `${h / d}px` })
  cv.width = w; cv.height = h
  // the browser laid the box of the svg on whole points of the screen, and its scale came from that box. Drawn at the exact place instead, the edge of the glass had a line of its own (up to 37 of 255, 25 December)
  const L = Math.round((f.x + BOX[0] * f.q) * d), T = Math.round((f.y + BOX[1] * f.q) * d), bw = Math.round((f.x + (BOX[0] + BOX[2]) * f.q) * d) - L, bh = Math.round((f.y + (BOX[1] + BOX[3]) * f.q) * d) - T
  const c = cv.getContext('2d', { willReadFrequently: true }), k = Math.min(bw / BOX[2], bh / BOX[3])
  c.setTransform(k, 0, 0, k, L + (bw - BOX[2] * k) / 2 - BOX[0] * k - x0, T + (bh - BOX[3] * k) / 2 - BOX[1] * k - y0); c.imageSmoothingQuality = 'high'
  c.drawImage(band, 2560, 0, 640, 1100)
  return () => {
    const cx = (mx - f.x) / f.q, cy = (my - f.y) / f.q, g = c.createRadialGradient(cx, cy, 0, cx, cy, r / f.q)
    for (const [at, a] of STOPS) g.addColorStop(at, `rgba(${INK},${a})`)
    c.globalCompositeOperation = 'source-in'; c.fillStyle = g; c.fill(new Path2D(GLASS))      // the light of the gradient, inside the glass, where the band is
    cv.setAttribute('data-live', '')      // last: a canvas without it is hidden (styles/base.css)
  }
}
