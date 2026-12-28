// The page moves only while somebody is with it. About four seconds after the last touch everything has settled and no frame is asked for until the next one.
// One exception: a sea. While an hour with water is on screen it goes on, at every picture the screen can show, and comes to rest after a minute without any
// input. It never goes on in a hidden tab, with reduced motion or with save-data, and "Stop the sea" in the menu stops it for the whole visit.
import { env } from './env.js'
import { get, on as heard } from './store.js'
import { pace } from './time.js'

const HOLD = 1400, FADE = 2400, NAP = 700
const MINUTE = 60000, EBB = 4000      // the sea without input: how long it goes on, how slowly it comes to rest
const all = new Map(), tide = { time: 0, speed: 1 }, own = { time: 0, speed: 1 }
const time = pace()
let held = false, on = false, last = 0, nap = 0, alone = false, frame = 0, ticker = null      // alone: only the sea moves

/** GSAP's own ticker is put to sleep with the page. Called once, when GSAP is there. */
export const useTicker = (gsap) => { ticker = gsap }

const next = () => { frame = requestAnimationFrame(loop) }
/** The menu covers the page: nothing behind it is drawn. */
export const hold = (v) => { held = v; if (v) { cancelAnimationFrame(frame); frame = 0; on = false } else stir() }
export const kick = () => {
  if (document.hidden || held) return
  if (on || !all.size) return
  on = true; time.rest(); next()
}
export const stir = () => { last = performance.now(); kick() }

const ease = (c, want, dt, tau) => { c.speed += (want - c.speed) * (1 - Math.exp(-dt / tau)); if (!want && c.speed < 0.02) c.speed = 0; c.time += (dt * c.speed) / 1000 }

function loop(ms) {
  frame = 0
  const dt = time.step(ms), since = ms - last, awake = !document.hidden      // never more than two beats of the screen: after a hitch everything goes on from where it was
  const touched = env.reduced ? 0 : since < HOLD ? 1 : Math.max(0, 1 - (since - HOLD) / FADE)
  const goes = !get('sea') || env.reduced ? 0 : env.saveData ? touched : since < MINUTE ? 1 : Math.max(0, 1 - (since - MINUTE) / EBB)
  ease(own, touched, dt, 177); ease(tide, goes, dt, goes > tide.speed ? 420 : 177)      // a sea wakes softly
  let busy = false, wet = false
  for (const [f, sea] of all) {
    const c = sea ? tide : own, r = f(c.time, dt / 1000)  // null: not on screen; true: something of its own is still moving
    if (r === null) continue
    if (r || (!sea && c.speed > 0)) busy = true
    if (sea && c.speed > 0) wet = true
  }
  alone = wet && !busy && since >= HOLD
  if (awake && (busy || wet)) { next(); if (alone) sleepy() }
  else { on = false; sleepy() }
}
/** GSAP's ticker asks for 60 frames a second even when nothing is animated, so it sleeps when nobody needs it. A tween or the wheel wakes it. */
const sleepy = () => { nap ||= setTimeout(rest, NAP) }
function rest() {
  nap = 0
  if (!ticker || (on && !alone)) return                   // somebody is with the page: the loop asks again
  // an hour without movement of its own is no reason to sleep while somebody scrolls through it
  if (performance.now() - last < HOLD + NAP) return sleepy()
  if (ticker.globalTimeline.getChildren(true, true, true).some((t) => !t.paused() && t.totalProgress() < 1)) sleepy()
  else ticker.ticker.sleep()
}
/** Joins the clock. f(seconds, dt) returns null (off screen), true (still moving by itself) or nothing. sea: it is water, and goes on without input. Returns a function that leaves. */
export const join = (f, { sea = false } = {}) => { all.set(f, sea); kick(); return () => all.delete(f) }
export const running = () => on
/** For the checks: how fast the sea goes now, 0 to 1. */
export const flow = () => tide.speed

export function startClock() {
  last = performance.now()
  for (const e of ['pointermove', 'pointerdown', 'wheel', 'scroll', 'keydown', 'touchstart', 'touchmove']) addEventListener(e, stir, { passive: true })
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) return stir()
    cancelAnimationFrame(frame); frame = 0; on = false         // off at once
  })
  addEventListener('resize', stir)
  heard(['sea', 'motion'], stir)
}
