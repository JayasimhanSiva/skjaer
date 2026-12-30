// One scroll, one day. The scroll position decides the hour, and every scene is worked out from it, both ways.
// Rule: nothing in here moves the page by itself. Only the visitor's own input and a link they press do.
import gsap from 'gsap'
import Lenis from 'lenis'
import { wayOf } from './places.js'
import { cut, finish, passed, slide } from './divide.js'
import { FLY, broken as broken_, calm, context as reelContext, count, mixes, where } from './reel.js'
import { hitchOf, pictures } from './time.js'
import { keys } from './keys.js'
import { spring } from './spring.js'
import { clamp, env, mix, soft, tried, wide } from './env.js'
import { join, kick } from './clock.js'
import { LATER, box, glContext, haste, restful, revived, spare, sparing, wake } from './gl.js'
import { letMove } from './motion.js'
import { file, hurry, pick, yard } from './pictures.js'
import { answer } from './early.js'
import { ART } from './art.js'
import { KINDS, LATE, OPENING, draw as drawKinds, meet } from './kinds.js'
import * as store from './store.js'
import { lineOf, paceOf } from './film.js'
import { head } from './head.js'
import INK from './ink.json'
import { forget, spots } from './words.js'
import { CUTS, SAY, SEEM, charted, crowded, draw, drift, fetchFilms, filmInto, fixed, lane, yearFirst, moves, EDGE, nears, parting, pressed, renewTake, single, size, stand, stands, startTake, take, teach, tide, words, brake } from './take.js'

const html = document.documentElement
const parts = []
let H = 1, V = 1, bar = 0, now = null,        // H: one screen of scroll. V: the height of a picture, on a phone by `bar` higher, the place of its address bar (base.css)
  lenis = null, jumping = false, awake = false
const watchers = new Set()

export const current = () => now
/** One value, or [wide, upright]. */
const side = (v) => (Array.isArray(v) ? v[+env.phone] : v)
/** The words of the header: the wordmark, Buy (and the bag), Menu. At every hour they have one ink. In a move head.js chooses for each frame, one for the wordmark and one for the other two; where only the light changes, ink.json says at which share of the way
 * . def.under counts where nothing is written. */
const WORDS = [0, 1, 2], under = (p, w) => INK[p.id]?.[env.o]?.at[w] ?? (typeof p.def.under === 'object' && !Array.isArray(p.def.under) ? p.def.under[env.o][w] : side(p.def.under)) ?? 0.5
/** The ink of the header over an hour, where a link to it lands. */
export const inkOf = (id) => { const p = parts.find((q) => q.id === id); return WORDS.map(() => side(p.def.ink)).join(' ') }
/** The hours that are on the screen now, for the menu, which moves them like its slices. */
export const onScreen = () => [...parts.filter((p) => p.shown).map((p) => p.view), ...(take.el ? [take.el] : [])]
export const isJumping = () => jumping
/** Called with (time in hours, id) whenever either changes. */
export const watch = (f) => { watchers.add(f); return () => watchers.delete(f) }

const breathe = () => new Promise((r) => (window.scheduler?.yield ? setTimeout(r, 8) : setTimeout(r, 16)))

/* ---------- the hours */
function adopt(defs) {
  for (const [i, def] of defs.entries()) {
    const el = document.getElementById(def.id), view = el.firstElementChild
    const p = { def, id: def.id, i, el, view, live: null, ready: null, shown: null, seen: false, open: false, in: i ? 0 : 1, out: 0, y: 0, k: 0, tide: 1, last: '' }
    p.ctx = {
      id: def.id, el, view,
      $: (s) => view.querySelector(s), $$: (s) => [...view.querySelectorAll(s)],
      canvas: (s) => view.querySelector(s ?? 'canvas'),
      get width() { return box(view)[0] }, get height() { return box(view)[1] },
      /** So much of the lower edge lies behind the address bar of a phone as long as that is there. Nothing to read or to press goes there. */
      get bar() { return bar },
      env, store, gsap, kick, go,
      /** Between two parts of the work of loading. An hour that is not the next one waits until nobody scrolls, and none goes on while the menu is open. */
      breathe: async () => { await breathe(); while ((store.get('cover') && !jumping && p !== now) || (p.i > parts.indexOf(now) + 1 && performance.now() - moved < 300)) await new Promise((r) => setTimeout(r, 120)) },
      pic: (name) => pick(name, ...box(view)),
      /** Aborted when the hour is given back: addEventListener(..., { signal: ctx.signal }) then cleans up by itself. */
      get signal() { return p.stop.signal },
      get active() { return p.seen === true },
      /** The hour itself, and one screen of scroll. */
      self: p, get low() { return H },
      /** How far the sea may move now, 0 to 1: it lies still while the camera moves. */
      get tide() { return p.tide },
      /** The state of a neighbour, for a change of scene that two hours draw together. */
      peer: (id) => parts.find((q) => q.id === id),
      redraw: () => { p.last = ''; tick() },
      /** The visitor has chosen something by hand that is not the picture of the hour (another finish). From the next scroll on it goes back by itself, see `settle` below. */
      edge: cut, chose: (other = true, stays = null) => { p.held = other ? { stays, y: scrollY, since: 0, left: 1, at: performance.now(), glides: performance.now() - moved < 150 } : null },
      /** For an hour whose top changes from dark to light while you are in it: 'dark', 'light', or null for what the hour says about itself. */
      ink: (v) => { if (p.ink !== v) { p.ink = v; tick() } },
    }
    parts.push(p)
  }
}
export function measure() {
  forget(); V = parts[0].view.offsetHeight || innerHeight; bar = parseFloat(getComputedStyle(html).getPropertyValue('--bar')) || 0; H = V - bar
  for (const p of parts) p.live?.size?.()
  for (const p of parts) p.at = p.el.offsetTop
  for (const [i, p] of parts.entries()) {
    p.from = i ? p.at + wayOf(p.def) * H : 0
    p.dwell = Math.max(1, (parts[i + 1]?.at ?? p.at + p.el.offsetHeight - V) - p.from)
    p.rest = i ? p.from + p.dwell * (p.def.land ?? 0.4) : 0    // where a link to this hour lands
    p.last = ''
  }
  times()
}

/* ---------- loading: this hour, then one ahead, in small parts */
/** An hour that comes near is laid out for the first time: all its words at once are 100 ms on a phone, in one frame. So it is unfolded piece by
 *  piece, one a frame. Whoever arrives in the meantime gets the rest at once (p.whole, called by tick). */
const pieces = (e) => (e.getElementsByTagName('*').length < 14 || /^(svg|picture|p)$/i.test(e.tagName) ? [e] : [...e.children].flatMap(pieces))
async function unfold(p, at_once) {
  const v = p.view, rest_ = () => [...v.querySelectorAll('[data-later]')]
  if (v.classList.contains('near')) return
  if (at_once || p.shown || env.reduced) { v.classList.add('near'); for (const e of rest_()) delete e.dataset.later; return }
  const list = p.laid ? rest_() : pieces(v).filter((e) => e !== v)
  for (const e of list) e.dataset.later = ''
  p.whole = () => { for (const e of list) delete e.dataset.later; p.whole = null }
  v.classList.add('near')
  for (const e of list) { if (!p.whole) return; delete e.dataset.later; await frame() }
  p.whole = null
}
/** An hour that unfolds while the camera moves costs that move a layout for each of its pieces, 32 of them and up to 8 ms each while Rain went on (25 December). So the words of every hour are laid out long before, in rests, one piece
 *  a picture, the nearest hour first. The large pictures stay away until the hour is near: they are what weighs. Each hour is contained, so nothing in one of them ever lays out another. ?lay=late: as it was, for comparing. */
const LAY = !(import.meta.env.VITE_DAY && /[?&]lay=late/.test(location.search)), large = (p) => new Set(p.view.querySelectorAll('picture'))
let laying = false
const layAll = async () => {
  if (laying || !LAY || env.reduced || plain) return
  laying = true
  for (const p of [...parts].sort((a, b) => Math.abs(a.i - now.i) - Math.abs(b.i - now.i))) {
    await quiet()
    const v = p.view; if (p.laid || v.classList.contains('near')) continue
    const heavy = large(p), list = pieces(v).filter((e) => e !== v && !heavy.has(e))
    for (const e of [...list, ...heavy]) e.dataset.later = ''
    p.laid = heavy; v.classList.add('laid')
    for (const e of list) { await quiet(); if (v.classList.contains('near')) break; delete e.dataset.later; await frame() }
  }
  laying = false
}
/** Every picture of an hour is unpacked before the browser has to paint it. An hour painted behind the canvas with a picture that is still packed holds back every change of the page until that is done, 60 to 140 ms
 *  (25 December, 27 pictures on the first way down). One after the other, so the camera keeps the rest of the processor. ?unpack=late: as it was before, for comparing. */
