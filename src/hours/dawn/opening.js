// The opening under the hand. The scroll closes the strips behind one straight edge: this morning comes in with the light it has beside the edge, and the sun rises as one layer over all of it. Transforms and opacity only, so it answers before
// the page is awake and before the graphics card is. If the hand comes to the end of the hour before the camera can go, the scroll is held there with some of the way still to go, and that rest runs by the clock.
// The three functions stand by themselves (no imports, nothing from outside): entry-server.jsx writes them into the page as they are, before its scripts; live.js and take.js use the first one, too.

/** f: { W, H: the window, cut: px from its left side where the night ends at rest, way: px of the hour's scroll, lead: px of the next way in which the picture still grows, touch, phone: the upright layout, whose strips are narrow } */
export const openLaw = (f) => {
  const clamp = (x) => Math.min(1, Math.max(0, x)), soft = (x) => { x = clamp(x); return x * x * (3 - 2 * x) }, all = f.cut
  // held at five sixths of the way
  const hold = f.way * 0.833, U = 0.96 * f.way - hold, rest = f.phone ? 24 : Math.min(0.2 * f.W, 0.6 * all)
  // A finger leads the edge visibly at first (a px for each px up to y1; a phone has only 117 px of strips, there it is one for three), then the pace falls evenly to p until y2, and with p the edge closes. A wheel has one pace from the beginning
  const k = Math.min(1, f.H / 760), [a, y1, y2] = f.phone ? [1 / 3, 150 * k, 290 * k] : f.touch ? [1, 60 * k, 140 * k] : [0, 0, 0], D = y2 - y1, p = (all - rest - a * y1 - (a * D) / 2) / (D / 2 + hold - y2)
  const gone = (y) => (y < y1 ? a * y : y < y2 ? a * y - ((a - p) * (y - y1) ** 2) / (2 * D) : a * y1 + ((a + p) * D) / 2 + p * (y - y2))
  return { all, rest, hold,
    /** px the edge has still to go when the scroll stands at y */
    left: (y) => { if (y < hold) return all - gone(Math.max(0, y)); const u = clamp((y - hold) / U); return Math.max(0, rest - p * U * u - (rest - p * U) * u * u) },
    sun: (y) => soft(y / (0.6 * f.way)),
    /** The picture grows with every px of the hand, 0.31 % in a tenth of a window (what the eye needs when nothing else answers), and gathers speed where the camera takes over, so that Move 1 begins at the pace it had before. */
    grow: (y) => 1 + 0.031 * Math.min(f.way + f.lead, Math.max(0, y)) / f.H + 0.0194 * clamp((y - f.way + 0.3 * f.H) / (0.3 * f.H + f.lead)) ** 1.7,
    /** Share of the rest that is gone after t s of a hold that will probably last `time` s: an even pace that would need a quarter longer, slower only when even that is over, and never at its end. */
    clock: (t, time) => { const T = 1.25 * time, k = 0.75 * T; return t < k ? t / T : 0.75 + 0.2 * (1 - Math.exp(-(t - k) / (0.2 * T))) } }
}

