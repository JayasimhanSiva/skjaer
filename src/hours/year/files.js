import { entry } from '../../core/pictures.js'
import { framing } from './framing.js'
import { env, wide } from '../../core/env.js'
/** How many pixels per css px the rock is drawn with. On a phone 1.6, and 2 only where the screen has more than 2: there it was enlarged so much that the stone looked soft. */
export const sharp = () => (env.phone && devicePixelRatio <= 2 ? 1.6 : 2)
/** The file a plate is drawn from at `s` css px per mm. On a computer it has a third more pixels than are shown and light.js reads it half a step finer: only so the grain of the rock is as crisp as in the render. On a slow line one size less. */
export const plate = (name, s) => {
  const same = name === 'round' && document.querySelector('#round .ground img')?.currentSrc   // the rock of All round is here already
  if (same) return new URL(same).pathname
  const e = entry(name), need = e.geo.mm[2] * s * Math.min(devicePixelRatio, sharp()) * (env.phone ? .8 : 1.3) * ((navigator.connection?.downlink ?? 10) < 3 ? .6 : 1); return '/pic/' + (e.files.find(([w]) => w >= need) ?? e.files.at(-1))[1] }
/** What the hour needs first, exactly the files live.js will ask for. */
export const first = () => { const { s } = framing(wide(), env.high, 0, env.high - env.low); return ['round', 'year_june', 'field_june', 'field_september', 'field_december'].map((n) => plate(n, s)) }
export const mm = (name) => entry(name).geo.mm