const EARLY = !(import.meta.env.VITE_DAY && /[?&]unpack=late/.test(location.search)), KEPT = 4000
const unpack = (p) => p.unpacking ??= (async () => {
  for (const im of p.view.querySelectorAll('picture img,.near-by img')) {
    if (im.sizes === '100px') continue                     // that one only stands in for something finer
    if (!im.complete) await new Promise((ok) => { im.addEventListener('load', ok, { once: true }); im.addEventListener('error', ok, { once: true }); setTimeout(ok, 8000) })
    await im.decode().catch(() => {})
  }
  p.fresh = performance.now()
})().finally(() => { p.unpacking = null })
/** May it be painted behind the canvas? If not, the frames of the move go on and it is asked again as soon as its pictures are unpacked. */
const fresh = (p) => { if (!EARLY || p.soon || performance.now() - (p.fresh ?? -1e9) < KEPT) return true; if (!p.unpacking) unpack(p).then(tick); return false }
/** s435. ?try=noupload: as before. A hand that goes through Rain without a rest reaches Move 5 before the drawing of Colours stands. Then its photograph is painted behind the film instead, and the browser brings it to the card in one piece, 3840 px wide, 14 to 24 ms, and a picture is late (27 December; with the photograph hidden both are gone).
 *  A drawing that stands takes the photograph away (colours/style.css), and its own picture goes to the card in strips. So Colours is got ready from the arrival at Rain on. Jumps, a slow line, less movement: as before. Upright phones, too: there the drawing stood in time without it, and their halt on the way to Colours has another cause (27 December) */
const UPLOAD = tried('upload')
/** A phone held sideways, the question that the styles of the hours ask. There the drawing stands in time without it, so it could only do harm (27 December) */
const SIDEWAYS = '(max-height: 560px) and (min-aspect-ratio: 1/1)'
/** s383: until the line no longer belongs to Move 1 (both: nor to Move 2). */
const laned = async (both) => { while (lane(both) || (both && yearFirst())) await new Promise((r) => setTimeout(r, 50)) }
let answered = false
const prepare = (p, now_ = false) => { if (now_ && p.ready && !p.urged) { p.urged = true; if ((p.i !== 1 && !(CUTS && p.i === 2)) || !lane(true)) hurry(); haste() } return p.ready ??= begin(p, now_) }      // asked for before as something for later, and now somebody is on the way there: its files leave the slow line
const begin = (p, now_) => (async () => {
  p.stop = new AbortController()
  await unfold(p, now_)
  if (!p.ready) return
  for (const im of p.view.querySelectorAll('img[loading=lazy]')) { if (now_) im.fetchPriority = 'high'; im.loading = 'eager' }
  if (!p.def.live) return
  const make = (await p.def.live()).default
  if (!p.ready) return
  const me = p.live = make(p.ctx)
  if (!answered && p === now) { answered = true; answer(p.view) }      // from this line on the hour hears by itself
  p.view.classList.add('awake')
  p.live.size?.(); p.last = ''
  tick()
  await wake(); await p.ctx.breathe()
  if (p.live !== me) return
  const rest = async () => {
    if (p === parts[0] && held()) { await free_(); await quiet(); if (p.live !== me) return }      // the layers of the opening show the same picture: its own drawing can wait until the hand rests
    if (CUTS && p === parts[1] && lane(true)) { await laned(true); if (p.live !== me) return }      // s387: the pictures of the ring come after what the next move, or the edge, needs
    await p.live.load?.({ now: now_ || !!p.urged })
    if (p.live !== me) return                              // given back while it was still loading
    if (p.shown) me.show?.()
    p.last = ''; tick(); kick()
  }
  if (p === parts[0] && lane(true)) { laned(true).then(() => p.live === me && rest()).catch((e) => console.error('[dawn]', e)); return }      // s383: the pictures of its water come after what the first two moves run with, and nothing waits for them
  // s427: Dawn's drawing may wait for a rest now, and the hours after it must not wait for Dawn
  if (LATER && p === parts[0]) { let done = false; const all = rest().catch((e) => console.error('[dawn]', e)).finally(() => { done = true }); await Promise.race([all, new Promise((ok) => { const f = () => (done || sparing.waits(0) ? ok() : setTimeout(f, 50)); f() })]); return }
  await rest()
})().catch((e) => console.error(`[${p.id}]`, e))
/** Gives an hour back. Never one that is on the screen. */
const drop = (p, all) => {
  if (!p.live || (!all && (p.def.keep || p.shown))) return
  p.walked = false; p.live.hide?.(); p.live.free?.(); p.stop.abort(); p.live = null; p.ready = null; p.urged = false; p.open = false
  p.view.classList.remove('near', 'awake'); if (p.laid) for (const e of p.laid) e.dataset.later = ''
  for (const c of p.view.querySelectorAll('canvas[data-live]')) { c.removeAttribute('data-live'); c.width = c.height = 0 }
}

/**
 * The first time a browser paints a kind of gradient, mask or picture it has to build the program for it, 100 to 500 ms each,
 * and the page stands still. So the next hour is painted once at its beginning and once at its end, unseen, while nothing is being scrolled.
 */
let moved = 0, way = 1       // way: 1 down the day, -1 back up
/** Nobody has scrolled or touched the glass for so many milliseconds. A finger that rests on it may go on at any moment. */
let hand = false
const still = (ms) => !hand && performance.now() - moved > ms
/** Nothing that may cost a frame begins earlier than this after the last scroll. */
const PAUSE = 400
/** How the hours that are far away give their pictures back: one hour a picture. All six of them in one picture held the end of the page for 0.15 to 0.26 s (25 December). ?give=all and ?give=no: for comparing. */
const GIVE = (import.meta.env.VITE_DAY && /[?&]give=(all|no)/.exec(location.search)?.[1]) || 'one'
const quiet = async () => { while (!still(PAUSE) || store.get('cover')) await new Promise((r) => setTimeout(r, 120)) }
const frame = () => new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0)))
calm.yes = () => still(200); calm.now = restful.now = quiet; calm.open = async () => { while (store.get('cover')) await new Promise((r) => setTimeout(r, 120)) }
/** For scripts/check/order.mjs: the page without any preparation. */
const plain = !!import.meta.env.VITE_DAY && /[?&]plain/.test(location.search)
/** The keyboard is on its way into this hour, or already there. An hour that is painted unseen is inert and would throw the focus out. */
/** s405. Behind every photograph lies its small blurred preview, and while Volume grows (def.drift) the browser drew that one anew at each crooked size, too, though nobody can see it: the first time the card had to build a program for it, 160 to 230 ms at the arrival
 *  (turns 338, 339, 26 December). So it goes once the photograph is unpacked: at once while nobody sees the hour, otherwise half a second later. It comes back whenever the photograph may be missing: when the hour leaves, the window or its density changes, or another file of the photograph arrives. ?try=under: as it was. LIFTS (s401): the growing picture on a layer of its own; not for Rain, which loses 10 % of its detail there (turn 340) */
