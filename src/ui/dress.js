// The browser belongs to the hour as well: its bar takes the colour of the sky, the tab icon shows the sun where it stands.
import { tried } from '../core/env.js'
import { get, on } from '../core/store.js'
export function startDress() {
  const make = (q, tag, props) => document.querySelector(q) ?? document.head.appendChild(Object.assign(document.createElement(tag), props))
  const meta = make('meta[name=theme-color]', 'meta', { name: 'theme-color' }), icon = make('link[rel=icon]', 'link', { rel: 'icon' })
  const wear = () => {
    const cs = getComputedStyle(document.body), v = (n) => cs.getPropertyValue(n).trim(), h = get('time'), top = v('--top')
    meta.content = top
    document.documentElement.style.scrollbarColor = `color-mix(in srgb,${v('--on')} 45%,${v('--ground')}) ${v('--ground')}`
    const night = h >= 21, k = Math.min(1, Math.max(0, (h - 5) / 16)), x = night ? 22 : 7 + k * 18, y = night ? 11 : 21 - Math.sin(k * Math.PI) * 12
    icon.type = 'image/svg+xml'
    icon.href = 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="3" fill="${top}"/><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${night ? 2.4 : 5.5}" fill="${v('--lamp')}"/><path d="M0 21h32v8a3 3 0 0 1-3 3H3a3 3 0 0 1-3-3z" fill="${v('--ground')}"/></svg>`)
  }
  let t = 0
  // s412, a trial, off unless the address asks for it (?try=calmdress): tab icon and scroll bar change when the page has rested for .4 s, not under the hand
  const RESTS = tried('calmdress'); let ran = -1e9; if (RESTS) addEventListener('scroll', () => { ran = performance.now() }, { passive: true })
  const rested = () => { if (performance.now() - ran < 400) t = setTimeout(rested, 120); else wear() }
  const later = () => { clearTimeout(t); t = setTimeout(RESTS ? rested : wear, 180) }
  on(['hour', 'noon'], later); later()
}
