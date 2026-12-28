// Everything that moves: the clock, the day, the header and the small things. Loaded beside the page, not in front of it.
import gsap from 'gsap'
import { HOURS } from './hours/index.js'
import { startClock, useTicker } from './core/clock.js'
import { startMotion } from './core/motion.js'
import { greetFirst, startDay } from './core/day.js'
import { startFeel, startTips } from './ui/feel.js'
import { startTop } from './ui/top.js'
import { startDress } from './ui/dress.js'

export async function start(breathe) {
  useTicker(gsap); startClock(); startMotion()
  await startDay(HOURS)
  await breathe()
  startTop()
  await breathe()
  startFeel(); startTips(); startDress()
  // what the first scroll draws is drawn once before the page calls itself ready, but nobody waits longer than this for it
  await Promise.race([greetFirst(), new Promise((r) => setTimeout(r, 600))])
}
