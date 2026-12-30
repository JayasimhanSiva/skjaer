// Does the camera move, or does the page stand in finished stills? The answer is data-motion on <html>, "full" or "less", set in index.html before the first picture is painted.
// It is changed here and nowhere else. The store carries a copy for React and for whoever has to do something when it changes: on('motion', ...).
import { set } from './store.js'

const KEY = 'skjaer-motion', html = globalThis.document?.documentElement
const asked = () => /^(full|less)$/.test(new URLSearchParams(location.search).get('motion'))
const offer = () => { html.dataset.offered = '' }
const turn = (to) => {
  if (html.dataset.motion === to) return
  html.dataset.motion = to
  offer()                                                  // the offer in the first hour stays where it is for this visit: nothing shifts when it is pressed
  set({ motion: to })
}
/** The visitor has chosen. It is remembered on this device. The word in the address has done its work and leaves it, or it would win against the choice at the next visit. */
export const letMove = (yes) => {
  const to = yes ? 'full' : 'less'
  try { localStorage.setItem(KEY, to) } catch { /* no storage: it holds until the page is left */ }
  if (asked()) { const u = new URL(location.href); u.searchParams.delete('motion'); history.replaceState(history.state, '', u) }
  turn(to)
}
/** The device asks for less movement while the page is open: the first hour offers to stop the camera. It is not stopped in the middle of a visit by itself. */
export const startMotion = () => {
  const device = matchMedia('(prefers-reduced-motion: reduce)')
  device.addEventListener('change', () => { if (device.matches) offer() })
}