const BARE = !tried('under'), LIFTS = !env.phone && tried('lifts')
const bares = (p, near) => {
  const im = p.view.querySelector('.still img'), box = im?.closest('.still'); if (!box) return
  if (!p.back) { p.back = () => { p.bares = (p.bares ?? 0) + 1; if (p.bared) { p.bared = false; box.style.background = '' } }; im.addEventListener('load', () => { p.back(); if (env.phone) tick() }); addEventListener('resize', p.back) }
  if (!near) return p.back()
  if (p.bared || p.baring || !im.complete || !im.naturalWidth) return
  // s433: nobody sees it yet, so nothing has to be waited for; it is shown only when it is unpacked (fresh)
  if (env.phone && !p.shown) { p.bared = true; box.style.background = 'none'; return }
  const turn = p.bares; p.baring = true
  im.decode().then(() => p.seen && new Promise((r) => setTimeout(r, 500))).then(() => { p.baring = false; if (p.bares === turn && im.complete && (p.shown || p.soon)) { p.bared = true; box.style.background = 'none' } else if (env.phone && (p.asked_ = (p.asked_ ?? 0) + 1) < 9) tick() }).catch(() => { p.baring = false; if (env.phone && (p.asked_ = (p.asked_ ?? 0) + 1) < 9) setTimeout(tick, 120) })
}
const keyed = (p) => p.view.classList.contains('tabbed') || p.view.contains(document.activeElement)
/** early: before its pictures are there. The words, shades and layers are most of it. */
/** s431, s432: the rule on computers. ?try=nightfar: as before. Under a hand that goes on, every hour on the way leaves a preparation behind that waits for a rest, and at the first one, at Night, all of them paint their hours. far: how many hours away the hour may be, 2 only for the one after the next. */
const NIGHTNEAR = !env.phone && !tried('nightfar')
const passed_ = (p, far) => { if (!NIGHTNEAR || !now || Math.abs(p.i - now.i) <= far) return false; if (import.meta.env.VITE_DAY) performance.mark(`reel dropped ${p.id} at ${now.id}`); return true }
async function rehearse(p, early = false, far = 1) {
  if (p.met || (early && p.early) || env.reduced || document.hidden || plain) return
  await quiet(); if (passed_(p, far)) return
  if (p.shown || !p.live || p.met || (early && p.early) || keyed(p)) return
  if (EARLY && !early) { await unpack(p); await quiet(); if (passed_(p, far) || p.shown || !p.live || keyed(p)) return }
  const done = (v) => { p[early ? 'early' : 'met'] = v }
  done(true)
  const v = p.view, state = { in: 1, out: 0, dwell: p.dwell, width: wide(), height: V, screen: H }
  v.inert = true; if (BARE && env.phone && p.i > 0) bares(p, true); v.classList.add('rehearse')
  for (const [k, say] of [[0, 0.5], [0, 1], [1, 1]]) {
    if (p.shown || keyed(p) || !still(PAUSE) || store.get('cover')) { done(false); break }
    v.style.setProperty('--say', say); p.live?.progress?.({ ...state, k, y: k * p.dwell, say })
    await frame(); await frame()
  }
  v.classList.remove('rehearse'); v.inert = false; v.style.removeProperty('--say')
  p.live?.progress?.({ ...state, k: p.k, y: p.y, say: 1 }); p.last = ''; tick()
}
/** Every hour draws with a program of its own, and its first use makes the driver build it for the card. All of them are met while the first picture stands, one a picture. Whoever scrolls at once does not wait for them: they go on, and each time the hour to which the hand is going comes first. ?warm=no: each on the way in, for comparing. */
let roused = false
const rouse = async () => {
  if (roused || env.reduced || plain || (import.meta.env.VITE_DAY && /[?&]warm=no/.test(location.search))) return
  roused = true; await wake()
  const left = new Set(parts.filter((p) => p.def.warm)), then = [], far = (p) => { const d = (p.i - now.i) * way; return d >= 0 ? d : 20 - d }
  while (left.size) { await free_(); const p = [...left].reduce((a, b) => (far(b) < far(a) ? b : a)); if (tried('later') && far(p) > 2 && pressed()) { await new Promise((r) => setTimeout(r, 120)); continue } left.delete(p); await breathe(); const more = await p.def.warm().catch((e) => console.error(`[${p.id}]`, e)); if (typeof more === 'function') then.push(more) }
  for (const f of then) await f()
}
let inks_ = ['', '', '']
/** The hour to which somebody has jumped, and where they landed, as long as nobody has gone on from there. filmed: the hour for which the last frames were asked for. */
let leap = null, filmed = -1
let queue = 0, runs = 0, seenAt = -1, known = false, past = false
const films = (i) => { const p = parts[i]; past = way > 0 ? p.k > 0.5 : p.k < 0.5; if (filmed >= 0 && Math.abs(i - filmed) > 1) leap = { i, y: scrollY }; if (leap && (leap.i !== i || Math.abs(scrollY - leap.y) > H * 0.25)) leap = null; filmed = i; fetchFilms(i, way, awake ? 2 : +swift(), past, !!leap) }
/** Is the line fast enough to fetch the first move before somebody has asked for it? */
const swift = () => !env.saveData && (navigator.connection?.effectiveType ?? '4g') === '4g'
const sample = () => { const im = now?.view.querySelector('.still img'); return im?.complete && im.currentSrc && !env.reduced && !document.hidden && !plain ? im.currentSrc : null }
const KIND = import.meta.env.VITE_DAY ? /[?&]kinds=(old|none|off)/.exec(location.search)?.[1] : null, metKinds = []
/** The longest picture while something is drawn for the first time. */
const timed = async (name, f) => { let on = true, last = performance.now(), long = 0; const t0 = last, see = (t) => { long = Math.max(long, t - last); last = t; if (on) requestAnimationFrame(see) }; requestAnimationFrame((t) => { last = t; if (on) requestAnimationFrame(see) }); await f(); on = false; metKinds.push([name, Math.round(t0), Math.round(long)]) }
/** Has anybody moved? Then the opening is over, and the kinds that are left wait for a hand that rests (greet): a page under a hand never stands still for something that only may come. */
const untouched = () => !asked && !hand, due = [...OPENING], free = () => new Promise((r) => (window.requestIdleCallback ? requestIdleCallback(r, { timeout: 160 }) : setTimeout(r, 16)))
const next_ = (pic) => { const k = due.shift(); return timed(k, () => meet(pic, async () => {}, frame, k)) }
/** The browser meets every kind of drawing once (kinds.js). What the first scroll needs comes before the page calls itself ready (start.js waits for it) ... */
/** Two pictures in a row that came in time: the first picture's own work is over. At most 0.4 s, and not longer than nobody moves. */
const calms = async () => { const t0 = performance.now(); let last = t0, n = 0; while (n < 2 && performance.now() - t0 < 400 && untouched()) { await frame(); const t = performance.now(); n = t - last < 25 ? n + 1 : 0; last = t } }
let opening = null
export const greetFirst = () => {
  const pic = sample(); if (!pic || KIND === 'off') return opening          // off, for the cause only: nothing is rehearsed
  return opening ??= (async () => {
    // the words of the hour that stands there will fade when somebody scrolls: once by a two hundred and fiftieth, which nobody sees
    const v = now.view; if (tried('half')) v.classList.add('halfstep'); v.classList.add('hint'); await frame(); await frame(); v.classList.remove('hint', 'halfstep')
    const t = performance.now()
    if (KIND) await timed('first', () => meet(pic, quiet, frame, 'first'))
    else for (tried('large') && (await calms()); due.length;) { await free(); if (!untouched()) break; await next_(pic) }
    if (import.meta.env.VITE_DAY) window.__first = Math.round(performance.now() - t)
  })()
}
/** ... and the others follow, each in a quiet moment of its own, those of a late hour only when it is near. */
const late = new Set()
const greet = async () => {
  const pic = sample(); if (!pic) return
  if (!known) { known = true; await greetFirst(); if (KIND === 'old') await timed('soon', () => meet(pic, quiet, frame, 'soon')); if (KIND) fine(); else catchUp() }
  layAll()
  if (KIND === 'old') for (const id in LATE) if (!late.has(id) && Math.abs(parts.findIndex((p) => p.id === id) - now.i) <= 2) { late.add(id); await timed(LATE[id], () => meet(pic, quiet, frame, LATE[id])) }
}
/** What the opening did not come to, one kind in each quiet moment: never under a hand, never while a move runs. */
const catchUp = async () => { while (due.length) { if (!due.includes('lines')) fine(); await quiet(); await free(); if (parts.indexOf(now) > 2 && !(import.meta.env.VITE_DAY && /[?&]late=yes/.test(location.search))) { due.length = 0; break } const pic = sample(); if (!pic) { await new Promise((r) => setTimeout(r, 400)); continue } if (still(PAUSE) && !store.get('cover')) await next_(pic) } fine() }
/** Thin arcs need two programs of their own. Whoever comes to them before these are built sees them a moment later (.raw, base.css) instead of a page that stands still. */
const fine = () => {
  const c = document.querySelector('main').classList; if (!c.contains('raw')) return
  c.remove('raw'); if (tried('soft')) { c.add('drawn'); setTimeout(() => c.remove('drawn'), 500) }
}
const ahead = () => {
  clearTimeout(queue)
  queue = setTimeout(() => (window.requestIdleCallback ?? setTimeout)(async () => {
    const run = ++runs; while (store.get('cover')) { await new Promise((r) => setTimeout(r, 300)); if (run !== runs) return }      // the menu is open: nothing is prepared beside it
    const i = parts.indexOf(now), next = parts[i + way], back = parts[i - way]
    if (FLY !== 'old') films(i)                           // the flight goes before the water and the salt of the hour: a camera that jerks is worse than a sea that wakes later
    await prepare(now, true)
    greet()
    if (FLY === 'old') films(i)                                              // files only, while the camera is on its way
    if (take.film) { while (take.film) await new Promise((r) => setTimeout(r, 60)); if (run !== runs) return; films(parts.indexOf(now)); if (parts[i] !== now) return }
    await laned(); if (run !== runs) return
    if (next && !env.saveData) {
      // drawn once as soon as its elements are there, and once more when its pictures are: whoever scrolls in between has met the most of it
      const all = prepare(next), then = parts[i + 2 * way]?.def.pictures ?? []
      all.then(async () => { if (tried('later')) for (const t = performance.now(); pressed() && performance.now() - t < 2500;) await new Promise((r) => setTimeout(r, 120)); await laned(true); if (awake && run === runs) for (const u of typeof then === 'function' ? then() : then.map((n) => pick(n))) file(u).catch(() => {}) })      // files only, and not first when the hand rests: whoever goes on without a pause needs them most
      while (next.ready && !next.live && next.def.live && run === runs) await frame()
      await rehearse(next, true); await all; await rehearse(next)
    }
    for (const k of [i + 1, i]) { await quiet(); if (run !== runs) return; charted(k) }      // the header of the moves on both sides
    if (!awake) return                                    // nobody has touched the page yet: the first move and the hour behind it are enough
    // whoever came by a jump may turn round: the hour on the other side has never been drawn either
    if (back && !env.saveData && parts[i] === now && !(back.live && back.met)) { await prepare(back); if (NIGHTCALM && !next && back.walked) { if (import.meta.env.VITE_DAY) performance.mark('reel night left out') } else await rehearse(back) }
    // somebody who scrolls on without a pause meets the hour after that, too
    const then = parts[i + 2 * way]
    if (then && !env.saveData && parts[i] === now && still(PAUSE)) { await prepare(then); await rehearse(then, false, 2) }
    // rehearse() waits until nobody scrolls, so the visitor may be somewhere else by now, and that place has its own turn
    if (parts[i] !== now) return
    if (GIVE === 'all') { for (const [j, p] of parts.entries()) if (Math.abs(j - i) > 2) drop(p) }
    else if (GIVE === 'one') for (const p of parts.filter((q) => Math.abs(q.i - i) > 2 && q.live && !q.def.keep).sort((a, b) => Math.abs(b.i - i) - Math.abs(a.i - i))) {
      await quiet(); if (run !== runs || parts[i] !== now) return
      const t = performance.now(); drop(p); if (import.meta.env.VITE_DAY) (window.__gave ??= []).push([p.id, t, performance.now() - t]); await frame(); await frame()
    }
    // the files of the hour after that, compressed, so a fast scroll finds them; nothing is unpacked yet
    if (awake && !env.saveData) {
      const list = parts[i + 2 * way]?.def.pictures ?? []
      for (const u of typeof list === 'function' ? list() : list.map((n) => pick(n))) file(u).catch(() => {})
    }
  }, { timeout: 300 }), !awake ? 0 : store.get('cover') ? 800 : 160)          // cover: the menu has just led here and still dissolves
}

