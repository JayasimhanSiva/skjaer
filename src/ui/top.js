// The header: its ink, the bag, and the button of the menu.
import { get, on } from '../core/store.js'
import { go, halt } from '../core/day.js'
import { env, tried } from '../core/env.js'
import { head } from '../core/head.js'
import { crowded, look, pressed, take } from '../core/take.js'
import { answer } from '../core/early.js'
import { roll } from './feel.js'
import { part } from '../core/again.js'
import { forget } from '../core/words.js'
import { yard } from '../core/pictures.js'
import { show as words } from '../hours/colours/index.jsx'

export function startTop() {
  for (const n of ['below', 'oldshade']) if (tried(n)) document.documentElement.classList.add(n)      // Dawn's offer under Buy, and the shades behind its words, as before (hours/dawn/style.css)
  const el = document.querySelector('.top'), bag = el.querySelector('.bag')
  const parts = [['.mark'], ['.buy', '.bag'], ['.menu'], ['.aside']].map((l) => l.map((s) => el.querySelector(s)))
  // where neither ink can be read at the change itself, the word is gone for that quarter of a second (core/head.js, POOR), never while the keyboard is in the header
  const gone = (e) => { if (!env.reduced) e.animate([{ opacity: 0, offset: 0.45 }, { opacity: 0, offset: 0.55 }], 250) }
  const ink = () => { (get('cover') ?? get('ink')).split(' ').forEach((v, i) => { for (const e of parts[i]) if (e.dataset.ink !== v) { if (e.dataset.ink && !get('cover') && take.head?.dip[i]) gone(e); e.dataset.ink = v } }) }
  on(['ink', 'cover'], () => { ink(); if (!get('cover')) print(last) }); ink()
  // the page is delivered with the wordmark printed for the strips of the opening. At every other hour it has plain ink, also when the page was opened there and nothing else has changed
  const plain = (h) => { if (h !== 'dawn') { print(null); if (!tried('darkmark')) window.opening?.plain?.() } }      // without WebGL a jump left the two halves of the opening's word standing, in Dawn's ink (turn 391). ?try=darkmark: as before
  on('hour', plain); plain(get('hour'))
  addEventListener('resize', () => { box = null })
  const far = () => el.classList.toggle('far', !get('cover') && get('far'))
  on(['far', 'cover'], far); far()
  // as long as the keyboard is in the header all its words have one ink, also during a move
  const keys = () => { const v = !!el.querySelector(':focus-visible'); if (v !== head.one) { head.one = v; look() } }
  el.addEventListener('focusin', keys); el.addEventListener('focusout', () => setTimeout(keys))
  on('bag', forget)

  // the menu is fetched when the page has come to rest or when somebody comes near it, and is painted once, unseen, before it is needed
  const button = el.querySelector('.menu'); let menu = null
  const near = () => menu ??= part(() => import('./menu.js'))().then((m) => m.createMenu())
  const warm = () => near().then((m) => m.warm())
  for (const e of ['pointerenter', 'focusin']) el.addEventListener(e, warm)
  button.addEventListener('pointerdown', warm)
  // s382. The page stands from the press on, not only when the menu has been fetched. And a finger opens it when it is lifted: while a page still coasts, a tap only stops it, and the browser sends no click. ?try=menurun: as it was
  const turn = () => near().then((m) => m.toggle())
  if (tried('menurun')) button.addEventListener('click', turn)
  else {
    let down = null, tapped = -1e4
    button.addEventListener('pointerdown', (e) => { if (e.button) return; down = e.pointerType === 'mouse' ? null : { id: e.pointerId, x: e.clientX, y: e.clientY }; if (!el.classList.contains('open')) halt() })
    button.addEventListener('pointermove', (e) => { if (down && down.id === e.pointerId && Math.hypot(e.clientX - down.x, e.clientY - down.y) > 14) down = null })      // it scrolls, also when it comes back
    button.addEventListener('pointercancel', () => { down = null })
    button.addEventListener('pointerup', (e) => { const d = down; down = null; if (!d || d.id !== e.pointerId || Math.hypot(e.clientX - d.x, e.clientY - d.y) > 14) return; tapped = performance.now(); window.opening?.release?.('press'); turn() })
    button.addEventListener('click', (e) => { if (e.detail && performance.now() - tapped < 800) { tapped = -1e4; return } if (!el.classList.contains('open')) halt(); turn() })
  }
  if (!env.saveData) setTimeout(() => (window.requestIdleCallback ?? setTimeout)(async () => { if (tried('later')) while (pressed()) await new Promise((r) => setTimeout(r, 200)); while (yard.first()) await new Promise((r) => setTimeout(r, 100)); for (const t = performance.now(); crowded() && performance.now() - t < 60000;) await new Promise((r) => setTimeout(r, 400)); near().then((m) => m.warm()) }), 4000)
  // the line under its words: the browser meets it here and not under somebody's pointer
  const meet = () => { if (!env.reduced && matchMedia('(hover: hover)').matches) setTimeout(() => (window.requestIdleCallback ?? setTimeout)(() => { el.classList.add('meet'); setTimeout(() => el.classList.remove('meet'), 500) }), 1600) }
  on('motion', meet); meet()
  if (window.__day) window.__day.menu = near

  el.querySelector('.buy').addEventListener('click', (e) => {
    if (!el.classList.contains('open') || e.ctrlKey || e.metaKey || e.shiftKey) return
    e.preventDefault(); e.stopPropagation(); near().then((m) => { if (!m.buy(0.86)) go('colours', { at: 0.86 }) })
  })

  // the bag is not a place of its own: it is the evening with other words
  let back = null                                       // where the visitor was when they opened it; closing it leads there again
  on('hour', (h) => { if (h !== 'colours') back = null })
  const close = () => {
    const b = back; back = null
    const home = () => { words('choose'); (get('bag') ? bag : el.querySelector('.menu')).focus({ preventScroll: true }) }
    if (b) go(b.id, { y: b.y, focus: false, then: home }); else home()
  }
  bag.addEventListener('click', () => {
    if (el.classList.contains('open')) { const b = { id: get('hour'), y: scrollY }, o = { at: 0.86, then: () => { words('bag'); back = b } }; near().then((m) => { if (!m.buy(o.at, o.then)) go('colours', { ...o, focus: false }) }) }
    else if (get('hour') === 'colours' && !document.querySelector('.evening').matches('.off,[inert]')) { if (get('panel') === 'bag') close(); else words('bag') }
    else { const b = { id: get('hour'), y: scrollY }; go('colours', { at: 0.86, focus: false, then: () => { words('bag'); back = b } }) }
  })
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !e.defaultPrevented && get('panel') !== 'choose' && get('hour') === 'colours') close() })
  for (const b of document.querySelectorAll('a[href="#colours"]')) b.addEventListener('click', () => { if (get('panel') !== 'choose') words('choose') })
  const n = bag.querySelector('[data-roll=bag]')
  roll(n, get('bag')?.qty ?? 0)
  on('bag', (b) => { if (get('panel') !== 'choose') roll(n, b?.qty ?? 0) })
  answer(el)                                            // pressed before anybody listened: now it is done
}

