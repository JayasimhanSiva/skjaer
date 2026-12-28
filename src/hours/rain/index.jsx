import { defineHour, Still } from '../define.jsx'
import { pick } from '../../core/pictures.js'
import { stands, still } from './stands.js'

/** Nothing here speaks of a movement or asks for a press while the drops stand (stands.js, style.css). */
const mute = ['l', 'p'].filter(still).map((o) => ` still-${o}`).join('')

// 15:36. The camera has come so near that single drops fill the window. A beat runs through the shell and lifts them: nothing is heard here, so this is where the bass is seen.
const View = () => (
  <>
    <div className="scene cover">
      <Still name="rain_wet" className="cover" alt="The perforated aluminium shell very close, covered in round drops of rain." />
      <canvas className="cover" aria-hidden="true" />
    </div>
    <div className="shade words" aria-hidden="true" />
    <button className={`shell${mute}`} type="button" aria-label="Send a beat through the shell" />
    <div className="pour words">
      <h2 className="big">Let it rain.</h2>
      <p className={mute.trim() || undefined}><span>This is what bass looks like.</span> <span>Press the shell.</span></p>
    </div>
  </>
)

export default defineHour({
  id: 'rain', at: 15.6, name: 'Rain', tone: 'rain', ink: 'light', under: { l: [.4, .4, .5], p: [.35, .35, .35] }, length: 0.8, film: 'flow_4', dusk: ['flow_4_light', 0.3], carry: [.128], way: 2.53, clears: 0.9, says: [0.32, 0.2], land: 0.3, drift: [0, 0.02],
  pictures: () => (stands() ? ['rain_wet'] : ['rain_wet', 'rain_dry', 'rain_map']).map((n) => pick(n)), View, warm: async () => (stands() ? undefined : import('./drops.js').then((m) => m.warm())), live: () => import('./live.js'),
})
