// The keys that scroll go through the same spring as the wheel. Chrome's own way covers a window in 0.16 s, up to 68 px a picture, and a flight of the camera flashes past (25 December).
import { get } from './store.js'

const PAGE = 0.875, SOFT = 7                             // a page is that share of the window, as in the browser; the spring for it: there after about a second, softly at both ends
const STEP = 80, HOLD = 170, PACE = 900, EVEN = 14       // a tap on an arrow, px; after so many ms it counts as held and runs evenly, px a second
/** Where a key belongs to the thing that has the focus, it does there what it always does. */
const THEIRS = 'a[href],button,input,select,textarea,summary,[contenteditable],[role=slider],[role=dialog],[role=radio],[tabindex]:not([tabindex="-1"])'

/** lenis(): the one that turns the wheel now, or null. run(): wakes the engine. jump(end): to the first or the last place of the page, with the Menu's fade. Gives a function for every picture of the engine: how long it took, in s. */
export function keys({ lenis, run, jump }) {
  let held = 0, since = 0, now = null
  const free = () => { held = 0; now = null }
  const by = (px, soft) => { const l = lenis(); l.key = soft; const from = l.isScrolling === 'smooth' ? l.targetScroll : l.animatedScroll; l.scrollTo(from + px, { programmatic: false, lerp: 1 }); run() }
  addEventListener('keydown', (e) => {
    const l = lenis(), t = e.target
    if (!l || e.defaultPrevented || e.ctrlKey || e.altKey || e.metaKey || get('cover') || get('panel') !== 'choose' || (t !== document.body && t.closest?.(THEIRS))) return
    const page = innerHeight * PAGE, px = { ' ': e.shiftKey ? -page : page, PageDown: page, PageUp: -page, ArrowDown: STEP, ArrowUp: -STEP }[e.key], end = { Home: 0, End: 1 }[e.key]
    if ((px === undefined && end === undefined) || (e.shiftKey && e.key !== ' ')) return
    e.preventDefault(); e.ours = true
    if (end !== undefined) { free(); if (!e.repeat) jump(end); return }
    if (Math.abs(px) === STEP) { if (now !== e.key) { now = e.key; held = Math.sign(px); since = performance.now(); by(px, EVEN) } return }      // the beat of the repeat does not count: from HOLD on the engine carries it
    // a page key that is held goes on, but never further ahead than two windows
    if (!e.repeat || Math.abs(l.targetScroll - l.animatedScroll) < innerHeight * 1.2) by(px, SOFT)
  })
  addEventListener('keyup', (e) => { if (e.key === now) free() }); addEventListener('blur', free); document.addEventListener('visibilitychange', free)
  for (const e of ['wheel', 'pointerdown', 'touchstart']) addEventListener(e, free, { passive: true })
  return (dt) => {
    if (!held) return false
    if (performance.now() - since > HOLD) by(held * PACE * dt, EVEN)
    return true
  }
}
