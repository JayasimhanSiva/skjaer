// The menu: the page itself, cut into its nine hours. The hour you are in draws together and the other eight stand beside it (one above the other in an upright window).
// The slice of the hour you are in is no picture: it is the page itself, moved like the others, so opening begins with nothing but what is already there.
// One thing moves: the sizes of the nine slices. Their sum is always the window. Every slice is a layer as large as the window. Those after the present one lie on the
// one before them, those before it lie on the one after them, so a slice is made narrower by moving its neighbour over it: only transforms, no width, no clip, no layout.
import { get, set, on } from '../core/store.js'
import { current, go, inkOf, onScreen, homeFirst, halt } from '../core/day.js'
import { tried as asked_ } from '../core/env.js'
import { hold } from '../core/clock.js'
import { pace } from '../core/time.js'
import { env, clamp, mix, soft, wide, tried } from '../core/env.js'
import { print, strips, fit } from './top.js'
import made from './slices.json'

// What of its picture a narrow slice shows, as a share of the window: [from the left in a wide window, from the top in an upright one]
const LOOK = { dawn: [0.645, 0.56], volume: [0.55, 0.64], round: [0.62, 0.7], year: [0.6, 0.76], inside: [0.632, 0.6], rain: [0.655, 0.6], colours: [0.8, 0.53], details: [0.755, 0.42], night: [0.76, 0.5] }
const CALM = tried('menu'), BIG = tried('big')
// s357, calm, upright (26 December): the first slice is a little higher and its speaker stands 22 px lower, or "Buy" would lie on the strap; and the words at the top have the same calm ground as in a wide window
if (CALM) LOOK.dawn[1] = 0.543
// s363, upright (26 December): Dawn's slice shows this morning alone, without the strips of the opening (scripts/pictures/slices.mjs); The year shows the lower half of the speaker, where its noon shadow is not cut off beside it
const WORDS = 100, OPEN = CALM ? 780 : 850, CHOOSE = 850, POINT = 10.5, SEEN = 0.62            // ms, and how quickly a slice answers the pointer
// How much shade a name needs in its slice, [wide, upright]. Measured from the slices: python scripts/pictures/dim.py
const DIM = { dawn: [0.48, 0.46], volume: [0.36, 0.54], round: [0.6, 0.62], year: [0.84, 0.72], inside: [0.76, 0.66], rain: [0, 0.32], colours: [0.7, 0.56], details: [0, 0], night: [0, 0.6] }
// the strips of the opening in its picture, as shares of the photograph: its shape, where each strip ends, and its ink
const STRIPS = [{ ar: 1.7143, ends: [0.163, 0.318, 0.491], inks: ['midday', 'evening', 'night', 'dawn'] }, { ar: 0.4615, ends: [0, 0.15, 0.3], inks: ['midday', 'evening', 'night', 'dawn'] }]
const glide = (t) => { const a = t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2; return mix(1 - (1 - t) ** 4, a, 0.62) }
const away_ = (t) => mix(1 - (1 - t) ** 4, glide(t), 0.4)      // opening      // leaves at once, arrives softly

