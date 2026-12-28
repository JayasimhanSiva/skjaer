// A line that is a picture: painted by the processor into a small canvas, in whole points of the screen, and for the graphics card nothing but another photograph. The browser never draws the arc itself, so it needs no program for it and nobody waits for one.
import { tried } from './env.js'

/** Trial `curve`. */
export const ART = tried('curve')
/** The canvas right behind `el`. It is not one of the live canvases of the hour (data-live): it stays when the hour is let go, so whoever comes back finds the line. */
export const art = (el) => {
  const was = el.nextElementSibling; if (was?.matches('canvas.art')) return was
  const c = document.createElement('canvas'); c.className = 'art'; c.ariaHidden = true; c.style.cssText = 'position:absolute;visibility:inherit;pointer-events:none'; el.after(c); return c
}
/** The smallest number of CSS px that is also a whole number of points of the screen: 1 at 100, 200 and 300 %, 4 at 125 %, 2 at 150 %. The browser puts the box of a canvas on whole CSS px (a real screen: on whole points) before it is laid down; begun in between, the line stood up to 1 point beside its place (turn 262, 25 December). */
const whole = (d) => { for (let k = 1; k <= 20; k++) if (Math.abs(k * d - Math.round(k * d)) < 1e-3) return k; return 1 }
/** Lays it over the box [x0, y0, x1, y1] of a drawing whose zero lies at (x, y) in the window, with q px to the unit. Its parent begins at (px, py). Gives the pen, in units of the drawing. */
export const lay = (c, [x0, y0, x1, y1], x, y, q, px = x, py = y) => {
  const d = devicePixelRatio, g = whole(d), l = Math.floor((x + x0 * q) / g) * g, t = Math.floor((y + y0 * q) / g) * g, W = Math.ceil((x + x1 * q) / g) * g - l, H = Math.ceil((y + y1 * q) / g) * g - t, w = Math.round(W * d), h = Math.round(H * d)
  if (c.width !== w || c.height !== h) { c.width = w; c.height = h }
  Object.assign(c.style, { left: `${l - px}px`, top: `${t - py}px`, width: `${W}px`, height: `${H}px` })
  const pen = c.getContext('2d', { willReadFrequently: true }); pen.setTransform(1, 0, 0, 1, 0, 0); pen.clearRect(0, 0, w, h); pen.setTransform(q * d, 0, 0, q * d, (x - l) * d, (y - t) * d); return pen
}
