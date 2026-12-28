import { defineHour } from '../define.jsx'
import { first } from './files.js'
import { Plate } from './Plate.jsx'
import { tried } from '../../core/env.js'

// 12:00. The sun comes out over All round. The number lies in the shadow it throws. The names of the months run; the hour stays noon.
// June to December, and home again a little faster. The light on the rock goes and comes slowly (season.js).
const MONTHS = ['June', 'July', 'August', 'September', 'October', 'November', 'December']
const View = ({ first: now }) => (
  <>
    <Plate name="year_still" quick first={now} alt="The speaker from straight above in the midday sun. Its shadow falls to one side on the rock." />
    <canvas className="cover" aria-hidden="true" />
    <div className="every words"><h2 data-feel=".5"><span>{'It\u00a0stays out\u00a0all year.'}</span><span className="june" aria-hidden="true">June again.</span></h2></div>
    <p className="words noon"><span className="noon__len"><span className="noon__n">15</span> <span className="noon__u">cm</span></span> <span className="noon__of"><span>of shadow </span><span>at noon on </span><span className="noon__day">21 June</span></span></p>
    <p className="words tall" aria-hidden="true"><span>Longer <i>than you</i> <i>are tall.</i></span></p>
    <div className="words months">
      <ol aria-hidden="true">{MONTHS.map((m, i) => <li key={m} data-m={m} data-s={m.slice(0, 3)} className={i ? undefined : 'is-now'}><span><span>{m.slice(0, 3)}</span><span>{m.slice(3)}</span></span></li>)}</ol>
      <input type="range" min="6" max="18" step="0.01" defaultValue="6" aria-label="Month, always at noon" aria-valuetext="21 June, noon shadow 15 centimetres" />
    </div>
  </>
)

export default defineHour({
  id: 'year', at: 12, name: 'The year', tone: 'midday', length: 2.8, by: 'light', way: 0.4, hold: true, land: 0.04, ink: 'dark', under: { l: [.65, .4, .3], p: [.6, .6, .6] },
  pictures: first, View, warm: async () => { if (tried('year')) (await import('./stacks.js')).stacks(document.getElementById('year').firstElementChild); return (await import('./light.js')).warm() }, live: () => import('./live.js'),
})
