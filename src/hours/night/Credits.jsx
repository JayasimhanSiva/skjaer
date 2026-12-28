import { useEffect, useRef } from 'react'

/** Other words in the same night, like the bag in the evening. */
export function Credits({ onClose }) {
  const title = useRef(null)
  useEffect(() => {
    title.current.focus({ preventScroll: true })
    const key = (e) => { if (e.key === 'Escape') onClose() }
    document.addEventListener('keydown', key)
    return () => document.removeEventListener('keydown', key)
  }, [onClose])
  return (
    <div className="bye__in" key="credits">
      <h2 ref={title} tabIndex={-1}>Credits</h2>
      <p>Speaker, rock and sea were modelled and rendered in Blender. The rock starts from Rock043S, a surface photographed by ambientCG, CC0. The noon shadows of the year are calculated for 62° north.</p>
      <p>Set in Commissioner by Kostas Bartsokas, the wordmark in Jost by Owen Earl, both under the SIL Open Font License. The small arrow is from Phosphor Icons, MIT.</p>
      <button className="btn" type="button" onClick={onClose}>Back to the night</button>
    </div>
  )
}
