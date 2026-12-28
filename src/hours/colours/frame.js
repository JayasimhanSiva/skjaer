// Where the camera stands in Colours, in px of the 3840 x 2240 evening still: [left, top, width, height] of the piece that fills the window.
// ARRIVE: the last frame of the move before. near: where the speaker stands with its names. far: the whole evening, as Details and Night show it. The way between is the same picture made smaller.
import { clamp, mix } from '../../core/env.js'

export const W = 3840, H = 2240, MID = 2311          // MID: the middle of the speaker
/** The upright cut the phone gets. */
export const UPRIGHT = [1530, 0, 1560, 2240], WHOLE = [0, 0, W, H]
export const beside = (r) => r >= 1.1                // the names have room beside the speaker
/** The last frame of Move 5 (12:7), as the renderer has it. */
const ARRIVE = [1261.9, 599.2, 1873.2, 1092.7]
/** The largest piece of that frame with the proportions of the window: what is seen when the camera arrives. The speaker stands at 56 % of it, on narrow windows at 55, for the names on the side of the strap. */
export function arrive(r, phone) {
  if (!beside(r)) return near(r, phone)
  const [l, t, w0, h0] = ARRIVE, h = Math.min(h0, w0 / r), w = h * r
  return [clamp(l, l + w0 - w, MID - mix(0.55, 0.56, clamp(0, 1, (r - 1.45) / 0.15)) * w), t + (h0 - h) / 2, w, h]
}

/** tall: see far() */
export function near(r, phone, tall = 1) {
  if (phone && tall > 1) { const v = near(r * tall, phone); return [v[0], v[1], v[2], v[3] * tall] }
  if (beside(r)) {
    // up to 1.8 : 1 the camera stands where it arrived. A lower window cuts the frame above and below, 905 px of speaker need more than that: there the camera goes on a little further back
    const a = arrive(r), k = clamp(0, 1, (r - 1.8) / 0.3)
    if (!k) return a
    const h = Math.min(mix(1041, 1171, k), W / r), w = h * r
    return [clamp(0, W - w, MID - 0.56 * w), mix(625, 560, k), w, h]
  }
  const h = Math.max(phone ? 0 : 1740, 827 / r),      // 827: as wide as the last frame of the upright film
    k = Math.min(1, (phone ? 1500 : W) / r / h, H / h), hh = h * k
  return [MID - 0.5 * hh * r, clamp(0, H - hh, 672 - 0.25 * hh), hh * r, hh]
}
/** Lower than 1.8 : 1 the last frame of the move is not wide enough for near(): the camera goes on without a stop, on the photograph (def.beyond, live.on). How far, as a share of the whole move:
 *  at its end the speaker gets smaller by 0.125 (ln) from frame to frame, 23 times in the whole move. */
const STEP = 0.125, STEPS = 23
export const beyond = (r, phone) => { const e = beside(r) ? Math.log(near(r, phone)[3] / arrive(r, phone)[3]) / STEP / STEPS : 0; return e < 0.005 ? 0 : e }
/** Where the camera is on that last piece, k 0 to 1. In the last frames the speaker also wandered up and to the left, 36 px of the still from one to the next: that fades out and does not end at once. */
export function onwards(r, phone, to, k) {
  const v = between(arrive(r, phone), to, k), n = 36 * STEPS * beyond(r, phone) * k * (1 - k) ** 2
  return [clamp(0, W - v[2], v[0] + n), clamp(0, H - v[3], v[1] + n), v[2], v[3]]
}
/** tall: on a phone the picture is this much higher than the window as long as the address bar is there (window high / window low). The piece is laid out for the low window, so that speaker, sky and words
 *  keep their places; what appears when the bar goes away is below it, and where the still ends the same dark rock goes on, folded back (metal.js). */
export function far(r, phone, fx, fy, tall = 1) {
  if (phone) { const w = Math.min(UPRIGHT[2], H * r * tall), h = w / r / tall; return [MID - w / 2, (H - h) * fy, w, h * tall] }
  const w = Math.min(W, H * r), h = w / r
  return [(W - w) * fx, (H - h) * fy, w, h]
}
/** A straight way on one axis: the size changes evenly to the eye, the place follows the size. */
export function between(a, b, k) {
  if (k <= 0) return a
  if (k >= 1) return b
  const h = a[3] * (b[3] / a[3]) ** k, m = Math.abs(b[3] - a[3]) < 1 ? k : (h - a[3]) / (b[3] - a[3])
  return [a[0] + (b[0] - a[0]) * m, a[1] + (b[1] - a[1]) * m, a[2] + (b[2] - a[2]) * m, h]
}