/* ---------- a picture chosen by hand goes back before the camera moves */
/** ?try=kept: at the order the kept finish stands, and stays through small steps (Colours, stays). Links and the menu no longer wait for the way back: the picture that goes keeps what was chosen. */
const KEPT_ = tried('kept')
/** def.settle: over how many screens. What is left of the choice is the smaller of two: what time leaves (0.6 s since the scroll began) and what the scroll leaves (this stretch, or less
 *  when the end of the hour is nearer). So it is 0 at both ends of every hour, however fast somebody scrolls, and a move never meets anything but the hour's own picture.
 *  The hour hears live.settle(left), 1 to 0, at every step; at 0 it has its own picture again. */
const BACK = 600
let asked = 0               // when somebody last scrolled by hand
let settling = null
const settleAt = (p, y, now_) => {
  const q = p.held; if (!q || (KEPT_ && jumping)) return
  if (q.stays) { const z = q.stays(y - p.from); if (z === true) return; Object.assign(q, { stays: null, whole: true, glides: false, y: p.from + z, since: now_, ms: q.ms ?? BACK }) }
  // chosen while the page was still gliding to rest: that is the old scroll and not a new one, unless somebody touches the wheel again or it leaves the hour
  if (q.glides) { q.glides = asked < q.at && now_ - q.at < 900 && y >= p.from && y <= p.from + p.dwell; if (q.glides) q.y = y }
  if (!q.since && Math.abs(y - q.y) > 2) { q.since = now_; q.ms ??= BACK }
  if (!q.since) return
  const end = (y > q.y ? p.from + p.dwell + SEEM * H : p.i ? p.from - (SAY[0] - 0.01) * H : 0), room = Math.min(q.whole ? Infinity : (p.def.settle ?? 0.25) * H, Math.abs(end - q.y))          // whole: the way back takes all the room there is; where the camera begins the hour itself has it at 0
  const left = Math.max(0, Math.min(q.left, 1 - (now_ - q.since) / q.ms, p.shown === false ? 0 : 1 - Math.abs(y - q.y) / Math.max(1, room)))
  if (left === q.left) return
  q.left = left; p.live?.settle?.(soft(left))
  if (!left) { p.held = null; q.done?.() } else settling ??= join(() => { const l = parts.filter((x) => x.held?.since); for (const x of l) settleAt(x, scrollY, performance.now()); if (l.some((x) => x.held)) return true; const f = settling; settling = null; f?.(); return null })
}
/** For the menu and for links, which leave without a scroll: the hour's own picture first, quickly. Answers at once when nothing was chosen. */
export const homeFirst = (ms = 280) => {
  const p = parts.find((x) => x.held); if (!p) return null
  if (env.reduced) { p.held = null; p.live?.settle?.(0); return null }
  return new Promise((ok) => { const t = performance.now(); Object.assign(p.held, { since: t - (1 - p.held.left) * ms, ms, done: ok }); settleAt(p, scrollY, t + 1); setTimeout(ok, ms + 200) })
}

/** While the menu is open time stands: a choice on its way back goes on from there. */
let shut_ = 0
if (KEPT_) store.on('cover', (v) => { const t = performance.now(); if (v) shut_ ||= t; else if (shut_) { for (const p of parts) if (p.held?.since) p.held.since += t - shut_; shut_ = 0 } })

/* ---------- the scroll */
/** The browser rounds the scroll to whole pixels. While the wheel or a key glides, the spring knows the place between them, and nothing in the window scrolls by itself, so everything is drawn for that place, pictures, words and what can be pressed.
 *  Whenever something else leads (scroll bar, finger, search, back button), the browser's place counts at once. ?whole: as it was, for comparing. */
