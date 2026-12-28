import { useEffect, useRef, useState } from 'react'
import { roll } from './feel.js'

/** Digits engraved on drums: only those that change turn, up for more and down for less. */
export function Rolling({ text }) {
  const ref = useRef(null), [first] = useState(String(text))
  useEffect(() => { roll(ref.current, String(text)) }, [text])
  return <span className="rolling" ref={ref} dangerouslySetInnerHTML={{ __html: first }} suppressHydrationWarning />
}
