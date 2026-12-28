import { defineHour } from '../define.jsx'
import { Plate } from '../year/Plate.jsx'

// 10:40. The camera has gone straight up from the crown. Salt lies on the rock; sound moves it into rings. The same rock,
// the same frame and the same stones as The year at noon, only without sun.
const Rings = ({ all }) => (
  <svg viewBox="-16 -16 32 32" aria-hidden="true"><circle className="dot" r="3.6" />{[8, 12, 15.2].map((r) => (all ? <circle key={r} r={r} /> : <path key={r} d={`M0 ${-r}A${r} ${r} 0 0 0 0 ${r}`} />))}</svg>
)
const View = ({ first }) => (
  <>
    <div className="ground"><Plate name="round" first={first} alt="The speaker from straight above in soft light, on rock with lichen." /></div>
    <div className="dusky" aria-hidden="true" />
    <canvas className="cover" aria-hidden="true" />
    <div className="every words">
      <h2 data-feel=".5"><span>It plays </span><span>to every </span><span>side.</span></h2>
      <p>Salt on the rock gathers in rings around the speaker. An illustration.</p>
    </div>
    <div className="faces words" aria-hidden="true"><svg viewBox="-70 -70 140 140"><path d="M-37.3-49.5A62 62 0 0 0-37.3 49.5" /></svg><span>Front</span></div>
    <button className="dial words" type="button" role="slider" aria-label="Volume" aria-valuemin="0" aria-valuemax="100" aria-valuenow="40" aria-valuetext="40 of 100">
      <svg viewBox="-54 -54 108 108" aria-hidden="true"><circle className="bed" r="45" pathLength="100" /><circle className="arc" r="45" pathLength="100" /></svg>
      <span className="num">40</span>
    </button>
    <fieldset className="kind compare words"><legend className="sr">Show the salt around</legend>
      <label data-feel=".6"><input type="radio" name="kind" value="field" defaultChecked /><Rings all />SKJÆR Field</label>
      <label data-feel=".6"><input type="radio" name="kind" value="most" /><Rings />A speaker that faces one way</label>
    </fieldset>
  </>
)

export default defineHour({
  id: 'round', at: 10.6667, name: 'All round', tone: 'midday', ink: 'light', bare: 'dark', length: 1.0, film: 'flow_2', way: 1.2, land: 0.42, calm: [[.1, .66]], pictures: ['round'], View,
  warm: () => import('./salt.js').then((m) => m.warm()), live: () => import('./live.js'),
})
