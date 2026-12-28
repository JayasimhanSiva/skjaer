import { entry, smallest, srcset } from '../../core/pictures.js'
import { PHONE } from '../../core/env.js'
/** A picture of the rock from above, laid down in millimetres round the speaker, so that every plate lies on the same stone.
 *  quick: only stands in until something finer is drawn, so its smallest size will do. */
// How wide each plate lies in the window, times the share of the screen's pixels it is worth: the rule of files.js, written for the browser.
const P = 'max(340px, 129vw, 52vh)', L = 'max(1243px, 111vw, 151vh)', SIZES = { p: `(min-resolution: 2.5dppx) calc(${P} * .43), (min-resolution: 1.7dppx) calc(${P} * .64), calc(${P} * .8)`, l: `calc(${L} * 1.3)` }      // wide: every pixel and a third more, because light.js reads the rock half a step finer and takes this picture as its shade. At .696 the rock of All round stood there with 80 % of what the screen shows (25 December, 1280x800 at density 2)
export function Plate({ name, alt = '', first, quick }) {
  const l = entry(name, 'l'), p = entry(name, 'p'), box = (o, [x, y, w, h]) => ({ [`--${o}x`]: x, [`--${o}y`]: y, [`--${o}w`]: w, [`--${o}h`]: h })
  return (
    <picture className="plate" style={{ '--tiny-l': `url(${l.tiny})`, '--tiny-p': `url(${p.tiny})`, ...box('l', l.geo.mm), ...box('p', p.geo.mm) }}>
      <source media={PHONE} srcSet={srcset(name, 'p')} sizes={quick ? '100px' : SIZES.p} />
      <img src={smallest(name, 'l')} srcSet={srcset(name, 'l')} sizes={quick ? '100px' : SIZES.l} alt={alt} width={l.w} height={l.h} loading={first ? 'eager' : 'lazy'} decoding="async" />
    </picture>
  )
}
