import { defineHour, Still } from '../define.jsx'
import { set, useStore } from '../../core/store.js'
import { Outline } from './Outline.jsx'

// 21:50. The sun goes down, the camera stands. Then the drawing lies on the speaker, and the facts stand beside it.
// What a buyer asks first. These four are targets of a design, not results of a test, and the page says so.
const FIRST = [
  ['Battery', '20 hours', 'at half volume'],
  ['Charging', '3 hours', 'to charge, by USB-C'],
  ['Connection', 'Bluetooth', 'two Fields play as a pair'],
  ['Water', 'IP67', 'designed for dust and water'],
]
const SPEAKER = [
  ['Body', 'One billet of anodised aluminium. About 4,000 holes of 0.8 mm.'],
  ['Sound', 'One driver fires up into a cone. Two passive radiators carry the low end.'],
  ['Foot', 'Channels let rain run out. The charging port is under a flap.'],
]
const AFTER = [
  ['Delivery', 'Two working days, free.'],
  ['Returns', '30 days, free, also after a storm.'],
  ['Warranty', 'Five years, salt and frost too.'],
  ['Repair', 'Ten years. You swap a worn loop at home.'],
  ['Care', 'Rinse it after a stormy week. Balm the leather twice a year.'],
]
const tied = (t) => t.replace(/ (\S+)$/, '\u00a0$1')       // no word alone on the last line
const TARGETS = <p className="note"><span className="wide">Design targets</span><span className="slim">Targets</span> of a concept, not test results.</p>
const Facts = ({ id, title, note, list, children }) => (
  <section className="facts" data-group={id}>
    <h3>{title}</h3>
    <dl>{list.map(([a, b]) => <div key={a}><dt>{a}</dt><dd>{tied(b)}</dd></div>)}{children}</dl>
    {typeof note === 'string' ? <p className="note">{note}</p> : note}
  </section>
)

const View = () => {
  const inches = useStore('inches'), group = useStore('facts')
  return (
    <>
      <div className="scene cover">
        <div className="cam cover"><Still name="dusk2" className="cover" alt="The speaker at dusk on its rock, the last light over the sea behind it." /></div>
        <canvas className="cover" aria-hidden="true" />
      </div>
      <div className="veil cover" aria-hidden="true" />
      <div className="paper cover"><div className="frame">
        <div className="plate">
          <canvas className="holes" aria-hidden="true" />
          <Outline role="img" aria-label={`Drawing of the speaker from the side: ${inches ? '7.2 inches tall, 4.3 inches across' : '182 millimetres tall, 108 millimetres across'}.`}>
            <path className="dim" d="M1011 428H1292.5M1011 416V540M1292.5 416v124" /><path className="dim up" d="M960 469V962M948 469h84M948 962h36" />
          </Outline>
          <span className="tag tall num">{inches ? '7.2 in' : '182 mm'}</span>
          <span className="tag across num">{inches ? '4.3 in' : '108 mm'}</span>
          <div className="tag heavy"><span className="num">{inches ? '4.2 lb' : '1.9 kg'}</span>
            <button className="text units" type="button" aria-label={inches ? 'Show metric' : 'Show inches'} onClick={() => set({ inches: !inches })}>{inches ? 'Metric' : 'Inches'}</button></div>
        </div>
      </div></div>
      <div className="sheetpage words">
        <h2 className="sr">Field, in detail</h2>
        <fieldset className="kind"><legend className="sr">Show</legend>
          {[['speaker', 'In use'], ['body', 'The speaker'], ['after', 'After you buy']].map(([v, t]) => <label key={v}><input type="radio" name="facts" value={v} checked={group === v} onChange={() => set({ facts: v })} />{t}</label>)}
        </fieldset>
        <div className="pages" data-group={group}>
          <section className="facts asked" data-group="speaker">
            <h3>In use</h3>
            <dl>{FIRST.map(([q, big, small]) => <div key={q}><dt className="sr">{q}</dt><dd><b className="num">{big}</b> <span>{small}</span></dd></div>)}</dl>
            {TARGETS}
          </section>
          <Facts id="body" title="The speaker" list={SPEAKER} note={TARGETS}><div className="size"><dt>Size</dt><dd>{inches ? '7.2 in tall, 4.3 in across, 4.2 lb.' : '182 mm tall, 108 mm across, 1.9 kg.'}</dd></div></Facts>
          <Facts id="after" title="After you buy" list={AFTER} note="Sample terms of a design concept." />
        </div>
      </div>
    </>
  )
}

export default defineHour({
  id: 'details', at: 21.8333, name: 'Details', tone: 'night', ink: 'light', under: .88, length: 1.4, by: 'light', way: 0.6, land: 0.4, calm: [[.24, .79]], pictures: ['dusk2'], View,
  warm: () => import('../../core/sea.js').then((m) => m.warm()), live: () => import('./live.js'),
})