const WHOLE = !!import.meta.env.VITE_DAY && /[?&]whole/.test(location.search)
const spot = () => (!WHOLE && lenis?.isScrolling === 'smooth' && Math.abs(scrollY - lenis.animatedScroll) < 1.01 ? lenis.animatedScroll : scrollY)
/** s412, a trial, off unless the address asks for it: Dawn's own drawing goes on under the film until the camera is at .3 of Move 1. */ const KEEPDAWN = tried('keepdawn'), keeps = (p, st) => KEEPDAWN && !p.i && st.way === 1 && !!st.film && st.q < 0.3
/** gl.js, lets: the hand goes down. Dawn's strips wait until it rests or turns round, those of the hours behind Volume until the camera stands at Volume. Never after a jump, and not when the scroll is far ahead of the camera. near: several strips in one picture only for an hour beside the goal, or when nobody scrolls */
sparing.waits = (a) => !env.reduced && !env.phone && !jumping && way > 0 && !still(200) && (a === 0 || (a !== 1 && take.g < 1 - 1e-6 && take.goal < 2.5))
/** s430. May this hour's picture go in between the strips of another? Volume's never waits, and those behind it do not once the camera has reached Volume */
sparing.first = (a) => a === 1 || (a > 1 && take.g >= 1 - 1e-6)
sparing.near = (a, b) => jumping || still(200) || (take.goal > a - 1.01 && take.goal < b + 1.01)
/** s428, a trial, off unless the address asks for it (?try=nightcalm). At Night the hour behind is painted once unseen, for somebody who came by a jump and turns round. Whoever has just walked through Details has seen it drawn: 200 to 260 ms at rest for one program (26 December) */
const NIGHTCALM = tried('nightcalm')
export function tick() {
  if (!parts[0]?.dwell) return
  // everything the browser is asked for comes before the first change; asked after it, it lays the whole page out again each time
  const y = spot(), width = wide(), height = V
  size.w = width; size.h = V; size.s = H
  if (y !== seenAt) {
    const was = way
    if (!jumping && seenAt >= 0) way = y > seenAt ? 1 : -1
    seenAt = y; moved = performance.now()
    const half = !!now && (way > 0 ? now.k > 0.5 : now.k < 0.5)
    if (now && Number.isInteger(take.g) && (way !== was || half !== past)) films(now.i)      // somebody turns round at a resting place, or has seen half of the hour: another move is the next one
  }
  for (const p of parts) if (p.held) settleAt(p, y, performance.now())
  const i = Math.max(0, parts.findLastIndex((p) => y > p.at)), here = parts[i], s = i && y < here.from ? (y - here.at) / H : -1
  take.y = y
  const st = stand(i, s, jumping || !now), covers = st.alpha >= 1 && !st.wide, comes_ = st.cut || st.split || covers ? -1 : nears(i, s, clamp(0, 1, (y - here.from) / here.dwell))
  slide(st.split ? parts[st.up] : null, st.split, width)
  for (const p of parts) {
    if (st.cut && (p !== st.cut.to || st.cut.back)) continue            // the picture that stands under the edge, and the one that goes home again
    // a hand may cross the flight faster than its pictures unpack: then the frames cover the hour a moment longer. Where it can be seen through or beside them (no cover, the sun of its still) it is always there
    const at = p.i === st.low || p.i === st.up, shown = at && (!covers || st.sun > 0 || p.shown || fresh(p)), seen = shown && (!covers || keeps(p, st))
    p.far = y - p.from; p.y = clamp(0, p.dwell, p.far); p.k = p.y / p.dwell; p.in = p.i <= st.low || seen ? 1 : 0; p.out = p.i < st.low ? 1 : 0
    p.tide = env.reduced ? 0 : tide(p, p.y)
    p.live?.on?.(p.i === st.way && st.film ? (st.late && st.clear === undefined ? 0 : st.more) : 1, p.i === st.way && !!st.film && !!st.late && st.clear === undefined && st.q > 0.99)
    // behind the canvas the other hour is painted before it is needed
    const near = !shown && covers && (p.i === st.way || p.i === st.way - 1), soon = (near && (p.i === st.way ? st.q > 0.1 : st.q < 0.9) && fresh(p)) || (!shown && p.i === comes_ && (prepare(p, true), fresh(p)))
    if (UPLOAD && !env.phone && p.id === 'colours' && !p.ready && !window.shape.is(SIDEWAYS) && way > 0 && !jumping && !env.reduced && !env.saveData && !store.get('cover') && take.g > p.i - 1 - 1e-6 && take.g < p.i) { prepare(p); if (import.meta.env.VITE_DAY) performance.mark('reel first begins') }
    if (near && !p.near) { p.whole?.(); prepare(p, true); if (EARLY) fresh(p) } p.near = near      // unpacking begins with the flight, painting a tenth later at the earliest
    if (shown !== p.shown) { p.shown = shown; p.view.classList.toggle('shut', !shown); if (shown) { p.whole?.(); prepare(p, true) } }
    if (soon !== !!p.soon) { p.soon = soon; p.view.classList.toggle('soon', soon) }
    if (NIGHTCALM && seen && !p.walked && !jumping && p.i === st.low && st.up < 0 && p.k > 0.2 && p.k < 0.8) p.walked = true
    if (seen !== p.seen) { p.seen = seen; seen ? p.live?.show?.() : p.live?.hide?.() }
    if (BARE && (env.phone ? p.i > 0 : p.id === 'volume')) bares(p, (shown || soon || (env.phone && (near || p.view.classList.contains('rehearse')))) && !env.reduced)
    const say = shown ? words(p, st, p.i === i ? s : -1, p.i === i - 1 ? s : -1) : 0, light = p.i === st.up ? st.light : 1
    const z = p.def.drift ? drift(p, p.far) : 1, key = shown || soon ? `${p.y.toFixed(1)} ${z.toFixed(5)} ${say.toFixed(3)} ${light.toFixed(3)}` : 'off'
    p.said = say
    if (key === p.last) continue
    p.last = key
    if (key === 'off') continue
    p.view.style.setProperty('--say', say.toFixed(3))
    p.view.style.opacity = light < 1 ? light.toFixed(3) : ''
    p.view.classList.toggle('waits', say < 0.5)          // an hour takes the pointer exactly as long as its words can be read
    if (p.def.drift) {
      const e = p.scene ??= p.view.querySelector(p.def.scene ?? '.scene'), [ox, oy] = fixed(p, p.y); if (LIFTS && p.id === 'volume' && e.style.willChange !== 'transform') e.style.willChange = 'transform'
      e.style.transformOrigin = `${ox.toFixed(1)}px ${oy.toFixed(1)}px`; const alone = !p.i && window.opening?.follow?.(z); e.style.transform = z > 1.00001 && !alone && !p.live?.grows?.() ? `scale(${z.toFixed(5)})` : ''
    }
    p.live?.progress?.({ in: 1, out: 0, y: p.y, far: p.far, k: p.k, dwell: p.dwell, say, width, height, screen: H })
  }
  draw(st); take.st = st
  const best = st.cut ? now : parts[clamp(0, parts.length - 1, Math.round(take.g))]
  if (best !== now) {
    now = best
    // while somebody scrolls, the ground changes one frame after the scene: both in one frame are too much for a phone
    const ground = () => { document.body.dataset.tone = now.view.dataset.tone; store.set({ hour: now.id }) }
    awake && !jumping && !env.reduced ? requestAnimationFrame(ground) : ground()
    address(); ahead()
  }
  // an hour is entered when its own picture stands, not while the camera is on its way
  for (const p of parts) { const open = p === now && p.seen && !st.alpha && !st.split; if (open !== p.open) { p.open = open; open ? p.live?.enter?.() : p.live?.leave?.() } }
  // The ink of the header belongs to the picture that is on the screen, never to the place of the scroll: also while the camera waits, catches up or two pictures cross. Each word changes by itself as the camera or the light passes it
  const to = st.film ? parts[st.way] : st.up >= 0 ? parts[st.up] : null, far = st.film ? st.q : st.light, below = st.film ? st.way - 1 : st.low
  const at_ = st.cut || st.split ? take.spots() : null, inkFor = (p) => p.ink ?? side(p.def.ink)
  const ink = WORDS.map((w) => { if (st.cut) return passed((at_[w][0] + at_[w][2] / 2) / width) ? inkFor(st.cut.to) : inks_[w]; if (st.split) return inkFor(parts[(at_[w][0] + at_[w][2] / 2) / width >= 1 - st.split ? st.up : st.low]); if (take.head) return take.head.ink[w]; const p = to && far >= under(to, w) ? to : parts[below]; return p.ink ?? ((p.said < 0.35 && p.def.bare) || side(p.def.ink)) }).join(' ')
  // far: a move is on the screen. The header never goes away
  const away = !!take.head
  if (!st.cut) inks_ = ink.split(' ')
  if (ink !== store.get('ink') || away !== store.get('far')) store.set({ ink, far: away })
  const h = timeAt(y)
  if (h !== store.get('time')) { store.set({ time: h }); for (const f of watchers) f(h, now.id) }
}
/** The time on the clock. Every hour shows its own time exactly where a link to it lands, so the light and
 *  the hour always agree. In between the time runs with the scroll; it stands while an hour with `hold` lasts. */
