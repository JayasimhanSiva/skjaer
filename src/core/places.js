// How much scroll belongs to each hour, in windows. One table: the styles (--way, --len, --next) and the scripts read the same numbers.
// Three sets: wide, upright (the phone layout) and calm (no camera moves there, so nothing is longer than it was). What an hour does not name here is what it says about itself (length, way).
// run: [run-up, braking] of a camera move, in windows. Without it the move keeps its older curve (take.js, glide).
import { DUSK, PHONE, env } from './env.js'
// dusk: how long the light changes before the camera of a move sets off (def.dusk). It is part of the way: with a longer one the way grows by the same, so the camera keeps its pace
const EVE = { wide: DUSK || 0.8, upright: DUSK || 0.6 }
const LONG = 1.88            // as in hours/colours/times.js (TALL): the order stands for one whole window
export const PLACES = {
  dawn: { length: { calm: 1.15 } },
  volume: { way: { wide: 1.95 }, run: { wide: [0.32, 0.58] } },
  round: { way: { wide: 1.5, upright: 1.4 }, run: { wide: [0.4, 0.45], upright: [0.35, 0.45] } },
  rain: { way: { wide: 2.78 }, run: { wide: [0.6, 0.4], upright: [0.4, 0.35] } },
  colours: { length: { upright: LONG }, dusk: EVE, way: { wide: +(2.65 + EVE.wide).toFixed(3), upright: +(2.5 + EVE.upright).toFixed(3) }, run: { wide: [0.5, 0.4], upright: [0.3, 0.25] } }
}
export const setOf = () => (env.reduced ? 'calm' : env.phone ? 'upright' : 'wide')
export const wayOf = (def, set = setOf()) => PLACES[def.id]?.way?.[set] ?? def.way
export const duskOf = (def, set = setOf()) => PLACES[def.id]?.dusk?.[set] ?? def.dusk?.[1] ?? 0
export const runOf = (def, set = setOf()) => PLACES[def.id]?.run?.[set]
export const lengthOf = (def, set = setOf()) => PLACES[def.id]?.length?.[set] ?? def.length
/** The pace of a move over its way, t 0 to 1. a: run-up, b: braking, as shares of the way: from nothing evenly to full, and evenly back to nothing. */
export const pace = (t, a, b) => { const all = 1 - (a + b) / 2; return (t < a ? (t * t) / (2 * a) : t <= 1 - b ? t - a / 2 : all - (1 - t) ** 2 / (2 * b)) / all }
/** For the head of the page: the three sets as styles. */
export const styles = (defs) => { const vars = (set) => defs.map((d, i) => `--l-${d.id}:${lengthOf(d, set)};--w-${d.id}:${i ? wayOf(d, set) : 0}`).join(';'); return `<style>:root{${vars('calm')}}html[data-motion=full]{${vars('wide')}}@media ${PHONE}{html[data-motion=full]{${vars('upright')}}}</style>` }
