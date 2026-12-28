// One small store. React reads it with useStore, the scenes with get/on. No other shared state exists.
import { useSyncExternalStore } from 'react'

export const FINISHES = {
  granite: { name: 'Granite', note: 'dark grey' },
  lichen: { name: 'Lichen', note: 'pale sage' },
  salt: { name: 'Salt', note: 'off-white' },
  kelp: { name: 'Kelp', note: 'deep olive-brown' },
}
export const PRICE = 690

const moves = () => { try { return sessionStorage.getItem('skjaer-sea') !== 'still' } catch { return true } }
const first = {
  volume: 0.4,          // 0..1, turned in Volume and in All round, heard by every scene that shows sound
  playing: true,        // the glass is tapped to play or pause; at rest the water on it is still
  finish: 'granite',    // chosen finish
  peek: null,           // finish under the pointer; scenes show peek ?? finish
  qty: 1,
  bag: null,            // { finish, qty }
  panel: 'choose',      // choose | bag | checkout, the words standing in Colours
  noon: false,          // "See it at midday" is on
  month: 6,             // 6..12, The year. June = 6
  lamp: true,           // the light at night
  inches: false,
  facts: 'speaker',     // speaker | body | after, the page of facts open in Details on small screens
  sea: moves(),         // the sea goes on by itself; false: the visitor has stilled it, for this visit
  motion: globalThis.document?.documentElement.dataset.motion ?? 'less', // full | less: a copy of data-motion on <html> (core/motion.js)
  risen: false,         // the sunrise has played on this visit
  hour: 'dawn',         // id of the hour that fills the screen
  time: 5.8,            // the time of day the light shows, in hours
  cover: null,          // the inks of the header while the menu is open; null: the one of the hour
  far: false,           // a move is on the screen: the header has its stronger inks, one for the wordmark and one for the other words (core/head.js)
  ink: 'dark dark dark',  // the wordmark, Buy, Menu: dark | light each
}
/** What the HTML was written with. React takes the page over with these and only then with the visitor's own, or it would throw the page away and build it anew. */
const written = { ...first, sea: true, motion: 'less' }
let state = first
const subs = new Set()

export const get = (k) => (k ? state[k] : state)
export function set(patch) {
  let changed = null
  for (const k in patch) if (!Object.is(state[k], patch[k])) (changed ??= {})[k] = patch[k]
  if (!changed) return
  const old = state
  state = { ...state, ...changed }
  for (const f of [...subs]) f(state, old)
}
/** on('volume', (value, old) => ...) or on(['finish', 'peek'], (state, old) => ...). Returns a function that stops it. */
export function on(keys, f) {
  const one = typeof keys === 'string', list = one ? [keys] : keys
  const g = (s, o) => { if (list.some((k) => !Object.is(s[k], o[k]))) one ? f(s[keys], o[keys]) : f(s, o) }
  subs.add(g)
  return () => subs.delete(g)
}
const sub = (f) => { subs.add(f); return () => subs.delete(f) }
/** useStore('volume') or useStore((s) => s.bag?.qty ?? 0). The selector must return a plain value or a stored object. */
export const useStore = (pick) => {
  const f = typeof pick === 'string' ? (s) => s[pick] : pick
  return useSyncExternalStore(sub, () => f(state), () => f(written))
}
