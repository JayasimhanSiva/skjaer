import { Still } from '../../define.jsx'
import { entry } from '../../../core/pictures.js'
import { FINISHES, PRICE, useStore } from '../../../core/store.js'

// 19:36, first part. Four speakers from above in the last sun. Each shadow holds a name and is the button. The price is the same for all, so it stands once.
// One click chooses; then that shadow grows over the rock, and behind its edge the evening is already there with that speaker.
const l = entry('four', 'l').geo, p = entry('four', 'p').geo
export const View = ({ first }) => {
  const finish = useStore('finish')
  return (
    <div className="four">
      <div className="four__rock">
        <Still name="four" first={first} className="cover" alt="Four speakers from straight above in low evening sun, one in each finish. Each throws a long shadow to the left." />
        <canvas className="cover" aria-hidden="true" />
      </div>
      <div className="words">
        <div className="frame" role="group" aria-labelledby="four-ask" style={{ '--ld': l.d, '--pd': p.d }}>
          <p className="four__ask" id="four-ask" style={{ '--lx': l.spots.granite[0], '--ly': l.spots.granite[1], '--l4': l.spots.kelp[1] }}><span>Choose a finish. </span><span>EUR {PRICE}, sample price.</span></p>
          {Object.entries(FINISHES).map(([id, { name, note }]) => (
            <button key={id} type="button" className="lie" data-finish={id} aria-pressed={id === finish} style={{ '--lx': l.spots[id][0], '--ly': l.spots[id][1], '--px': p.spots[id][0], '--py': p.spots[id][1] }}>
              <span className="lie__name big">{name}</span><span className="sr">, {note}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