let points = []
const times = () => {
  points = parts.flatMap((p) => (p.def.hold ? [[p.from, p.def.at], [p.from + p.dwell, p.def.at]] : [[p.rest, p.def.at]]))
}
function timeAt(y) {
  const n = points.findLastIndex(([q]) => q <= y)
  if (n < 0) return points[0][1]
  const a = points[n], b = points[n + 1]
  return b ? mix(a[1], b[1], (y - a[0]) / Math.max(1, b[0] - a[0])) : a[1]
}

/* ---------- addresses: a chosen hour is a step you can take back; scrolling only keeps the address true */
const url = (id) => { const u = new URL(location.href); u.hash = id === parts[0].id ? '' : id; return u }
let addr = 0, jumps = 0
const address = () => { clearTimeout(addr); addr = setTimeout(() => { if (!jumping && (location.hash.slice(1) || parts[0].id) !== now.id) history.replaceState({ id: now.id }, '', url(now.id)) }, 220) }
/** Can this control be seen as it stands? Of an input its label counts. */
const sight = (e) => { let o = 1; for (let n = e.closest('label') ?? e; n instanceof Element && o > 0.5; n = n.parentElement) o *= +getComputedStyle(n).opacity; return o > 0.5 }
const place = (y) => { lenis ? lenis.scrollTo(y, { immediate: true, force: true }) : scrollTo(0, y); tick() }
/** Words that come by the clock, once the edge has passed. */
const comes = (p) => { p.view.classList.add('comes'); setTimeout(() => p.view.classList.remove('comes'), 360) }
/** A link that may be pressed in a moment: its photograph is fetched and unpacked beforehand. Under the pointer quietly, when it is pressed or has the focus before everything else. */
const foresee = (e) => { const a = e.target.closest?.('a[href^="#"],.top .buy,.top .bag'), p = a && parts.find((q) => q.id === (a.hash?.slice(1) || 'colours')); if (!p || p === now || env.reduced) return; prepare(p, e.type !== 'pointerover'); stands(p); if (KEPT_) p.live?.ready?.(p.dwell) }
/** Another press has won before the edge began: the hour that was to leave is the next one's beginning, so its words go on leaving; if it is the target itself they come back. */
const stay = (from) => { if (!cut() && !jumping && from === now) from.view.classList.remove('leaves') }
/** The way of a link outside the menu: behind the straight edge, or in the same hour at once, with only the words by the clock. */
async function part(p, rest, my, then, focus) {
  const mark = (n) => { if (import.meta.env.VITE_DAY) performance.mark(`edge ${n}`) }; mark('pressed')
  const land = () => { leap = { i: p.i, y: rest }; jumping = true; if (KEPT_ && p.held) { p.held = null; p.live?.settle?.(0) } place(rest); then?.(); if (KEPT_) p.live?.landed?.(); if (focus) { p.el.tabIndex = -1; p.el.focus({ preventScroll: true }) } }
  const end = (at) => { jumping = false; for (const q of parts) q.view.classList.remove('leaves'); for (const q of parts) if (q !== at && q.held) { q.held = null; q.live?.settle?.(0) } comes(at); tick(); mark('over') }
  const from = cut()?.to ?? now; if (cut()?.from === p) p.view.classList.remove('leaves')
  if (from === p) { if (!cut() && !KEPT_) await homeFirst(); if (my === jumps) { land(); if (!cut()) end(p) } return }
  // the press is answered at once: the words of this hour begin to leave (the pressed word itself has moved with the finger, ui/feel.js)
  from.view.classList.add('leaves'); mark('answers')
  // the photograph has to be there, and painted unseen, before the edge moves. On a line that does not bring it within 0.6 s the page changes at once, as with a slow camera
  prepare(p, true); p.whole?.()
  for (const t = performance.now(); !stands(p) && performance.now() - t < 600;) { await new Promise((r) => setTimeout(r, 16)); if (my !== jumps) return stay(from) }
  if (stands(p) && !p.shown) { p.view.classList.add('soon'); await frame(); await frame(); p.view.classList.remove('soon'); p.soon = false; if (my !== jumps) return stay(from) }
  // the hour may need the picture of a kept finish (Colours at the order): not longer than 0.2 s
  if (KEPT_) for (const t = performance.now(); p.live?.ready?.(rest - p.from) === false && performance.now() - t < 200;) { await new Promise((r) => setTimeout(r, 16)); if (my !== jumps) return stay(from) }
  mark('moves'); if (!stands(p) || !parting(from, p, end, true)) { land(); return end(p) }
  land()
}
/** Go to an hour, because the visitor asked. The picture you leave and the one you reach cross once. `at`: a place inside the hour, 0..1 of its stretch.
 *  cut: without the cross-fade, for an hour that plays the change itself. */
export async function go(id, { push = true, focus = true, then, at, y, cut: cut_ = false } = {}) {
  const p = parts.find((q) => q.id === id)
  if (!p) return
  if (push && (location.hash.slice(1) || parts[0].id) !== id) history.pushState({ id }, '', url(id))
  const rest = y ?? (at === undefined ? p.rest : p.from + p.dwell * at), my = ++jumps
  if (p === now && !cut() && Math.abs(scrollY - rest) < H * 0.2) { then?.(); return }
  if (EDGE && !env.reduced && !cut_) return part(p, rest, my, then, focus)
  if (!KEPT_) await homeFirst()
  if (my !== jumps) return
  jumping = true
  await Promise.race([prepare(p, true), new Promise((r) => setTimeout(r, 120))])
  if (my !== jumps) return                              // pressed something else meanwhile
  const land = () => { if (my !== jumps) return; if (KEPT_) for (const q of parts) if (q.held) { q.held = null; q.live?.settle?.(0) } leap = { i: p.i, y: rest }; place(rest); then?.(); if (KEPT_) p.live?.landed?.(); if (focus) { p.el.tabIndex = -1; p.el.focus({ preventScroll: true }) } }
  const end = () => { if (my !== jumps) return; jumping = false; html.classList.remove('jump'); tick() }
  if (cut_ || env.reduced || !document.startViewTransition) { land(); end(); return }
  html.classList.add('jump')
  const t = document.startViewTransition(land)
  t.ready.catch(() => {}); t.updateCallbackDone.catch(() => {}); t.finished.then(end, end)
}

/* ---------- the camera may move, or may not any more, somewhere in the middle of the day (core/motion.js) */
/** The hour stays and so does its light: every hour begins anew in the other way, as after a lost graphics card, with its photograph standing there all the time.
 *  def.calm: the stretches of an hour (shares of its rest) in which the moving page shows what the still one shows. Who comes from the stills is put into the nearest one, and who stops the camera on its way
 *  is put at the hour that is nearer. The picture is fixed in the window, so nobody sees the scroll under it change. */