export function createMenu() {
  const nav = document.querySelector('.nine'), top = document.querySelector('.top'), button = top.querySelector('.menu'), skip = document.querySelector('.skip')
  const links = [...nav.querySelectorAll('a')], N = links.length, ids = links.map((a) => a.dataset.id), names = [...nav.querySelectorAll('b')], pics = links.map((a) => a.querySelector('i')), dims = links.map((a) => a.querySelector('s'))
  let state = 'shut', W = 0, H = 0, up = false, L = 0, base = 0, side = 0, head = 0, foot = 0
  let S = Array(N).fill(0), V = Array(N).fill(0), aim = S, here = 0, at = 0, open = 0, move = null, frame = 0, prev = 0, press = null, file = '', done = null, scene = [], over = ['', ''], spots = [0, 0, 0], fading = false, again = false, said = 0, wides = [], inset = 14, small = [], round = 0

  const time = pace(), hush = CALM ? nav.appendChild(document.createElement('u')) : null      // the shade behind the words at the top right
  top.classList.toggle('calm', CALM)
  nav.inert = true                                      // painted ahead of its time, but not for the keyboard

  /* ---------- pictures: the set that is nearest to the shape of this window */
  const load = () => {
    const ar = innerWidth / env.low, k = Object.keys(made.sets).filter((s) => made.sets[s].phone === env.phone).sort((a, b) => Math.abs(Math.log(made.sets[a].ar / ar)) - Math.abs(Math.log(made.sets[b].ar / ar)))[0]
    if (k === file) return done
    file = k
    const side = env.phone || ar < 1 ? 'p' : 'l'
    return done = Promise.all(ids.map(async (id, i) => {
      const im = new Image(); im.alt = ''; im.decoding = 'async'; im.src = `/menu/${made.pics[id][k]}`
      if (!pics[i].firstChild) pics[i].style.backgroundImage = `url(${made.tiny[id][side]})`
      await im.decode().catch(() => {})
      if (file === k) { pics[i].replaceChildren(im); small[i] = null }
    }))
  }

  /* ---------- sizes */
  const measure = () => {
    // H: the high window. On a phone everything to read lies in the low one, and the last slice reaches down behind the address bar
    W = nav.clientWidth; H = env.high; const bar = H - env.low; up = env.low > W; L = up ? H : W; nav.classList.toggle('up', up)
    head = parseFloat(getComputedStyle(nav).getPropertyValue('--head')) || 68; foot = up ? 40 + bar : 0; fit()
    const m = button.getBoundingClientRect(), rem = parseFloat(getComputedStyle(document.documentElement).fontSize), c = top.querySelector('.buy').getBoundingClientRect(); spots = [m.left + m.width / 2, c.left + c.width / 2, c.left - 4 * rem]      // where Close, Buy and the word for the sea stand: asked now, not while things move
    dims.forEach((e, i) => e.classList.toggle('none', !DIM[ids[i]][+up]))
    wides = names.map((b) => b.offsetWidth); inset = names[0].offsetLeft; const longest = Math.max(...wides)
    side = up ? 0 : top.querySelector('.mark').getBoundingClientRect().right + 14
    base = up ? clamp(44, 92, (H - head * 0.8 - foot) * (CALM ? 0.0867 : 0.09)) : Math.min(Math.max(longest + (W > 1000 ? 36 : 14), W * 0.092), W * (W > 1000 ? 0.104 : 0.1))
  }
  /** The nine sizes while slice k is the wide one. */
  const open_ = (k) => { const s = Array(N).fill(base); if (up) { s[0] += head * 0.8; s[N - 1] += foot } else s[0] = Math.max(base, side); s[k] += L - s.reduce((a, b) => a + b, 0); return s }
  const whole = (k) => S.map((_, i) => (i === k ? L : 0))

  /** Where the picture of slice i lies when the slice begins at x and is s wide: its own place (LOOK) in the middle, never past its edge. Alone in the window it lies at 0. */
  const lies = (i, x, s) => clamp(x + s - L, x, x + s / 2 - LOOK[ids[i]][+up] * L)
  const move_ = (e, v) => { e.style.transform = up ? `translate3d(0,${v.toFixed(2)}px,0)` : `translate3d(${v.toFixed(2)}px,0,0)` }
  const draw = (live = true) => {
    let x = 0; const P = [], X = []
    for (let i = 0; i < N; i++) {
      const s = S[i], p = P[i] = lies(i, x, s), at = i < here ? x + s - L : x
      X[i] = x; move_(links[i], i === here ? 0 : at)
      if (i !== here) move_(pics[i], p - at); else if (live) for (const e of scene) e.style.translate = up ? `0 ${p.toFixed(2)}px` : `${p.toFixed(2)}px`
      if (up) { const a = i ? 0 : head * 0.8 * open, b = i === N - 1 ? foot * open : 0; names[i].style.transform = `translate3d(0,${(x + (a + s - b) / 2).toFixed(2)}px,0) translateY(-50%)` } else move_(names[i], x)
      const d = DIM[ids[i]][+up]; if (d) dims[i].style.opacity = (open * d).toFixed(3)
      x += s
    }
    const say = said = move?.shut ? move.said * (1 - soft((move.open - open) / 0.2)) : soft((open - SEEN) / 0.2)       // only where the slices are wide enough for every name
    names.forEach((b, i) => { b.style.opacity = (CALM && !up ? say * soft((S[i] - inset - wides[i]) / 5) : say).toFixed(3) })      // calm: never seen beyond its own slice
    if (hush) hush.style.opacity = soft(open / 0.6).toFixed(3)
    if (live) ink(X, P)
  }
  /** The words of the header take the ink of the slice under them, the wordmark letter by letter. */
  const ink = (X, P) => {
    const of = (i) => (up && !i && open > 0.25 ? 'light' : inkOf(ids[i]).split(' ')[0]), tile = { light: 'night', dark: 'dawn' }, under = (q) => { let i = N - 1; while (i && X[i] > q) i--; return i }
    const words = up ? Array(3).fill(of(under(head / 2))) : CALM ? (open > 0.3 ? Array(3).fill('light') : [of(under(spots[1])), of(under(spots[0])), 'light']) : [of(under(spots[1])), of(under(spots[0])), of(under(spots[2]))]
    if (words.join() !== over.join()) { over = words; set({ cover: ['dark', ...words].join(' ') }) }
    const ends = [], inks = [], dawn = () => {
      // the strips inside the picture of the opening: the living ones where they are now, those of the photograph where they were taken
      const q = STRIPS[+env.phone], w = Math.max(H, W / q.ar) * q.ar, l = (W - w) / 2, e = here === 0 && strips() ? strips() : q.ends.map((v) => l + v * w), off = up ? 0 : P[0], stop = up ? 1e4 : X[1]
      q.inks.forEach((k, n) => { ends.push(Math.min(stop, n < 3 ? e[n] + off : stop)); inks.push(k) })
    }
    if (up) { const i = under(head / 2); if (!i && open <= 0.25 && here === 0) dawn(); else if (!i && open <= 0.25) { ends.push(1e4); inks.push('dawn') } else { ends.push(1e4); inks.push(tile[of(i)]) } }
    else for (let i = 0; i < N && X[i] < 400; i++) { if (S[i] < 0.5) continue; if (i) { ends.push(X[i] + S[i]); inks.push(tile[of(i)]) } else dawn() }
    print(ends.slice(0, -1), inks, true)
  }

  /* ---------- one loop: a movement with a beginning and an end (open, choose, close), or the slices following the pointer */
  const loop = (ms) => {
    frame = 0
    if (!prev) time.rest(); prev = ms; const dt = time.step(ms) / 1000
    let busy = false
    if (move) {
      move.t += dt * 1000                                 // counted in frames that were shown: a late frame makes it longer, never a jump
      const t = clamp(0, 1, move.t / move.ms), e = (move.shut ? glide : away_)(t)      // below 0: the words of the page are leaving
      S = move.from.map((v, i) => mix(v, move.to[i], e)); open = mix(move.open, move.shut ? 0 : 1, e)
      busy = t < 1
      // for the checks: stand still at this many ms after the beginning, together with every fading word
      if ((window.__day?.stop ?? 1e9) <= move.t + (move.wait ?? 0)) { draw(); prev = 0; const l = document.getAnimations(); for (const a of l) a.pause(); __day.stop = null; __day.on = () => { for (const a of l) a.play(); run() }; return }
      if (!busy) { const then = move.then; move = null; V.fill(0); draw(); if (then) { prev = 0; return then() } if (state === 'open') busy = settle(dt) }
    } else busy = settle(dt)
    draw()
    if (busy || move) run()
    else { prev = 0; if (BIG) sharpen() }
  }
  /** All nine follow with the same spring, so their sum stays the window. */
  const settle = (dt) => {
    let far = 0
    for (let i = 0; i < N; i++) { const d = S[i] - aim[i], a = V[i] + POINT * d, q = Math.exp(-POINT * dt); S[i] = aim[i] + (d + a * dt) * q; V[i] = (V[i] - POINT * a * dt) * q; far = Math.max(far, Math.abs(d), Math.abs(V[i]) / 30) }
    if (far < 0.2) { S = [...aim]; V.fill(0); return false }
    return true
  }
  const run = () => { frame ||= requestAnimationFrame(loop) }
  /** The slices with all their points: only when the menu stands, one after the other, and never while something moves. */
  const sharpen = async () => {
    const k = file, n = round, more = made.big, tick = () => new Promise((r) => setTimeout(r, 60)), stands = () => state === 'open' && !frame && !move, gone = () => state !== 'open' || n !== round || k !== file
    if (sharpen.on || !more || env.phone || env.saveData || !stands() || Math.max(W, H * made.sets[k].ar) * devicePixelRatio < 2100) return
    sharpen.on = true
    try {
      for (const i of ids.map((_, i) => i).filter((i) => i !== here && !small[i] && more[ids[i]]?.[k]).sort((a, b) => Math.abs(a - at) - Math.abs(b - at))) {
        const im = new Image(); im.alt = ''; im.decoding = 'async'; im.src = `/menu/${more[ids[i]][k]}`
        if (!(await im.decode().then(() => true, () => false))) continue
        for (let q = 0; q < 2; q = stands() ? q + 1 : 0) { if (gone()) return; await tick() }
        const old = pics[i].firstElementChild; if (!old) continue
        im.style.cssText = 'position:absolute;inset:0'; pics[i].append(im); small[i] = old
      }
    } finally { sharpen.on = false }
  }
  const blunt = () => { round++; small.forEach((old, i) => { if (old && pics[i].contains(old)) pics[i].replaceChildren(old) }); small = [] }
  const start = (m) => { move = { t: 0, from: S, open, said, ...m }; if (m.wait) move.t = -m.wait; if (env.reduced) move.t = move.ms; prev = 0; run() }

  /* ---------- what can be done with it */
  /** The nine layers are painted once, unseen and one after the other, so that opening finds them ready. */
  const warm = async () => {
    if (env.reduced || state !== 'shut') return
    clearTimeout(cold); cold = setTimeout(() => nav.classList.remove('warm'), 8000)
    if (nav.classList.contains('warm')) return
    await load(); if (state !== 'shut') return
    measure(); here = ids.indexOf(current().id); S = open_(here); open = 0; stack(); draw(false)
    links.forEach((a) => a.classList.add('later')); nav.classList.add('warm')
    for (const a of links) {
      for (let y = -1; y !== scrollY && state === 'shut';) { y = scrollY; await new Promise((r) => setTimeout(r, 50)) }      // never while somebody scrolls
      a.classList.remove('later')
    }
  }
  let cold = 0
  /** Which layer lies on which: the present hour lowest, the others in steps away from it. */
  const stack = () => links.forEach((a, i) => { a.style.zIndex = i === here ? 0 : i > here ? i : 2 * N - i; a.classList.toggle('live', i === here) })
  let called = false                                    // Close was pressed before the first slice stood there
  const show = async () => {
    if (state !== 'shut') return
    state = 'open'; called = false; clearTimeout(cold); halt()
    const back = asked_('kept') ? null : homeFirst(); if (back)      // ?try=kept: the slice of the present hour is the page itself, so a chosen finish stays in it and the press is answered at once
      await back; if (called) { state = 'shut'; return }                                        // a finish chosen by hand goes back to the hour's own picture first, then the slices come
    const ready = nav.classList.contains('warm')
    load(); if (!ready || W !== Math.round(wide()) || H !== env.high) measure()
    here = at = ids.indexOf(current().id); mark(); S = whole(here); V.fill(0); open = 0; aim = open_(here)
    links.forEach((a, i) => (i === here ? a.setAttribute('aria-current', 'location') : a.removeAttribute('aria-current')))
    scene = onScreen(); for (const e of scene) { e.classList.remove('back'); e.classList.add('bare') }      // the other hours are hidden anyway
    over = ['', '']; stack(); links.forEach((a) => a.classList.remove('later')); nav.classList.add('on'); nav.classList.remove('warm')
    nav.inert = false; button.setAttribute('aria-expanded', 'true'); button.setAttribute('aria-label', 'Close the menu')
    hold(true); top.classList.add('open'); draw()
    // the graphics card gets the nine pictures before anything moves, and the keyboard comes over one picture later
    if (!env.reduced) for (let i = 0; i < (ready ? 1 : 2); i++) await new Promise((r) => requestAnimationFrame(r))
    if (state !== 'open') return
    skip.inert = true; for (const e of scene) e.inert = true
    if (!nav.contains(document.activeElement)) links[at].focus({ preventScroll: true })
    if (!move) start({ to: aim, ms: OPEN, wait: WORDS })
  }
  const mark = () => names.forEach((b, i) => { b.classList.toggle('at', i === at); if (state !== 'leaving') b.classList.remove('down') })
  const point = (i) => { if (state !== 'open' || i === at || i < 0) return; at = i; mark(); aim = open_(i); if (move) move.to = aim; else run() }
  /** Slice k takes the whole window, and behind it the page is already there. */
  const leave = (k, away, at, then) => {
    if (state !== 'open' || !nav.classList.contains('on')) return
    state = 'leaving'; nav.classList.add('leaving'); top.classList.add('leaving'); button.setAttribute('aria-expanded', 'false'); button.setAttribute('aria-label', 'Menu')      // the word answers the press, not the end of the movement
    start({ to: whole(k), ms: away ? CHOOSE : open ? Math.max(280, CHOOSE * open) : 1, shut: true, then: async () => {
      const alone = k === here                            // it was the page itself all the time: only its words come back
      if (away) await go(ids[k], { cut: true, focus: false, at, then })
      for (const e of scene) e.style.translate = ''
      const views = scene.map((e) => { e.inert = false; return e }); scene = []
      for (const v of views) { v.classList.remove('bare'); v.classList.add('back') }
      setTimeout(() => views.forEach((v) => v.classList.remove('back')), 260)
      set({ cover: null }); hold(false)
      nav.inert = true; skip.inert = false; button.setAttribute('aria-expanded', 'false'); button.setAttribute('aria-label', 'Menu')
      if (away) { const e = current().el; e.tabIndex = -1; e.focus({ preventScroll: true }) } else button.focus({ preventScroll: true })
      top.classList.remove('open', 'leaving')
      const end = () => { nav.classList.remove('on', 'leaving'); state = 'shut'; if (BIG) blunt(); if (again) { again = false; show() } }      // pressed meanwhile
      if (env.reduced || alone) return end()
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))
      fading = true
      nav.animate({ opacity: [1, 0] }, { duration: 260, easing: 'ease-out', fill: 'forwards' }).finished.then((a) => { fading = false; end(); a.cancel() })
    } })
  }
  const close = () => { if (state === 'open' && !nav.classList.contains('on')) called = true; else leave(here, false) }

  /* ---------- pointer, finger, keys */
  const under = (e) => { let q = up ? e.clientY : e.clientX; for (let i = 0; i < N; i++) { q -= S[i]; if (q < 0) return i } return N - 1 }
  nav.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'mouse') { if (!move || open > 0.5) point(under(e)); return }
    if (press?.id !== e.pointerId) return
    if (Math.hypot(e.clientX - press.x, e.clientY - press.y) > 10) press.far = true
    if (press.far) point(under(e))
  })
  // A slice answers from the moment its name is seen, and it is the one that lay under the finger when it came down: while the menu opens they still move
  let meant = -1
  const readable = () => env.reduced || (!move?.shut && open > SEEN)
  nav.addEventListener('pointerdown', (e) => { meant = readable() ? under(e) : -1; names.forEach((b, i) => b.classList.toggle('down', i === meant)); press = { id: e.pointerId, x: e.clientX, y: e.clientY, far: false, touch: e.pointerType !== 'mouse' }; if (press.touch) nav.setPointerCapture(e.pointerId) })
  nav.addEventListener('pointerup', (e) => { const p = press; press = null; if (!p?.touch || p.id !== e.pointerId) return; const k = p.far && readable() ? under(e) : meant; if (k >= 0) leave(k, true) })
  nav.addEventListener('pointercancel', () => { press = null; for (const b of names) b.classList.remove('down') })
  nav.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse' && !nav.contains(document.activeElement)) point(here) })
  nav.addEventListener('click', (e) => { const a = e.target.closest('a'); if (!a || e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); e.stopPropagation(); const k = e.detail ? meant : links.indexOf(a); if (k >= 0) leave(k, true) })
  nav.addEventListener('focusin', (e) => point(links.indexOf(e.target.closest('a'))))
  document.addEventListener('keydown', (e) => {
    if (state !== 'open') return
    const i = links.indexOf(document.activeElement), d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]
    if (e.key === 'Escape') { e.preventDefault(); close() }
    else if (d) { e.preventDefault(); links[clamp(0, N - 1, (i < 0 ? at : i) + d)].focus({ preventScroll: true }) }
    else if (e.key === 'Home' || e.key === 'End') { e.preventDefault(); links[e.key === 'End' ? N - 1 : 0].focus({ preventScroll: true }) }
    else if (e.key === 'PageDown' || e.key === 'PageUp' || (e.key === ' ' && i >= 0)) e.preventDefault()
  }, true)
  for (const el of [nav, top]) for (const n of ['wheel', 'touchmove']) el.addEventListener(n, (e) => { if (state !== 'shut') { e.preventDefault(); e.stopPropagation() } }, { passive: false })
  addEventListener('resize', () => { if (state === 'shut') return; load(); measure(); aim = open_(at); V.fill(0); if (move) move.to = state === 'open' ? aim : whole(move.to.indexOf(Math.max(...move.to))); else S = [...aim]; draw() })

  // the sea stops at a word, for the whole visit
  const sea = top.querySelector('.sea')
  sea.addEventListener('click', () => set({ sea: !get('sea') }))
  on('sea', (v) => { try { v ? sessionStorage.removeItem('skjaer-sea') : sessionStorage.setItem('skjaer-sea', 'still') } catch { /* no storage: it holds until the page is left */ } })

  /** Buy in the header while the menu is open: it closes over the evening and stands at the four finishes. false: the menu is shut, the link goes its own way. */
  const buy = (at, then) => { if (state === 'shut') return false; if (state === 'open') { if (nav.classList.contains('on')) leave(ids.indexOf('colours'), true, at, then); else { called = true; return false } } return true }
  return { buy, toggle: () => (state === 'shut' ? show() : state === 'open' ? close() : (again = !again)), warm, load, get state() { return state }, get moving() { return !!((frame && !(move?.t <= 0)) || fading) }, sizes: () => S, ids }
}
