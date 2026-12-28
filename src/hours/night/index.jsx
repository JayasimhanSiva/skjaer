import { useCallback, useEffect, useRef, useState } from 'react'
import { defineHour, Still } from '../define.jsx'
import { set, useStore } from '../../core/store.js'
import { Credits } from './Credits.jsx'

// 00:00. The camera has not moved since the evening. Moonlight, and one small lamp on the crown. It can be put out, and the speaker is still there.
const View = () => {
  const lamp = useStore('lamp'), here = useStore((s) => s.hour === 'night')
  const [credits, setCredits] = useState(false), link = useRef(null), back = useRef(false)
  const close = useCallback(() => { back.current = true; setCredits(false) }, [])
  useEffect(() => { if (!here) setCredits(false) }, [here])
  useEffect(() => { if (!credits && back.current) { back.current = false; link.current?.focus({ preventScroll: true }) } }, [credits])
  return (
    <>
      <div className="scene cover">
        <div className="cam cover"><Still name="night2" className="cover" alt="The speaker on its rock at night, in the same place as before. Moonlight draws its right edge, a small lamp glows on its crown." /></div>
        <canvas className="cover" aria-hidden="true" />
      </div>
      <div className="frame" aria-hidden="true"><div className="plate" data-lamp="" /></div>
      <div className={`bye words${credits ? ' is-credits' : ''}`}>
        {credits ? <Credits onClose={close} /> : (
          <div className="bye__in" key="night">
            <h2 data-feel=".6">{lamp ? 'Still there.' : 'Good night.'}</h2>
            <p data-feel=".5">Nobody carried it in.</p>
            <button className="btn lamp" type="button" data-feel=".5" onClick={() => set({ lamp: !lamp })}><span className="lb">{lamp ? 'Turn it off' : 'Turn it on'}</span></button>
            <nav aria-label="More">
              <button className="link" type="button" ref={link} onClick={() => setCredits(true)}>Credits</button>
            </nav>
            <p className="fine">SKJÆR is a design concept. Nothing here is for sale.</p>
          </div>
        )}
      </div>
    </>
  )
}

export default defineHour({
  id: 'night', at: 24, name: 'Night', tone: 'night', ink: 'light', length: 0.9, by: 'light', way: 0.6, land: 1, pictures: ['night2'], View,
  warm: () => import('../../core/sea.js').then((m) => m.warm()), live: () => import('./live.js'),
})
