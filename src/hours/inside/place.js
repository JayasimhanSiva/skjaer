// Where the picture lies in the window and how near you are. All positions of the hour come from here.
import { env, clamp, mix } from '../../core/env.js'
import { entry, geo } from '../../core/pictures.js'

/** The picture covering a window: { x(u), y(v) } in px for shares of the picture, and its width and height. */
export function cover(W, H, fx, fy) {
  const e = entry('inside'), ar = e.w / e.h, h = Math.max(H, W / ar, env.phone ? W / 0.4615 : 0), w = h * ar, l = (W - w) * fx, t = (H - h) * fy
  return { w, h, over: h / Math.max(H, W / ar), x: (u) => l + u * w, y: (v) => t + v * h }
}
/** The view close to the speaker: how much larger, and where its foot stands. sill: the calm at the lower edge. head: height of the header. */
export function close(c, W, H, sill, head) {
  const g = geo('inside'), up = env.phone, tall = (g.base - g.top) * c.h, mid = c.x((g.x0 + g.x1) / 2), foot = c.y(g.base)
  const free = H - sill - 30, size = up ? Math.min((free - head) * 0.68, (W * 0.71 * tall) / ((g.x1 - g.x0) * c.w)) : Math.min(free * 0.75, H * 0.72, (W * 0.5 * tall) / ((g.x1 - g.x0) * c.w)), z = Math.max(1, size / tall)
  const to = [W * (up ? 0.5 : W < 1100 ? 0.66 : 0.63), free - (up ? clamp(26, 60, (free - size) * 0.3) : (free - size) * 0.5)]
  // the knob at the open end stays on the screen
  to[0] = Math.min(to[0], W - 30 - 0.6 * (g.x1 - g.x0) * c.w * z)
  // the picture always fills the window
  to[0] = clamp(W - (c.x(1) - mid) * z, (mid - c.x(0)) * z, to[0]); to[1] = clamp(H - (c.y(1) - foot) * z, (foot - c.y(0)) * z, to[1])
  return { z, from: [mid, foot], to }
}
/** k: 0 the whole view, 1 close. Returns scale and shift. */
export function nearer({ z: last, from, to }, k) {
  if (last <= 1.001) return { z: 1, x: 0, y: 0 }
  const z = Math.exp(Math.log(last) * k), g = (1 - 1 / z) / (1 - 1 / last)
  return { z, x: mix(from[0], to[0], g) - from[0] * z, y: mix(from[1], to[1], g) - from[1] * z }
}
