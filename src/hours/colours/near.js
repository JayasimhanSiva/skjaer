// The sharp window: the speaker of the evening still once more at 1.5 times the size, for screens that show the near view larger than the still is (a dense laptop: 1.46 points of the screen on one of the still).
// It lies on the same place, has the same light and a soft edge. A finish without a window shows the still.
import { entry, has } from '../../core/pictures.js'
import { env, clamp, tried } from '../../core/env.js'

/** Where it lies, in px of the 3840 x 2240 still, and how wide its soft edge is. */
export const NEAR = [1888 / 1.5, 896 / 1.5, 2824 / 1.5, 1644 / 1.5], EDGE = 48
export const WINDOW = tried('near')
/** How much of it is shown when one px of the still covers z points of the screen. Goes out while the camera draws back, long before its fine holes could sparkle. */
export const gain = (z) => { const t = clamp(0, 1, (z - 1.05) / 0.2); return t * t * (3 - 2 * t) }
export const sharper = (f, z) => WINDOW && !env.phone && !env.saveData && gain(z) > 0.5 && has(`near_${f}`, 'l')
export const nearby = (f) => '/pic/' + entry(`near_${f}`, 'l').files[0][1]