/** The layers, in .open: a part of Dawn's picture that React leaves alone, under the shade and the words. d: { set, sizes, rest: { set, share }, edge } */
export const openBuild = async (law, d, box) => {
  const at = document.querySelector('#dawn .open'), scene = at.parentNode, el = (css, into) => { const e = document.createElement('div'); e.style.cssText = `position:absolute;overflow:hidden;pointer-events:none;${css}`; into.append(e); return e }
  // trial: a drawing layer of its own only from here on. Empty, it would make the first picture later
  if (document.documentElement.classList.contains('boxlate')) at.style.willChange = 'transform,opacity'
  // the door is wider than the window: the clock may push it further than the scroll alone
  const door = el('top:0;bottom:0;left:0;width:200%;will-change:transform,translate', at), back = el('left:0;top:0;width:50%;height:100%;overflow:visible;will-change:transform,translate', door)
  // whole px for the box and the rest by transform: the browser rounds a box to the points of the screen, and the picture would then lie up to half a point beside the one that is drawn later
  const photo = (set, w, css = '') => { const i = new Image(), W = Math.ceil(w), H = Math.ceil(box.h); i.alt = ''; i.sizes = d.sizes; i.srcset = set; i.style.cssText = `position:absolute;left:0;top:0;width:${W}px;height:${H}px;max-width:none;transform-origin:0 0;transform:translate(${box.x}px,${box.y}px) scale(${w / W},${box.h / H});${css}`; back.append(i); return i }
  const still = photo(d.rest.set, d.rest.share * box.w), sun = photo(d.set, box.w, 'opacity:0;will-change:opacity'), dusk = photo(d.set, box.w, 'opacity:0;will-change:opacity')
  // the wordmark in two halves that meet at the edge: left of it the inks of the strips, right of it this morning's. Every letter is printed once: two, one over the other, would have heavier rims than the one that stays
  const mark = document.querySelector('.top .mark'), m = mark.getBoundingClientRect(), c = getComputedStyle(mark), half = (left) => { const a = el(`position:fixed;top:0;bottom:0;left:${left};width:200%;z-index:13;visibility:hidden;will-change:transform,translate`, document.body); a.ariaHidden = true; return [a, el(`left:${left === '0' ? 0 : '100%'};top:0;width:50%;height:100%;overflow:visible;will-change:transform,translate`, a)] }, [ink, inkBack] = half('0'), [old, oldBack] = half('-200%'), w = document.createElement('span'), o = document.createElement('span')
  w.textContent = mark.textContent; const lies = `position:absolute;left:${m.left}px;top:${m.top}px;margin:0;padding:${c.padding};font:${c.font};letter-spacing:${c.letterSpacing};white-space:nowrap;color:transparent;`
  w.style.cssText = `${lies}background:var(--ink-dawn) 0 0/100% 100% no-repeat;-webkit-background-clip:text;background-clip:text`; inkBack.append(w)
  o.textContent = mark.textContent; o.className = 'mark strips'; o.style.cssText = `${mark.style.cssText};${lies}`; oldBack.append(o)
  await Promise.all([still, sun, dusk].map((i) => i.decode()))
  // data-opening: what moves under the hand, for whoever measures the answer (the edge, and the picture that grows)
  door.dataset.opening = scene.dataset.opening = ''
  // seen from the first movement on, and the word itself comes back in the same picture in which they go
  let on = false; const seen = (v) => { if (v === on || !ink.isConnected) return; on = v; ink.style.visibility = old.style.visibility = v ? 'visible' : 'hidden'; mark.style.opacity = v ? 0 : '' }, plain = () => { seen(false); ink.remove(); old.remove() }
  return { scene, door, word: o, right: m.right, seen, plain, away: () => { delete scene.dataset.opening; for (const a of [door, back, scene, sun, dusk].flatMap((e) => e.getAnimations())) if (a.id === 'open') a.cancel(); at.replaceChildren(); plain() }, out: [door], home: [back], ink: [ink, old], inkHome: [inkBack, oldBack], suns: [sun], dusks: [dusk] }
}

