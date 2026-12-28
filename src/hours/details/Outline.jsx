import { entry } from '../../core/pictures.js'
import { LINES } from './lines.js'
import { FRAME } from './frame.js'

/** The speaker as lines, exactly on the photographs of the wide camera. Details draws it over the dusk, Night comes up inside it. */
export const Outline = ({ children, ...rest }) => (
  <svg className="outline" viewBox="0 0 1800 1050" preserveAspectRatio="none" {...rest}>
    <g>{Object.entries(LINES).map(([k, d]) => <path key={k} d={d} />)}</g>
    {children}
  </svg>
)

/** Lays a photograph under the lines, by where its speaker stands (geo in the table). --q: how much larger than the drawing's frame it is, --x, --y: where it starts, in shares of that frame. */
export const under = (name) => Object.fromEntries(['l', 'p'].flatMap((o) => {
  const f = FRAME[o], g = entry(name, o).geo, q = (f.x1 - f.x0) / (g.x1 - g.x0), n = (v) => +v.toFixed(5)
  return [[`--q${o}`, n(q)], [`--x${o}`, n((f.x0 + f.x1) / 2 - ((g.x0 + g.x1) / 2) * q)], [`--y${o}`, n(f.base - g.base * q)]]
}))
/** The wide photograph of the same place, laid under the upright lines in the same way: it goes on where the upright one ends at the sides.
 *  --qw --qh: its size, --xw --yw: where it starts, in shares of the upright frame. */
export const beyond = (name) => {
  const f = FRAME.p, e = entry(name, 'l'), g = e.geo, q = (f.x1 - f.x0) / (g.x1 - g.x0), h = (q * f.ar * e.h) / e.w, n = (v) => +v.toFixed(5)
  return { '--qw': n(q), '--qh': n(h), '--xw': n((f.x0 + f.x1) / 2 - ((g.x0 + g.x1) / 2) * q), '--yw': n(f.base - g.base * h) }
}
/** How much larger than the window the photograph is, so that the browser takes a file that is large enough. */
export const near = (name) => 1.32 * under(name)['--ql']
