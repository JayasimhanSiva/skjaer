import { letMove } from '../core/motion.js'
import { useStore } from '../core/store.js'
import { HOURS } from '../hours/index.js'

/** Three words on the picture, no ground of their own. "Menu" stands at the very edge, so it turns into "Close" in the same place. Buy and the bag stay beside it, also in the open menu, which has no Buy of its own. */
export function Top() {
  const hour = useStore('hour'), n = useStore((s) => s.bag?.qty ?? 0), sea = useStore('sea'), full = useStore('motion') === 'full'
  // a press anywhere on it changes it; only a mouse on the word that already holds changes nothing
  const film = (e) => { if (e.nativeEvent.pointerType !== 'mouse' || !e.target.closest('.now')) letMove(!full) }
  return (
    <>
      <header className="top" data-at={hour}>
        <a className="mark strips" data-feel=".5" href="#dawn" aria-label="SKJÆR, back to the beginning">SKJÆR</a>
        <a className="word buy" data-feel=".5" href="#colours" data-at=".86">Buy</a>
        <button className={`word bag${n ? ' has' : ''}`} data-feel=".5" type="button" aria-label={`Bag, ${n} ${n === 1 ? 'item' : 'items'}`}>Bag <span className="num" data-roll="bag">0</span></button>
        <div className="aside">
          <button className="word moves" type="button" role="switch" aria-checked={full} aria-label="Camera moves" onClick={film}><span>Camera moves</span><span className={full ? 'now' : undefined}>On</span><span className={full ? undefined : 'now'}>Off</span></button>
          <button className="word sea" type="button">{sea ? 'Stop the sea' : 'Let the sea move'}</button>
        </div>
        <a className="word plain" href="#hours">Menu</a>
        <button className="word menu" data-feel=".5" type="button" aria-expanded="false" aria-controls="hours" aria-label="Menu"><span aria-hidden="true">Menu</span><span aria-hidden="true">Close</span></button>
      </header>
      <nav id="hours" className="nine" aria-label="The day">
        {/* while the menu is open the page behind it, with its own first heading, does not exist for a screen reader */}
        <h1 className="sr">The day</h1>
        {HOURS.map((h) => <a key={h.id} href={`#${h.id}`} data-id={h.id} draggable="false"><i aria-hidden="true" /><s aria-hidden="true" /><span>{h.name}</span></a>)}
        {HOURS.map((h) => <b key={h.id} aria-hidden="true">{h.name}</b>)}
      </nav>
    </>
  )
}
