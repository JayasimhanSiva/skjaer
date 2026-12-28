import { useDeferredValue, useRef } from 'react'
import { flushSync } from 'react-dom'
import { defineHour, Still } from '../define.jsx'
import { FINISHES, PRICE, set, useStore } from '../../core/store.js'
import { Due } from './Due.jsx'
import { srcset, smallest } from '../../core/pictures.js'
import { SCREENS } from './times.js'
import { beyond } from './frame.js'
import { env } from '../../core/env.js'
import { Rolling } from '../../ui/Rolling.jsx'

// 19:36. The camera rests near the speaker, in Granite. Another finish is chosen by its name, and the light changes with it; the next scroll brings the evening back (live.js).
// Then the camera draws back to the whole evening: the finish is the headline, the order is one sentence, and the bag is the same place with other words.
const WORDS = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine']
export const eur = (n) => 'EUR ' + String(n).replace(/\B(?=(\d{3})+$)/g, ',')
const FINE = 'Sample price and date of a design concept.'

/** Other words in the same place. They are there at once and the focus with them; the eye gets a short fade from CSS. */
export function show(panel) {
  flushSync(() => set({ panel }))
  if (panel !== 'choose') focusTitle()
}
const focusTitle = () => document.getElementById('bag-title')?.focus({ preventScroll: true })

const Stepper = ({ n, min, onStep }) => (
  <div className="qty" role="group" aria-label="Quantity">
    <button type="button" aria-label="One fewer" disabled={n <= min} onClick={() => onStep(-1)}>&minus;</button>
    <output className="num"><Rolling text={n} /></output>
    <button type="button" aria-label="One more" disabled={n >= 9} onClick={() => onStep(1)}>+</button>
  </div>
)

/** The chosen speaker as a small picture: the evening behind the order always shows Granite. */
const Mini = ({ fin }) => <img key={fin} className="mini" src={smallest('mini_' + fin, 'l')} srcSet={srcset('mini_' + fin, 'l')} sizes="110px" width="900" height="1200" alt={`SKJÆR Field in ${FINISHES[fin].name}, ${FINISHES[fin].note}.`} />

function Choose() {
  const fin = useDeferredValue(useStore('finish'))        // unseen while a name is chosen beside the speaker: it may come a frame or two later, in small parts
  const qty = useStore('qty'), f = FINISHES[fin]
  return (
    <div className="order">
      <div className="what"><Mini fin={fin} /><p className="line" data-feel=".5">{qty === 1 ? 'One Field' : `${WORDS[qty]} Fields`} in {f.name}. <span className="num"><Rolling text={eur(PRICE * qty)} /></span>. <span className="due">Arrives <Due />.</span></p></div>
      <div className="act">
        <Stepper n={qty} min={1} onStep={(d) => set({ qty: qty + d })} />
        <button className="btn add" data-feel=".4" type="button" data-add="">Add to bag</button>
      </div>
      <p className="fine">{FINE}</p>
    </div>
  )
}
function Bag() {
  const bag = useStore('bag')
  if (!bag) {
    return (
      <div className="order">
        <p className="line">Your bag is empty.</p>
        <div className="act"><button className="btn" type="button" onClick={() => show('choose')}>Choose a finish</button></div>
      </div>
    )
  }
  const step = (d) => { const qty = bag.qty + d; set({ bag: qty ? { ...bag, qty } : null }) }
  return (
    <div className="order">
      <div className="what"><Mini fin={bag.finish} /><p className="line" data-feel=".5"><span className="num"><Rolling text={eur(PRICE * bag.qty)} /></span> with delivery, <span className="due">at your door <Due />.</span></p></div>
      <div className="act">
        <Stepper n={bag.qty} min={0} onStep={step} />
        <button className="btn" type="button" onClick={() => show('checkout')}>Check out</button>
        <button className="text" type="button" onClick={() => show('choose')}>Change finish</button>
      </div>
      <p className="fine">{FINE}</p>
    </div>
  )
}
const Checkout = () => (
  <div className="order">
    <p className="line">SKJÆR is a design concept, so the order stops here. Nothing was charged and nothing was stored.</p>
    <div className="act"><button className="btn" type="button" onClick={() => show('bag')}>Back to the bag</button></div>
  </div>
)