const renew = () => {
  if (!now) return
  finish()
  for (const p of parts) if (p.held) { p.held = null; p.live?.settle?.(0) }
  const p = now, was = clamp(0, 1, (scrollY - p.from) / p.dwell), all = env.reduced ? [[0, 1]] : p.live?.calm?.(was) ?? p.def.calm?.[env.o] ?? p.def.calm ?? [[0, 1]]
  const k = all.map(([a, b]) => clamp(a, b, was)).sort((a, b) => Math.abs(a - was) - Math.abs(b - was))[0]
  if (!env.reduced && !known) raw()
  // what is drawn in the window at this moment stays as a picture until the hour is ready in the other way, and then goes softly: no salt that is gone and comes back, no other date in one step
  const kept = [...p.view.querySelectorAll('.scene canvas[data-live]')].filter((c) => c.width).map((c) => { const e = c.cloneNode(false); e.getContext('2d').drawImage(c, 0, 0); return [c, e] })
  for (const q of parts) { drop(q, true); q.ctx.again = q === p; q.met = q.early = false; q.last = '' }
  renewTake(); wheel()
  measure(); jumping = true; place(p.from + k * p.dwell); jumping = false      // measured anew: the calm page has a shorter Dawn
  for (const [c, e] of kept) c.after(e)
  const away = () => { for (const [, e] of kept.splice(0)) e.animate({ opacity: [1, 0] }, { duration: 400, easing: 'ease-in-out' }).finished.finally(() => e.remove()) }
  Promise.race([prepare(p, true), new Promise((f) => setTimeout(f, 3000))]).then(frame).then(away)
  tick(); ahead()
}
/** Thin arcs are shown a little later, when their programs are there (greet). */
const raw = () => { if (ART) return; document.querySelector('main').classList.add('raw'); setTimeout(fine, 12000) }
/** Even scrolling for a mouse wheel; the engine runs only while there is something to scroll. */
let over = 0
// ms: the moment of this picture as the browser gives it. GSAP counts in whole milliseconds, 8 and 9 by turns on a screen of 120, and one sees that as a tremble
const turn = (dt, ms, gap) => {
  if (!lenis) return engine.stop()
  if (lenis.isScrolling === 'smooth' && Math.abs(scrollY - lenis.animatedScroll) > 2) lenis.internalReset()      // the scroll bar, the search in the page or the keyboard has taken the page elsewhere: they lead
  if (gap > hitchOf()) lenis.hitch?.()
  const down = press?.(dt / 1000)
  lenis.time = ms - dt; lenis.raf(ms)
  if (spot() !== seenAt) tick()                          // the canvas goes in the same picture as the words, not one later
  if (lenis.isScrolling || down) over = 0; else if (++over > 20) engine.stop()
}
const engine = pictures(turn)      // by itself and not by GSAP's ticker: waking that ticks at once, in the middle of the event
/** s370. The menu opens: what is left of the last notch is forgotten, the page stands where it is. Whoever opens a menu expects that; the wheel's glide has a loop of its own, which the menu did not hold, and ran on under it. ?try=runs: as it was, for comparing. */
const RUNS = tried('runs'), OWN_WAY = tried('menurun')
export const halt = () => {
  if (RUNS) return
  const onward = OWN_WAY ? null : brake()
  if (lenis?.isScrolling === 'smooth') { lenis.internalReset(); tick() }
  if (!OWN_WAY) { window.opening?.stand?.(); onward() }      // s382: not a blow for the eye, and the edge of the opening waits, too
}
const PUSH = import.meta.env.VITE_DAY ? +(/[?&]push=(\d+)/.exec(location.search)?.[1] ?? 14) : 14, HARD = !!import.meta.env.VITE_DAY && /[?&]hard/.test(location.search), MOST = import.meta.env.VITE_DAY && /[?&]catch=free/.test(location.search) ? 0 : 1.5      // ?push=18, ?push=12: a shorter and a longer spring, ?push=0: Lenis' own way, ?hard: no brake, ?catch=free: no limit after a hitch; for comparing
/** Keys go straight to where they lead, also when the wheel has just been turned. */
const KEYS = ['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' ', 'Tab']
const wind = (e) => { if (!lenis) return; if (e.type === 'keydown') { if (!e.ours && KEYS.includes(e.key) && lenis.isScrolling === 'smooth') lenis.internalReset(); return } over = 0; engine.go() }      // an event only says where to; it moves nothing and draws nothing
let press = null
const wheel = () => {
  press ??= keys({ lenis: () => lenis, run: () => { over = 0; engine.go() }, jump: (end) => go(parts[end ? parts.length - 1 : 0].id, { at: end, push: false }) })
  if (env.reduced || !matchMedia('(pointer: fine)').matches) { lenis?.destroy(); lenis = null; return }
  if (lenis) return
  // Lenis asks the device itself, too. Somebody who has chosen the moves here on a device that asks for less movement would get a wheel that jumps 100 px in three pictures: only the choice made above counts
  lenis = new Lenis({ lerp: 0.14, respectReducedMotion: false }); if (PUSH) lenis.options.virtualScroll = spring(lenis, { push: PUSH, hard: HARD, most: MOST, exact: !WHOLE })
  // while the camera cannot go the wheel leads only up to the hold; what goes beyond is let go and never made up for
  const own = lenis.options.virtualScroll, open = window.opening
  if (open && !open.free) { open.page = true; lenis.options.virtualScroll = (d) => { const r = d.event.type === 'wheel' && !d.event.ctrlKey ? open.room(lenis.targetScroll, d.deltaY) : null; if (r !== null && !r) { d.event.preventDefault(); return false } const ok = own?.(d); if (r !== null) d.deltaY = r; return ok } }
}

/* ---------- the opening under the hand (hours/dawn/opening.js, window.opening) */
const held = () => !!window.opening?.on && !window.opening.free
const free_ = async () => { while (held()) await new Promise((r) => setTimeout(r, 50)) }
/** The camera may go when the drawing between frames is ready, every second frame of Move 1 is on the card, and so much of Move 2 that the rest comes in time. */
spare.now = async () => {
  const seen_ = performance.getEntriesByName('first-contentful-paint')[0]?.startTime ?? 0
  for (;;) {
    const t = performance.now(), q = window.opening, last = Math.max(asked, seen_, moved > 0 ? moved : 0), pace = q?.on ? q.sum / Math.max(100, t - q.on) : 0
    if (t - last > 300 || !q || q.held || (pace && (parts[0].dwell - scrollY) / pace < 500)) return
    await new Promise((r) => requestAnimationFrame(r))
  }
}
const LINE = !tried('card'), SOON = !tried('nosoon'), OLDHOLD = tried('oldhold')
// s379, only for measuring: ?holds=1500 lets the page go after that many ms at the latest
const HOLDS = import.meta.env.VITE_DAY ? +(/[?&]holds=(\d+)/.exec(location.search)?.[1] ?? 4000) : 4000
function lets() {
  const q = window.opening; if (!q || q.free) return
  if (scrollY > 2 && scrollY > parts[0].dwell) return q.release('elsewhere')
  let one = filmInto(parts[1]), two = filmInto(parts[2]), counts = []; if (!one) return q.release('no camera')
  let ran = 0
  // s383, ?try=oldhold: without it. pace: px a ms of the hand
  const pace_ = () => Math.max(1500, q.on ? (q.sum / Math.max(100, performance.now() - q.on)) * 1000 : 0) / 1000
  const runs_ = () => !OLDHOLD && !!q.on && one.short(Math.max(0, parts[0].dwell - scrollY) / pace_(), (parts[1].from - parts[0].dwell) / pace_()) < 0
  const ready = (t) => { const why = rule(t); if (why || OLDHOLD || !q.on || !mixes() || !one.cam || !(one.half || runs_())) return why
    // Move 1 can run through. Move 2 is waited for only when it lacks little; otherwise the camera stands at Volume, with its words, until it is there. That is a rest at an hour and not a page that hangs
    if (!two) return 'alone'
    ran ||= t; const on = parts[1].from + parts[1].dwell, lack = two.short(Math.max(0, on - scrollY) / pace_(), (parts[2].from - on) / pace_()), waited = q.held ? t - Math.max(ran, q.held) : 0
    return lack <= 0 || lack > 300 - waited ? 'alone' : '' }
  const rule = (t) => {
    if (!mixes() || !one.cam || !one.half) return ''
    // s378. A phone keeps one move on the card, and that is Move 1: counted there, Move 2 never came, and every first visit was held until the last limit, 4 s (main, 26 December). There it counts as soon as it is here from the line. ?try=card: as it was, for comparing
    const line = LINE && single()
    if (!two || two.reach(line) >= 0.5) return 'all'
    // what is still missing of the first half of Move 2, at the pace of the last half second, against the time the hand needs to get there
    const m = two.missing(0.5, line); counts.push([t, m]); while (counts.length > 2 && t - counts[0][0] > 500) counts.shift()
    const [t0, m0] = counts[0], pace = m0 > m ? (t - t0) / (m0 - m) : Infinity, speed = Math.max(1500, q.on ? (q.sum / Math.max(100, t - q.on)) * 1000 : 0), way = parts[1].from + parts[1].dwell - scrollY
    // s381, ?try=nosoon: without it. How long the rest will take is known before Move 2 itself shows a pace: the line from what the films got in the last second, the card from the frames of Move 1, which have just gone there. One after the other and a third more, so that the camera never waits in flight. A phone keeps one move on the card: there only the line counts, as above
    if (SOON) { const due = two.due(0.5), rate = due ? lineOf() : 1, each = line ? 0 : paceOf(two); if (rate && (line || each) && (m * each + (due ? due / rate + 150 : 0)) * 1.33 < 0.8 * (way / speed) * 1000) return 'soon' }
    return m * pace < 0.8 * (way / speed) * 1000 ? 'in time' : ''
  }
  // how long it will probably still take, for the pace of the edge while it is held: from what is there already
  q.time = () => { const at = (n) => performance.getEntriesByName(`between ${n}`)[0]?.startTime, t = performance.now(), asked = at('context there'), need = mixes() ? 0.15 : asked ? Math.max(0.2, 0.75 - (t - asked) / 1000) : 1; return Math.max(need, one.half ? 0 : one.missing(1) * 0.02) }
  let told = ''
  const look = () => {
    if (q.free) return
    const a = filmInto(parts[1]) ?? one, b = filmInto(parts[2]); if (a !== one || b !== two) { one = a; two = b; counts = []; ran = 0 }      // a slow line: the light frames have taken their place (take.js, lighten)
    const t = performance.now(), why = (scrollY > parts[0].dwell + 2 && 'elsewhere') || ready(t) || (broken_() ? 'no card' : q.held && t - q.held > HOLDS ? 'forced' : '')
    // for the checks: what the held page is waiting for
    const what = why ? '' : !mixes() ? 'the program' : !one.cam || !one.half ? 'Move 1' : 'Move 2'; if (what && what !== told) { told = what; performance.mark(`open waits for ${what}`) }
    if (why) q.release(why); else requestAnimationFrame(look)
  }
  const first = () => { asked = performance.now(); if (!awake) { awake = true; ahead() } }
  if (q.on) first(); else q.begin.push(first)
  look()
}

/** Where the visitor stands, as a place of the day: gives a function that says how many px that is once the page has been measured again. */
const here = () => { const y = scrollY, p = parts[Math.max(0, parts.findLastIndex((q) => y >= q.at))], comes = p.i && y < p.from, f = comes ? (y - p.at) / (p.from - p.at) : (y - p.from) / p.dwell; return () => Math.round(comes ? p.at + f * (p.from - p.at) : p.from + f * p.dwell) }

/* ---------- start */
export async function startDay(defs) {
  history.scrollRestoration = 'manual'
  if (tried('place')) where.y = () => (seenAt < 0 ? scrollY : seenAt)
  window.shape?.fix(true)                               // the pictures that ask for the shape of the window are there now, too
  adopt(defs)
  take.ask = (p) => prepare(p, true)
  take.ends = () => (lenis?.isScrolling === 'smooth' ? lenis.targetScroll : null)      // s386: where the page will stand when the hand gives nothing more; null: nobody knows
  take.spots = spots; take.parted = (at) => { comes(at); tick() }; if (EDGE) for (const n of ['pointerover', 'focusin', 'pointerdown']) addEventListener(n, foresee, { passive: true, capture: true }); startTake(parts, (anew) => { tick(); if (anew && now) ahead() })
  // the graphics card was taken away, or is there again: the hours give everything back and begin anew, without it as photographs
  revived(() => { for (const p of parts) { drop(p, true); p.met = false }; if (now) { tick(); prepare(now, true); ahead() } })
  await document.fonts.ready
  measure()
  const ask = location.hash.slice(1), first = parts.find((p) => p.id === ask)
  // a link pressed before this line has been followed by the browser itself; data-at says where in the hour it leads
  const link = window.early?.at
  if (first) scrollTo(0, link?.matches('a[data-at]') && link.hash === location.hash ? first.from + first.dwell * link.dataset.at : first.rest)
  tick()
  if (!env.reduced && !plain) raw()
  html.classList.add('runs', 'hold')   // index.html lets go of `hold` for whoever scrolls before this line
  document.addEventListener('scroll', () => { if (spot() !== seenAt) tick() }, { passive: true })
  addEventListener('popstate', () => go(location.hash.slice(1) || parts[0].id, { push: false }))
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]')
    if (!a || e.ctrlKey || e.metaKey || e.shiftKey) return
    const id = a.getAttribute('href').slice(1)
    if (parts.some((p) => p.id === id)) { e.preventDefault(); go(id, a.dataset.at ? { at: +a.dataset.at } : {}) }      // data-at: a place inside the hour
  })
  // the keyboard may walk into an hour that is not open yet: the page goes there with it, also while it is still on its way to another one
  document.addEventListener('focusin', (e) => {
    if (!e.target.matches(':focus-visible')) return
    const p = parts.find((q) => q.el !== e.target && q.el.contains(e.target)); if (!p) return
    // def.tab: [which controls, the place where one lands for them, from where to where they can be read], in shares of the hour's rest. Without it the resting place of the hour
    const [, at, low, high] = p.def.tab?.find(([s]) => e.target.closest(s)) ?? [], u = (scrollY - p.from) / p.dwell
    if (p === now && (at === undefined ? sight(e.target) : u >= low && u <= high)) return
    jumps++; html.classList.remove('jump'); jumping = true; place(at === undefined ? p.rest : p.from + p.dwell * at); jumping = false      // jumping: the camera stands there at once and does not fly after the focus while the words wait for it
  }, true)              // before the hour itself hears of it
  // Tab goes on into the next hour, and Shift+Tab into the one before. An hour that is not on screen is hidden and could not take the focus, so the nearest hours with something to press can be reached for this one step
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Tab' || e.ctrlKey || e.altKey || store.get('cover')) return
    const at = (parts.find((q) => q.el.contains(document.activeElement)) ?? now).i, reach = (d) => { for (let i = at + d; parts[i]; i += d) if (parts[i].view.querySelector('a[href],button,input')) return parts[i] }
    const list = [reach(1), reach(-1)].filter((p) => p && !p.shown)
    for (const p of list) { prepare(p, true); p.whole?.(); p.view.classList.add('tabbed'); p.view.inert = false }      // inert: it is just being painted unseen (rehearse), and Tab would leave the page
    // where its photograph or its move is still on the line, the page stands at the hour before for a moment: an hour that was hidden again meanwhile would lose the focus, and Tab would begin at the top of the page
    const free = (l) => { const wait = l.filter((p) => !p.shown && p.view.contains(document.activeElement)); for (const p of l) if (!wait.includes(p)) p.view.classList.remove('tabbed'); if (wait.length) setTimeout(free, 100, wait) }
    setTimeout(free, 0, list)
  })
  for (const e of ['wheel', 'touchmove', 'keydown']) addEventListener(e, () => { asked = performance.now() }, { passive: true })
  for (const e of ['touchstart', 'touchend', 'touchcancel']) addEventListener(e, (x) => { hand = x.touches.length > 0; moved = performance.now() }, { passive: true })
  addEventListener('pointerdown', () => { moved = performance.now() }, { passive: true })
  const wake = () => { if (!awake) { awake = true; ahead() } }
  for (const e of ['pointermove', 'pointerdown', 'wheel', 'touchstart', 'keydown', 'scroll']) addEventListener(e, wake, { once: true, passive: true })

  yard.shut = () => lane(true) || crowded(true); yard.first = yearFirst
  wheel(); store.on('motion', renew); lets()
  for (const e of ['wheel', 'keydown', 'pointerdown']) addEventListener(e, wind, { passive: true })
  // a new window size keeps the visitor at the same point of the same hour
  let w0 = wide(), t = 0
  new ResizeObserver(() => { clearTimeout(t); t = setTimeout(() => {
    const back = here(), was = H + V, ways = parts.map((p) => p.from + p.dwell).join()
    measure()
    if (wide() !== w0 || H + V !== was || parts.map((p) => p.from + p.dwell).join() !== ways) { w0 = wide(); scrollTo(0, back()) }
    tick()
  }, 120) }).observe(html)
  // Whoever scrolls one second after the first picture must find everything the first move needs: its frames, the hour behind it and every kind of drawing. So it begins as soon as the first picture
  // stands, in small parts; on a slow line only when somebody touches the page
  if (FLY !== 'old' && !env.reduced && swift() && !(import.meta.env.VITE_DAY && /[?&]teach=late/.test(location.search))) teach()
  prepare(parts[0], true).then(() => { setTimeout(greet, 60); rouse(); setTimeout(ahead, first || swift() ? 60 : 3200) })
  if (import.meta.env.DEV || import.meta.env.VITE_DAY) window.__day = { met: metKinds, parts, go, letMove, tick, measure, store, H: () => H, take, moves, spots, reel: count, head, y: () => seenAt, glides: () => lenis?.isScrolling === 'smooth', hand: () => (lenis ? lenis.hand ?? 'none yet' : 'no spring'), kinds: () => ({ list: KINDS(now.view.querySelector('.still img').currentSrc), draw: (l) => drawKinds(l, async () => {}, frame) }), contexts: () => [glContext(), reelContext()] }
}
