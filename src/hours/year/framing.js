// One camera, straight above the speaker. How much rock it sees, in millimetres, and where the speaker stands in the window.
// The same numbers are in ../round/style.css for the still pictures (June). Change them there too.
import { clamp, mix, soft, env } from '../../core/env.js'
export const R = 54, HEIGHT = 182, CROWN = 35.9                         // mm: the speaker; the crown on top of it
/** The outline of the speaker from its foot to its top, [radius, height]: a round shoulder from 165 to 175 mm, then the crown. Read off the rendered shadows of June and September: they differ from it by 0.14 and 0.6 mm. */
export const TURN = [[R, 166.2], ...[30, 60, 90].map((a) => (a * Math.PI) / 180).map((a) => [R - 6.6 + 6.6 * Math.cos(a), 166.2 + 6.6 * Math.sin(a)]), [CROWN, HEIGHT]]
export const VIEW = {
  // least: px per mm in a small window, so that the shadow stays large enough for its words. width: mm across the window, x y: the speaker, up down: rock there is above and below it (near: what the frames of the camera moves show, 197 and 217, less one for rounding). near: All round and June, far: December
  l: { near: { least: 1.75, width: 640, x: .62, y: .47, up: 196, down: 216 }, far: { least: 1.3, width: 980, x: .83, y: .47, up: 320, down: 375 } },
  p: { near: { least: 1, width: 263, x: .5, y: .7, up: 438, down: 268 }, far: { least: 1, width: 296, x: .5, y: .7, up: 438, down: 238 } },
}
/** How far the camera has drawn back for a shadow of `mm`: the end of the shadow stays in the picture until late October. It sets off softly long before that, so the shadow hands over to it without a jolt; from September on (347 mm) nothing depends on where it set off. */
const far = (mm) => Math.log(mm / 230) / Math.log(760 / 230), OFF = 165, SEPT = 347, at = far(SEPT), much = soft(at), bend = (6 * at * (1 - at) * (at - far(OFF))) / much
export const back = (mm) => (mm <= OFF ? 0 : mm < SEPT ? much * ((far(mm) - far(OFF)) / (at - far(OFF))) ** bend : soft(clamp(0, 1, far(mm))))
/** { s: px per mm, x, y: the speaker in px } */
// 116 px, 54 mm: on a short phone the speaker stands higher, so that it ends above the choices at the foot (the same in ../round/style.css)
/** bar: what the address bar of a phone hides at the foot. The speaker has its place over it, the rock reaches down behind it (the same in ../round/style.css). */
export function framing(w, h, z = 0, bar = 0) {
  const l = h - bar, { near: a, far: b } = VIEW[env.o], at = (v) => { const s = Math.max(v.least, w / v.width, (l * v.y) / v.up, (h - l * v.y) / v.down); return { s, x: v.x * w, y: env.o === 'p' ? Math.min(v.y * l, l - 116 - 54 * s) : v.y * l } }, p = at(a), q = at(b)
  return { s: 1 / mix(1 / p.s, 1 / q.s, z), x: mix(p.x, q.x, z), y: mix(p.y, q.y, z) }
}
