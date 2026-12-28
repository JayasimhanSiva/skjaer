import { cover, defineHour } from '../define.jsx'
import { entry, srcset, smallest } from '../../core/pictures.js'
import { PHONE } from '../../core/env.js'
import { letMove } from '../../core/motion.js'
import { useStore } from '../../core/store.js'

// 05:48. The camera has not moved all day, so yesterday, last night and this morning stand side by side in one frame.
// This morning is now: first sun runs down the speaker. Point at another hour and it opens until it holds the speaker.

/** For a visitor whose device asks for less movement: the page stands in finished stills, and here it offers what it leaves out. Everybody else never sees the line (.offer, style.css). */
const Offer = () => {
  const full = useStore('motion') === 'full'
  return <button className="text offer" type="button" onClick={() => letMove(!full)}><span>{full ? 'Stop the camera moves' : 'Play the camera moves'}</span></button>
}

const View = () => {
  const l = entry('day0', 'l'), p = entry('day0', 'p')
  return (
    <>
      <div className="scene cover">
        <i className="kin" style={{ '--tiny-l': `url(${l.tiny})`, '--tiny-p': `url(${p.tiny})` }} aria-hidden="true" />
        <picture className="still cover" style={{ '--tiny-l': `url(${l.tiny})`, '--tiny-p': `url(${p.tiny})` }}>
          <source media={PHONE} srcSet={srcset('day0', 'p')} sizes={cover(p, 1, 'open')} />
          <img src={smallest('day0', 'l')} srcSet={srcset('day0', 'l')} sizes={cover(l)} width={l.w} height={l.h} fetchPriority="high" decoding="async"
            alt="One rock by the sea at midday, in the evening, at night and at dawn, side by side in one picture. A dark grey speaker stands on it in the first warm sun, its left edge still in the night." />
        </picture>
        <canvas className="cover" aria-hidden="true" />
        <div className="open" aria-hidden="true" suppressHydrationWarning dangerouslySetInnerHTML={{ __html: '' }} />
        <div className="frame" aria-hidden="true" />
      </div>
      <i className="kin kin--plain" aria-hidden="true" />
      <b className="kin kin--group" style={{ '--tiny-l': `url(${l.tiny})`, '--tiny-p': `url(${p.tiny})` }} aria-hidden="true"><i /><i /></b>
      <i className="kin kin--leaf" style={{ '--tiny-l': `url(${l.tiny})`, '--tiny-p': `url(${p.tiny})` }} aria-hidden="true" />
      <div className="shade words" aria-hidden="true" />
      <h1 className="big words">Leave it <span>outside.</span></h1>
      <div className="say words">
        <p>SKJÆR Field is a 360° speaker made to live on the rocks, all year.</p>
        <div className="buyline"><span className="abreast"><a className="btn" data-feel=".4" href="#colours" data-at=".86">Buy</a><Offer /></span><span className="num">EUR 690, sample price</span></div>
      </div>
    </>
  )
}

/** Dawn's way in windows, where the camera moves. The places of all other hours follow from it (core/places.js has the calm page's). */
export const WAY = 1.65
export default defineHour({
  id: 'dawn', at: 5.8, name: 'Dawn', tone: 'dawn', length: WAY, pictures: ['dawn', 'dawn_sea'], View,
  grows: true, drift: [0, 1], towards: { l: [.64, .4529], p: [.511, .418] },      // the crown: there the camera goes next
  calm: [[0, 0]], live: () => import('./live.js'),
})
