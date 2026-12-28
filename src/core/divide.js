// The straight edge (SPEC.md, the third of the only three things that may happen): an hour that no camera leads to comes in over the picture that stands, behind one straight edge. From the right when it is later in the day, from the left when it is
// earlier. Both pictures are opaque and stand still; only the place where they meet moves, 0.45 s. The view goes in and everything in it goes the other way by as much, both on the compositor, so nothing is painted on the way.
// For every link outside the menu and for a leap of the scroll that no frames lead over. Its words come once the edge has passed (day.js).
const MS = 450, EASE = 'cubic-bezier(.35,0,.1,1)', Z = 6         // Z: over the canvas of the moves (5), under the header (12)
const cuts = []
/** The edge that came last, or null. { from, to (hours), later } */
export const cut = () => cuts.at(-1) ?? null
/** Where the edge stands, in shares of the window: 0 nothing of the new hour is seen, 1 all of it. */
export const share = (c = cut()) => (c ? c.lead.effect.getComputedTiming().progress ?? +!c.back : 1)
/** Has the edge passed x, in shares of the window from the left? For the ink of the header. */
export const passed = (x, c = cut()) => !c || (c.later ? x >= 1 - share(c) : x <= share(c))
/**
 * from, to: hours ({ i, el, view }). gives: the picture that stands gives way by a tenth of the window (version b); stage: what shows it, the canvas of a move or the hour. done(hour): the edge has passed, or has gone home again; hour: the one that is seen now.
 * Pressed again before that: the way back turns the same edge round; another hour comes in over both.
 */
export const divide = (from, to, { gives = false, stage = from.view, done = () => {} } = {}) => {
  const now = cut()
  if (now && now.from === to && !now.back) { now.back = true; now.done = done; for (const a of now.all) a.reverse(); return now }
  const W = to.view.offsetWidth || innerWidth, later = to.i > from.i, x = later ? W : -W, o = { duration: MS, easing: EASE, fill: 'both' }, run = (e, a, b, own = '') => { const [x0 = '0px', y0 = '0px'] = own && own !== 'none' ? own.split(' ') : []; return e.animate({ translate: [a, b].map((v) => (own ? `calc(${x0} + ${v}px) ${y0}` : `${v}px 0`)) }, o) }
  const c = { from, to, later, back: false, done, all: [], lead: null, began: performance.now() }
  to.el.style.zIndex = Z + cuts.length
  c.all.push(c.lead = run(to.view, x, 0), ...[...to.view.children].map((e) => [e, getComputedStyle(e).translate]).map(([e, own]) => run(e, -x, 0, own === 'none' ? '' : own)))      // what is shifted by its own style stays shifted
  if (gives) c.all.push(run(stage, 0, -x / 10))
  cuts.push(c)
  c.lead.finished.then(() => {
    c.over = true; if (cuts.at(-1) !== c) return               // another one is still coming in over it
    const all = cuts.splice(0); c.done(c.back ? c.from : c.to)   // first the page shows the hour by itself, then the edge is taken away: the same picture
    for (const q of all) { for (const a of q.all) a.cancel(); q.to.el.style.zIndex = '' }
  }, () => {})
  return c
}
/**
 * The same edge, led by the scroll: k 0 nothing of the later hour is seen, 1 all of it. It always comes from the right and goes home there. Whole points of the screen, so that whoever stops half way sees a sharp line.
 * `splits` gives view and children layers of their own (base.css): only their places change. null: nothing divides.
 */
let led = null
export const slide = (to, k, W) => {
  if (led && led.to !== to) { const { view } = led.to; view.classList.remove('splits'); view.style.translate = ''; for (const [e, , was] of led.kids) e.style.translate = was; led = null }
  if (!to) return
  if (!led) { led = { to, x: -1, kids: [...to.view.children].map((e) => { const own = getComputedStyle(e).translate; return [e, own === 'none' ? null : own.split(' '), e.style.translate] }) }; to.view.classList.add('splits') }
  const d = devicePixelRatio || 1, x = Math.round((1 - k) * W * d) / d
  if (x === led.x) return
  led.x = x; to.view.style.translate = `${x}px 0`
  for (const [e, own] of led.kids) e.style.translate = own ? `calc(${own[0]} - ${x}px) ${own[1] ?? '0px'}` : `${-x}px 0`
}
/** At once at the end: the window has another size, or the camera may not move any more. */
export const finish = () => { for (const c of cuts) for (const a of c.all) a.finish() }