/** Runs at once, before anything of the page is awake. data: per layout what openBuild needs and { at: where the strips end, eye, way, lead } in shares. */
export function openRun(openLaw, openBuild, data) {
  const html = document.documentElement, now = () => performance.now(), phone = matchMedia('(max-width: 760px) and (max-aspect-ratio: 1/1)').matches, d = data[phone ? 'p' : 'l']
  if (html.dataset.motion !== 'full' || location.hash.length > 1) return
  // on: a hand has moved. free: the camera may go. held: since when the scroll is held. how: 'layers' or 'canvas' (somebody waited until the strips' own drawing was there)
  const q = window.opening = { on: 0, free: '', held: 0, sum: 0, how: '', gone: false, law: null, el: null, begin: [], lifted: [], move: { a: 0, b: 0, t: 0, ms: 0, f: null }, time: () => 1 }, mark = (n) => performance.mark(`open ${n}`)
  const touch = matchMedia('(pointer: coarse)').matches, STEP = 130, THIN = phone ? 16 : 24, PRINT = !/[?&]try=([^&]*,)?(old|noprint)(,|&|$)/.test(location.search) || /[?&]try=([^&]*,)?print/.test(location.search), OWN = /[?&]try=[^&]*printown/.test(location.search); let box = null, s = null, building = null, lastHand = -1e4, lastY = 0, atY = 0, movedAt = -1e4, dir = 1, finger = null, loop = 0, dusk = 0, stood = -1e4
  const pic = (set) => { const i = new Image(); i.fetchPriority = 'low'; i.sizes = d.sizes; i.srcset = set; return i.decode().catch(() => {}) }, photos = Promise.all([pic(d.set), pic(d.rest.set)])
  q.fit = () => {
    const view = document.querySelector('#dawn .view'), S = view.querySelector('.scene'), f = view.querySelector('.frame'), W = S.offsetWidth, H = view.offsetHeight, c = getComputedStyle(f), [x, y, w, h] = [c.left, c.top, c.width, c.height].map(parseFloat)
    const low = H - (parseFloat(getComputedStyle(html).getPropertyValue('--bar')) || 0); box = { x, y, w, h, cut: x + d.edge * w, W, H, W0: innerWidth }; q.way = Math.round(d.way * low); q.law = openLaw({ W, H: low, cut: box.cut, way: q.way, lead: d.lead * low, touch, phone }); if (touch) html.style.setProperty('--hold', `${q.law.hold}px`)
  }
  /** px by which the clock has moved the edge beyond what the scroll did */
  q.off = (t = tick()) => { const m = q.move, u = m.ms ? Math.min(1, Math.max(0, t - m.t) / m.ms) : 1; return m.f ? m.a + m.f(Math.max(0, t - m.t) / 1000) : m.a + (m.b - m.a) * u * (2 - u) }
  // the time of the picture that is being made, for all who draw: a page that was busy would otherwise stand ahead of its own layers
  const tick = () => document.timeline?.currentTime ?? now()
  /** Where a point of the picture stands in the window (px from its left side) after it has grown by g. The eye of the camera stays. */
  const eyeX = () => box.x + d.eye[0] * box.w, seenAt = (x, g) => Math.max(0, eyeX() + (x - eyeX()) * g)
  /** On whole points of the screen: there the two halves of the word meet without a seam, and the page prints the same. Far from the word whole px are enough. */
  const whole = (x) => Math.round(x * devicePixelRatio) / devicePixelRatio, inkBy = (y) => { const x = placed(y, 1); return x > (s?.right ?? 0) + 8 ? Math.round(x) : whole(x) }
  /** Where the ink of the wordmark changes to this morning's (px in the window), also for the page (live.js). */
  q.inkAt = (y = scrollY) => inkBy(y) - whole(q.law.grow(y) * q.off())
  // the edge in the picture, which grows as a whole, and the same edge in the wordmark, which does not
  const sides = () => [[s.out, 1, 0], [s.home, -1, 0], [s.ink, 1, 1], [s.inkHome, -1, 1]], placed = (y, ink) => (ink ? seenAt(q.law.left(y), q.law.grow(y)) : q.law.left(y))
  /** px the edge has still to go, as it is seen */
  q.left = (y = scrollY) => Math.max(0, q.law.left(y) - q.off())
  /** For the checks, whoever draws: where the edges stand, in shares of the picture (e: between the other hours, dawn: where this morning begins), and how far the picture has grown. */
  q.says = () => { const L = q.law; if (!L) return null; const y = scrollY, x = q.left(y), v = (x - box.x) / box.w, moved = y > 0 || q.off() > 0; return { how: q.el && !q.gone && q.how !== 'canvas' ? 'layers' : live() ? 'canvas' : 'still', e: d.at.slice(0, -1).map((a) => (moved ? Math.min(a, v) : a)), dawn: moved ? Math.min(d.edge, v) : d.edge, left: x, grow: L.grow(y), y } }
  const run = (b, ms, f = null) => { q.move = { a: q.off(), b, t: now(), ms, f }; mirror() }
  // what the clock does, given to the compositor as a whole: it goes on when the page is busy
  const mirror = () => {
    const m = q.move; if (!s || !(m.ms || m.f)) return
    const t = now(), long = m.f ? 6000 : Math.max(1, m.t + m.ms - t), n = m.f ? 120 : 20, at = (n) => Array.from({ length: n + 1 }, (_, i) => q.off(t + (long * i) / n)), keys = at(n), fine = at(m.f ? 480 : 160)
    // begins at the very moment for which the page counts it, not when the browser gets to it: both draw the same edge
    for (const [l, k, ink] of sides()) for (const e of l) { const old = e.clock, z = ink ? q.law.grow(scrollY) : 1; e.clock = e.animate(ink ? fine.map((v) => ({ translate: `${-k * whole(z * v)}px 0`, easing: 'steps(1)' })) : { translate: keys.map((v) => `${-k * v}px 0`) }, { id: 'open', duration: long, fill: 'both' }); e.clock.startTime = t; old?.cancel() }
  }
  const sunUp = q.sunUp = (ms) => { if (dusk) return; dusk = now() + ms; if (s) for (const e of s.dusks) e.animate({ opacity: [0, 1] }, { id: 'open', duration: ms, easing: 'ease-in-out', fill: 'both' }) }
  // where the browser can, the scroll itself drives the layers, on the compositor; elsewhere a script does it in every picture
  const paint = (y) => { for (const [l, k, ink] of sides()) for (const e of l) e.style.transform = `translateX(${k * (ink ? inkBy(y) : placed(y, 0))}px)`; for (const e of s.suns) e.style.opacity = q.law.sun(y) }
  const drive = () => {
    s.scene.style.transformOrigin = `${box.x + d.eye[0] * box.w}px ${box.y + d.eye[1] * box.h}px`
    // written in directly, too: an animation that hangs on the scroll does nothing while the page is not yet long enough to scroll, and without a place the door would stand open
    paint(scrollY)
    if (!window.ScrollTimeline || /[?&]try=[^&]*byhand/.test(location.search)) { q.script = true; return }
    const timeline = new ScrollTimeline({ source: html, axis: 'block' }), end = q.way, N = 160, ys = Array.from({ length: N + 1 }, (_, i) => (end * i) / N), o = { id: 'open', timeline, fill: 'both', rangeStart: '0px', rangeEnd: `${end}px` }
    // the word: from one whole point to the next
    const at = [[0, inkBy(0)]], N2 = 400, steps = (a, x, b, z) => { if (x === z) return; if (b - a < 1e-3) { at.push([b / end, z]); return } const m = (a + b) / 2, y = inkBy(m); steps(a, x, m, y); steps(m, y, b, z) }
    for (let i = 1; i <= N2; i++) steps((end * (i - 1)) / N2, inkBy((end * (i - 1)) / N2), (end * i) / N2, inkBy((end * i) / N2)); at.push([1, inkBy(end)])
    for (const [l, k, ink] of sides()) for (const e of l) e.animate(ink ? at.map(([offset, x]) => ({ offset, transform: `translateX(${k * x}px)`, easing: 'steps(1)' })) : { transform: ys.map((y) => `translateX(${k * placed(y, 0)}px)`) }, o)
    for (const e of s.suns) e.animate({ opacity: ys.map(q.law.sun) }, o)
  }
  // The layers are made when a hand comes, or before it as soon as the photographs are there; nobody sees them until the scroll moves
  const build = () => building ??= photos.then(async () => { while (!document.querySelector('#dawn .open') || !document.querySelector('.top .mark') || !document.querySelector('#dawn .still img')?.complete) await new Promise((r) => setTimeout(r, 16)); if (q.gone) return; q.fit(); const x = await openBuild(q.law, d, box); if (q.gone) return x.away(); s = q.el = x; if (OWN && q.one()) document.querySelector('#dawn .still').style.willChange = 'transform'; drive(); mirror(); words(scrollY); if (dusk) { dusk = 0; sunUp(300) } mark('built') })
  build()
  const live = () => !!document.querySelector('#dawn .scene > canvas[data-live]')
  /** The same picture stands under the layers now: they go within one picture, wherever the edge is and whether a hand moves or not. */
  q.lift = () => { if (q.gone) return; q.gone = true; for (const f of q.lifted.splice(0)) f(); s?.away(); s = q.el = null; const a = q.going; q.going = null; if (a) { a.onfinish = null; a.cancel() } for (const e of [at_(), PRINT && print()]) if (e) e.style.transform = ''; if (OWN && print()) print().style.willChange = ''; mark('lifted') }
  const at_ = () => document.querySelector('#dawn .open'), print = () => document.querySelector('#dawn .still')
  /** Do the layers grow as one, their box and not the scene around it? Sharper so, and nothing changes when they begin to go out. On a screen with a broken density they would be too hard: there the scene grows until then. */
  q.one = () => !(devicePixelRatio % 1)
  /** The drawing stands under the layers and the hand rests: from here on at the latest each of the two grows by itself, and the layers go out over it. */
  q.fade = () => { if (q.gone || q.going || !s) return; q.going = at_().animate({ opacity: [1, 0] }, { duration: 400, easing: 'linear', fill: 'both' }); q.going.onfinish = () => q.lift(); q.follow(q.law.grow(scrollY)); for (const f of q.lifted.splice(0)) f(); mark('fades') }
  /** g: how far the picture has grown. Answers whether the layers grow by themselves (core/day.js: then the scene does not). */
  q.follow = (g) => { if (!s || q.gone || !(q.going || q.one())) return false; for (const e of [at_(), PRINT && print()]) if (e) { e.style.transformOrigin = s.scene.style.transformOrigin; e.style.transform = g > 1.00001 ? `scale(${g.toFixed(5)})` : '' } return true }
  /** For the checks: the clock stands still where it is. */
  q.freeze = () => { const v = q.off(); q.pin = true; q.move = { a: v, b: v, t: 0, ms: 0, f: null }; if (s) for (const [l, k, ink] of sides()) for (const e of l) { e.clock?.cancel(); e.style.translate = `${-k * (ink ? whole(q.law.grow(scrollY) * v) : v)}px 0` } return v }
  /** What is left of the strip that the edge is just closing: px on the screen, and where that strip begins. */
  q.strip = (y = scrollY) => { const x = q.left(y), g = q.law.grow(y), low = Math.max(eyeX() * (1 - 1 / g), ...d.at.map((a) => box.x + a * box.w).filter((a) => a <= x)); return { x, low, wide: seenAt(x, g) - seenAt(low, g) } }
  const words = (y) => { html.classList.toggle('opens', y > 1); s?.seen(y > 0 || q.off() > 0) }
  /** The menu prints the word for its slices: the halves go. */
  q.plain = () => s?.plain()
  const step = () => {
    loop = 0; const y = scrollY, t = now(), L = q.law; if (!L) { loop = requestAnimationFrame(step); return }
    if (t - stood < 120) dir = 0; else if (Math.abs(y - lastY) > 0.01) dir = y > lastY ? 1 : -1; lastY = y
    // the page moves as long as it has gone 0.4 px within the last 50 ms, however many pictures a second there are
    if (Math.abs(y - atY) > 0.4) { atY = y; movedAt = t } const moves = t - movedAt < 50; words(y); if (s && q.script) paint(y)
    const m = q.move, off = q.off(t), still = !finger && !moves, idle = still && t - lastHand > 250, runs = !!m.f || (m.ms > 0 && t < m.t + m.ms + 40)
    // on the way back the clock gives back what it had added
    if (dir < 0 && moves && (m.b > 0 || m.f) && y < L.hold - 1) { q.held = 0; run(0, 350); sunUp(500) }
    else if (!q.pin && !q.held && !runs && y > 0 && L.left(y) > 0) {
      // one notch and the hand rests: the edge goes to its end by itself, and the page stands at this morning
      if (idle && dir > 0 && y <= STEP && !(m.b > 0)) { run(L.left(y), 300 + L.left(y)); sunUp(600) }
      // the hand stops further down: the edge stands where it is. Only a strip that is nearly closed is not left standing
      else if (still && t - lastHand > 130) { const p = q.strip(y); if (p.wide > 0.4 && p.wide < THIN) run(off + p.x - Math.max(0, p.low - 0.2), 150) }
    }
    if (q.going) { if (still) { if (q.going.playState === 'paused') q.going.play() } else if (q.going.playState === 'running') q.going.pause() }
    else if (!q.pin && q.how === 'layers' && !q.gone && !q.held && live()) { if (y >= 0.6 * q.way || (dusk && t > dusk + 20)) { if ((y > 0 || !off) && still && !runs && t - lastHand > 130) q.fade() } else sunUp(400) }
    if (y > q.way + 2 * box.H) q.lift()
    if (!idle || q.held || runs || (off > 0 && y <= 0) || (!q.gone && q.how === 'layers' && (y > 0 || (dusk && t < dusk + 8000)))) go(); else if (q.how === 'layers' && !q.gone && !dusk) { sunUp(500); go() }
  }
  const go = () => { loop ||= requestAnimationFrame(step) }
  /** s382. Menu was pressed: the edge does not go to its end by itself under it, it waits where it is until a hand moves the page again. Only a strip that is nearly closed still closes. */
  q.stand = () => { if (q.held || q.gone && !live()) return; stood = now(); dir = 0; const m = q.move; if (!q.pin && !m.f && m.ms && stood < m.t + m.ms) { const v = q.off(); q.move = { a: v, b: v, t: stood, ms: 1, f: null }; mirror() } }
  /** The hand wants to go further than the camera can. The picture has grown by then: its last px (out) lie outside the window, so the edge is never sent there, where nobody would see it move. */
  q.hold = () => { if (q.held || q.free) return; q.held = now(); mark('held'); const L = q.law, time = Math.max(0.15, q.time()), out = eyeX() * (1 - 1 / L.grow(L.hold)), more = Math.max(0, L.rest - q.off() - out); run(L.rest, 0, (u) => more * L.clock(u, time)); sunUp(300); go() }
  /** The camera may go: the rest of the edge closes in 0.2 s, and from here on the hand leads again. */
  q.release = (why) => { if (q.free) return; q.free = why; mark('free ' + why); html.classList.remove('holding'); if (q.held) { q.heldFor = now() - q.held; q.held = 0; run(q.law.left(scrollY), 200); go() } }
  /** What a step of the wheel may still do: px, or null when nothing is held. */
  q.room = (from, by) => { if (q.free || by <= 0 || !q.law || from + by <= q.law.hold) return null; q.hold(); return Math.max(0, q.law.hold - from) }
  const first = () => { if (!q.on) { q.on = now(); q.how = live() ? 'canvas' : 'layers'; if (q.how === 'canvas') q.lift(); mark('hand ' + q.how); for (const f of q.begin) f() } go() }
  addEventListener('wheel', (e) => { if (e.ctrlKey) return; lastHand = now(); if (e.deltaY > 0 && scrollY < q.way) { q.sum += e.deltaY * (e.deltaMode === 1 ? 33 : 1); first() } else go() }, { capture: true, passive: true })
  // before the page has its own wheel the browser scrolls: there the last steps before the hold are taken here. Asked for only when it comes near, because a listener that may stop a wheel makes every step wait for the scripts
  const stop = (e) => { if (q.page || q.free || e.ctrlKey) return; const r = q.room(scrollY, e.deltaY * (e.deltaMode === 1 ? 33 : 1)); if (r !== null) { e.preventDefault(); if (r) scrollBy({ top: r, behavior: 'smooth' }) } }; let near = false
  addEventListener('scroll', () => { const n = !q.free && !q.page && !!q.law && scrollY > q.law.hold - 700; if (n !== near) { near = n; n ? addEventListener('wheel', stop, { passive: false }) : removeEventListener('wheel', stop) } words(scrollY); if (!q.free && q.law && touch && scrollY >= q.law.hold - 2) q.hold(); if (scrollY > 0 && scrollY < q.way + H2()) first() }, { passive: true }); const H2 = () => box?.H ?? 0
  // a finger scrolls by the browser alone: the page is only as long as the hold allows
  if (touch) { html.classList.add('holding'); addEventListener('touchstart', () => { finger = 1; lastHand = now() }, { passive: true }); for (const n of ['touchend', 'touchcancel']) addEventListener(n, () => { finger = null; lastHand = now() }, { passive: true }) }
  // keys, links, the menu and the scroll bar are never held
  addEventListener('keydown', (e) => { if (/^(Arrow(Up|Down)|Page|Home|End| |Tab)/.test(e.key)) q.release('key') }, true); addEventListener('click', (e) => { if (e.target.closest?.('a,button')) q.release('press') }, true); addEventListener('pointerdown', (e) => { if (e.clientX >= html.clientWidth) q.release('bar') }, true)
  addEventListener('resize', () => { if (!box || innerWidth === box.W0) return; q.lift(); if (q.law) q.fit() })
  // if the page itself never comes, nobody is kept here
  setTimeout(() => q.release('time'), 12000)
}