/** Where the wordmark stands. */
export const fit = () => { word ??= document.querySelector('.mark'); box ??= (() => { const r = word.getBoundingClientRect(); return [r.left, r.right] })() }
/** The strips of the opening pass under the wordmark, and it takes their ink; the slices of the menu do the same.
 *  xs: where each strip ends, in px of the window; inks: one more than edges. null: nothing passes, the word has the ink of its hour. */
const DAY = ['midday', 'evening', 'night', 'dawn']
let word = null, box = null, key = null, last = null
export function print(xs, inks = DAY, menu = false) {
  if (!menu) { last = xs; if (get('cover')) return }      // while the menu is open, the slices decide
  word ??= document.querySelector('.mark'); if (!word) return
  if (xs) fit()
  if (menu) window.opening?.plain?.()
  // only what lies under the word: at most three edges, each on a whole point of the screen
  if (xs) xs = xs.map((x) => (Math.abs(x) < 4e3 ? Math.round(x * devicePixelRatio) / devicePixelRatio : x))
  let list = xs ? inks.map((ink, i) => [xs[i - 1] ?? -1e4, xs[i] ?? 1e4, ink]).filter(([a, b]) => b > box[0] && a < box[1] && b - a > (tried('word') ? 2 : 0)) : []
  // under the hand of the opening the word is seen as two halves (opening.js), and this is what the left one is printed with
  const left = menu ? null : window.opening?.el?.word; if (left && list.length) put(left, list)
  if (!menu && list.length < 2 && list[0]?.[2] === 'midday') list = []
  const k = list.map(([, b, ink]) => `${Math.min(b - box[0], box[1] - box[0] + 2).toFixed(2)} ${ink}`).join()
  if (k === key) return
  key = k; word.classList.toggle('strips', list.length > 0)
  if (list.length) put(word, list)
}
const put = (w, list) => { for (let i = 0; i < 4; i++) { const [, b, ink] = list[Math.min(i, list.length - 1)]; w.style.setProperty(`--i${i + 1}`, `var(--ink-${ink})`); if (i < 3) w.style.setProperty(`--m${i + 1}`, `${+Math.min(b - box[0], 1e4).toFixed(3)}px`) } }
/** Where the strips of the opening lie at this moment. */
export const strips = () => last