/** The name in both weights in one place. The one gives way to the other by opacity: a weight that runs through all its steps has every letter drawn anew at each of them. */
const Weights = ({ children }) => <><span className="thin">{children}</span><span className="bold" aria-hidden="true">{children}</span></>

function Title() {
  const panel = useStore('panel'), bag = useStore('bag')
  const text = panel === 'checkout' ? 'Not for sale.' : bag ? `${bag.qty} in ${FINISHES[bag.finish].name}.` : 'Nothing yet.'
  return <h2 className="big name" id="bag-title" tabIndex={-1}>{text}</h2>
}
function Names() {
  const fin = useStore('finish')
  return (
    <>
      <h2 className="sr">Buy SKJÆR Field</h2>
      <fieldset className="fin big name"><legend className="sr">Finish</legend>
        {Object.entries(FINISHES).map(([id, f]) => (
          <label key={id} data-feel=".7" data-fin={id}>
            <input type="radio" name="finish" value={id} checked={fin === id} onChange={() => set({ finish: id })} /><Weights>{f.name}</Weights>
          </label>
        ))}
      </fieldset>
    </>
  )
}
/** Wide: two names on either side of the speaker, the price under the one that is seen, and the kept one says so itself. Narrow: a row over the speaker and one line for all.
    Beside the speaker while the camera is near. The one that is seen is full, the others are quiet; one whose picture is still on its way says so with a line that runs under it. */
function Near() {
  const shown = useStore((s) => s.shown ?? 'granite'), waits = useStore((s) => s.waits ?? null), fin = useStore('finish'), kept = shown === 'granite' && shown !== fin && !waits, name = useRef('')
  if (kept) name.current = FINISHES[fin].name                // the words fade out with the name they had
  return (
    <>
      <fieldset className="big"><legend className="sr">Finish, each in its own light</legend>
        {Object.entries(FINISHES).map(([id, f]) => (
          <label key={id} data-feel=".5" data-fin={id} data-wait={waits === id ? '' : undefined}>
            <input type="radio" name="near" value={id} checked={(waits ?? shown) === id} aria-busy={waits === id || undefined} onChange={() => {}} /><i aria-hidden="true"><img src={smallest('dot_' + id, 'l')} width="144" height="144" alt="" loading="lazy" /></i><b><Weights>{f.name}</Weights></b>
            <small className={(waits ?? shown) === id ? 'ask on' : 'ask'} aria-hidden="true">{eur(PRICE)}, <span>sample price</span></small><small className={kept && fin === id ? 'on' : undefined} aria-hidden="true">Kept for <span>your order</span></small>
          </label>
        ))}
      </fieldset>
      <p><span className="price">{eur(PRICE)}, sample price. </span><span className={kept ? 'kept on' : 'kept'} aria-hidden={!kept}>{name.current && `${name.current} is kept for your order.`}</span></p>
    </>
  )
}
const View = () => {
  const panel = useStore('panel')
  return (
    <>
      <div className="scene cover">
        <div className="cam cover"><Still name="metal_granite" className="cover" alt="The speaker on the rock in low evening sun, its shadow falling towards you." /></div>
        <canvas className="cover" aria-hidden="true" />
      </div>
      <div className="words"><div className="near-by off"><Near /></div></div>
      <div className="shade words" aria-hidden="true" />
      <div className="words evening off">
        {panel === 'choose' ? <Names /> : <Title />}
        {panel === 'choose' ? <Choose /> : panel === 'bag' ? <Bag /> : <Checkout />}
      </div>
      <p className="sr" aria-live="polite" data-say="" />
    </>
  )
}

export default defineHour({
  id: 'colours', at: 19.6, name: 'Colours', tone: 'evening', ink: 'dark', length: SCREENS, film: 'flow_5', dusk: ['flow_5_light', 0.5], way: 3, nook: true, hold: true, land: 0.2, tab: [['.near-by', 0.2, 0.1, 0.26], ['.evening', 0.86, 0.77, 1]], settle: 0.25, calm: [[.1, .26], [.77, 1]],
  beyond: (w, h) => beyond(w / h, env.phone), pictures: ['metal_granite'], View, warm: () => import('./metal.js').then((m) => m.warm()), live: () => import('./live.js'),
})
