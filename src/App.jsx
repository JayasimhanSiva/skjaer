import { useEffect } from 'react'
import { HOURS } from './hours/index.js'
import { Hour } from './hours/define.jsx'
import { Top } from './ui/Top.jsx'

export default function App({ onReady }) {
  useEffect(() => { onReady?.() }, [onReady])
  return (
    <>
      <a className="skip" href="#colours">Skip to buying</a>
      <Top />
      <main>{HOURS.map((h, i) => <Hour key={h.id} def={h} first={!i} last={i === HOURS.length - 1} next={HOURS[i + 1]} />)}</main>
    </>
  )
}
