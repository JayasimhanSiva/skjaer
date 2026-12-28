import { defineHour, Still } from '../define.jsx'
import { env, tried } from '../../core/env.js'

// 07:30. The real ring turns under the finger; the water on the glass shows how loud it is, and the headline gets heavier with it (loud.js).
const View = () => (
  <>
    <div className="lens cover">
      <div className="obj">
        <div className="up">
          <Still name="crown" className="base" alt="The top of the speaker from above: a frosted glass disc inside a knurled aluminium crown, with a film of water on the glass." />
          <canvas className="knurl" aria-hidden="true" />
          <canvas className="water" aria-hidden="true" />
        </div>
        <button className="glass" type="button" aria-label="Pause" />
        <button className="turn" type="button" role="slider" aria-label="Volume" aria-valuemin="0" aria-valuemax="100" aria-valuenow="40" aria-valuetext="40 of 100" />
        <svg className="level" viewBox="0 0 3600 2100" aria-hidden="true">
          <path className="bed" fill="none" stroke="#fff" strokeOpacity=".2" strokeWidth="5" />
          <path className="now" fill="none" stroke="#fff3e2" strokeWidth="9" />
          <path className="focus" fill="none" stroke="#fff" strokeWidth="7" />
        </svg>
        <canvas className="rim words" width="0" height="0" aria-hidden="true" />
        <span className="led" aria-hidden="true" />
      </div>
    </div>
    <div className="shade words" aria-hidden="true" />
    <div className="read words">
      <h2 data-feel=".6"><span className="loud">Turn it up.</span></h2>
      <span className="vol num" data-feel=".8" aria-hidden="true">4<span className="unit">0</span></span>
      <p data-feel=".5">Turn the crown. Tap the glass to play or pause.<span className="tale"> An illustration.</span></p>
    </div>
  </>
)

export default defineHour({
  id: 'volume', at: 7.5, name: 'Volume', tone: 'morning', ink: 'light', under: .75, length: 0.9, film: 'rise', carry: [.149, 'dawn'], way: 1.7, clears: env.phone && tried('crownclears') ? 0.9 : undefined, pictures: ['crown'], View,
  sun: [0.94, -0.34], scene: '.lens', drift: [0, 0.02], towards: { l: [.519, .2], p: [.519, .3] },
  warm: () => import('./water.js').then((m) => m.warm()), live: () => import('./live.js'),
})
