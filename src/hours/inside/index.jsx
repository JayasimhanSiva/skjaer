import { defineHour, Still, cover } from '../define.jsx'
import { entry, geo, smallest, srcset } from '../../core/pictures.js'
import { PARTS } from './parts.js'

// 14:10. The speaker on its rock. You come closer, an edge passes over it, and the near half is gone: what you hear is standing there, every part
// in its place. The edge can be taken in the hand. Then it comes back, the speaker is whole again, and it begins to rain.
const box = (o) => { const b = geo('inside', o).box; return { [`--x-${o}`]: b[0], [`--y-${o}`]: b[1], [`--w-${o}`]: +(b[2] - b[0]).toFixed(4), [`--h-${o}`]: +(b[3] - b[1]).toFixed(4) } }
const near = (o, zoom) => cover(entry('inside', o), zoom * (geo('inside', o).box[2] - geo('inside', o).box[0]), o)
const Near = ({ name }) => <picture><source media="(max-width: 760px) and (max-aspect-ratio: 1/1)" srcSet={srcset(name)} sizes={near('p', 1.4)} /><img src={smallest(name)} srcSet={srcset(name)} sizes={near('l', 1.85)} alt="" loading="lazy" decoding="async" /></picture>

const View = () => (
  <>
    <div className="scene"><Still name="inside" className="cover" alt="The speaker on the rock in the afternoon." /></div>
    <canvas className="cover" aria-hidden="true" />
    <div className="scene" aria-hidden="true">
      <div className="frame"><div className="spot">
        <Near name="inside_whole" />
        <div className="gone"><div><Near name="inside_cut" /></div></div>
      </div></div>
    </div>
    <div className="mist" />
    <h2 className="words half">Cut in half, <span>for once.</span></h2>
    <ul className="words inner">
      {PARTS.map((p) => <li key={p.f} className={p.side}><i className="ln" /><i className="ln in" /><b /><div><h3>{p.name}</h3><p>{p.fact}</p></div></li>)}
    </ul>
    <div className="reach" aria-hidden="true"><i className="ln v" /><i className="ln h" /><i className="ln in h" /><b /></div>
    <div className="words blade">
      <input type="range" min="0" max="100" step="5" defaultValue="100" aria-label="Cut the speaker open" aria-valuetext="open" />
      <i /><span aria-hidden="true"><svg viewBox="0 0 44 16" width="44" height="16"><path d="M10 3 5 8l5 5M34 3l5 5-5 5" fill="none" stroke="currentColor" strokeWidth="1.5" /></svg></span>
    </div>
    <div className="grab" />
  </>
)

export default defineHour({
  id: 'inside', at: 14.1667, name: 'Inside', tone: 'midday', under: { l: [.1, .1, .1], p: [.1, .75, .1] }, length: 1.7, film: 'flow_3', way: 1.6, land: 0.7,
  vars: { '--ar-l': +(entry('inside', 'l').w / entry('inside', 'l').h).toFixed(4), '--ar-p': +(entry('inside', 'p').w / entry('inside', 'p').h).toFixed(4), ...box('l'), ...box('p') },
  calm: { l: [[.7, .76]], p: [[.34, .74]] }, pictures: ['inside', 'inside_whole', 'inside_cut', 'inside_water'], View, warm: () => import('../../core/sea.js').then((m) => m.warm()), live: () => import('./live.js'),
})
