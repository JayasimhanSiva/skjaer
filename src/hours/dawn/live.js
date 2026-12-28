import { env, clamp, soft } from '../../core/env.js'
import { geo } from '../../core/pictures.js'
import { get, set } from '../../core/store.js'
import { HOLD, HOUR, REST, SLICES } from './slices.js'
import { strips } from './strips.js'
import { print } from '../../ui/top.js'
import { drift } from '../../core/take.js'
import { openLaw } from './opening.js'

export default function live(ctx) {
  const list = SLICES[env.o], names = list.map(([n]) => n), at = list.map(([, x]) => x).slice(0, -1), [h0, h1] = HOLD[env.o]
  const img = ctx.$('img'), g = geo('dawn')
  // Where the edges stand when hour i is open: it holds the speaker, the others share what is left
  const open = names.map((_, i) => {
    const l = i ? at[i - 1] : 0, r = i < at.length ? at[i] : 1, L = i ? Math.min(l, h0) : 0, R = i < at.length ? Math.max(r, h1) : 1
    return at.map((x, j) => (j < i ? (x * L) / l : 1 - ((1 - x) * (1 - R)) / (1 - r)))
  })
  const share = names.map(() => 0)          // how far each hour is open now
  const sun = { up: get('risen') ? 1 : REST }; let far = 0
  let s = null, k = 0, y = 0, law = null, aim = -1, wait = 0, rise = null, lies = null
  const q = window.opening

  /** Nothing lies over this drawing: it enlarges itself, from the photograph and not from what it drew before. */
  const own = () => !q || q.gone || !!q.going || q.how !== 'layers' || q.one()
  const place = () => {
    // With the scroll this morning comes over yesterday, the evening and the night, behind one edge (opening.js): the same edge that the layers show while this drawing is not there yet
    if (!env.reduced && lies) law ??= openLaw({ W: ctx.width, H: ctx.low, cut: lies[0] + at.at(-1) * lies[2], way: ctx.self.dwell, lead: 0.1 * ctx.low, touch: matchMedia('(pointer: coarse)').matches, phone: env.phone })
    const left = law ? Math.max(0, law.left(y) - (q?.off() ?? 0)) : 0, x0 = law ? (left - lies[0]) / lies[2] : 9
    // an hour that somebody points at has moved the edges: the one that comes begins where the last of them stands, and goes home with it
    const now = at.map((x, j) => { let v = x; for (let i = 0; i < names.length; i++) if (share[i]) v += share[i] * (open[i][j] - x); return v }), top = x0 + now.at(-1) - at.at(-1), e = y > 0 || q?.off() ? now.map((v) => Math.min(v, left ? top : 0)) : now
    if (!s?.ready) return mark(at)
    // under the layers the whole scene is enlarged (core/day.js), this drawing with it: it must not do it a second time
    s.grow = env.reduced || !own() ? 1 : drift(ctx.self, far); s.eye = ctx.self.def.towards[env.o]; q?.follow?.(s.grow)
    s.edges = s.wide ? e : [...at.slice(0, -1), e.at(-1)]
    s.sun = sun.up
    const seen = s.wide ? e : at.map((x) => Math.min(x, e.at(-1)))
    seen.forEach((x, j) => ctx.view.style.setProperty(`--e${j + 1}`, x.toFixed(4)))
    mark(seen)
  }
  // the wordmark lies on the strips and is printed like the headline. An upright picture begins with the evening
  const seen = (x) => { const X = lies[0] + ctx.self.def.towards[env.o][0] * lies[2]; return env.reduced || !y ? x : Math.max(0, X + (x - X) * drift(ctx.self, far)) }
  const mark = (e) => { if (lies && ctx.active) print(shut() ? null : (env.phone ? [0, ...e] : e).map((x, i) => (env.phone && !i ? -1 : i + (env.phone ? 0 : 1) === names.length - 1 && y > 0 && q?.law && !env.reduced ? q.inkAt(y) : seen(lies[0] + x * lies[2]))).map((v, _, l) => Math.min(v, l.at(-1)))) }
  const shut = () => !!s?.ready && !!law && law.left(y) - (q?.off() ?? 0) <= 0
  const point = (i, ms = 70) => {
    clearTimeout(wait)
    wait = setTimeout(() => {
      if (i === aim) return
      aim = i; ctx.kick()
    }, ms)
  }
  const step = (dt) => {
    let busy = false
    share.forEach((v, i) => {
      const to = i === aim && s.wide && k < 0.04 ? 1 : 0
      if (Math.abs(to - v) < 0.0015) share[i] = to
      else { share[i] = v + (to - v) * (1 - Math.exp(-dt * 6.5)); busy = true }
    })
    if (env.phone && s.wide) { const to = aim >= 0 || share.some((v) => v > 0) ? 1 : 0; if (s.full !== to) { s.full = to > s.full ? Math.min(1, s.full + dt / 0.3) : Math.max(0, s.full - dt / 0.3); busy = true } }
    place()
    return busy
  }
  /** The hour under a point, counted where it stands at rest, as on the ruler. So nothing can flicker while the edges move. */
  const under = (e) => {
    if (k > 0.04 || e.target.closest('.say')) return -1
    const r = ctx.$('.frame').getBoundingClientRect(), x = (e.clientX - r.left) / r.width, i = at.findIndex((a) => x < a)
    return i < 0 ? names.length - 1 : i
  }
  /** Finished stills, or no graphics card: this morning with the first sun already on it, as a picture over its strip. Light that comes up moves nothing. */
  let lit = null, gone = false
  const sunny = async () => {
    const e = new Image(); e.alt = ''; e.src = ctx.pic('dawn'); e.style.cssText = `position:absolute;inset:0;width:100%;height:100%;clip-path:inset(0 0 0 ${at.at(-1) * 100}%)`
    await e.decode().catch(() => { gone = true }); if (gone) return
    const before = get('risen'); ctx.$('.frame').append(lit = e); q?.sunUp?.(400); set({ risen: true }); if (!before) e.animate({ opacity: [0, 1] }, { duration: 400, easing: 'ease-out' })
  }
  const hear = () => {
    const o = { signal: ctx.signal, passive: true }, v = ctx.view
    v.addEventListener('pointermove', (e) => { if (e.pointerType !== 'touch') point(under(e)) }, o)
    v.addEventListener('pointerleave', (e) => { if (e.pointerType !== 'touch') point(-1, 220) }, o)
    // a finger that only scrolls is cancelled by the browser before this counts
    v.addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch') { const i = under(e); point(i === aim ? -1 : i, 130) } }, o)
    v.addEventListener('pointercancel', () => clearTimeout(wait), o)
  }
  return {
    size() { s?.size(); const c = getComputedStyle(ctx.$('.frame')); lies = [c.left, c.top, c.width, c.height].map(parseFloat); law = null; if (s) s.shape = lies.slice(2) },        // not offsetLeft, which is rounded: the move would begin half a pixel beside it,
    async load({ now }) {
      if (env.reduced) return sunny()
      // the first picture is painted before the graphics card is woken, which takes half a second in a fresh browser
      await img.decode?.().catch(() => {})
      const z = strips(ctx, ctx.canvas(), { still: img.currentSrc || ctx.pic('day0'), dawn: ctx.pic('dawn'), dark: ctx.pic('dawn0'), mask: ctx.pic('dawn_sea'), hours: names.slice(0, -1).map((n) => ctx.pic(HOUR[n].pic[env.o] ?? HOUR[n].pic)) })
      s = z; z.shape = lies?.slice(2)
      if (!(await z.load({ now }))) { if (s === z) s = null; z.free(); return gone || sunny() }
      z.step = step
      if (q?.on) { sun.up = 1; set({ risen: true }) }
      // the layers show the sea at rest: the drawing takes over from exactly that picture, and then the sea begins to move
      if (q?.on && !q.gone) { z.wake = 0; q.lifted.push(() => ctx.gsap.to(z, { wake: 1, duration: 1.5, ease: 'sine.inOut' })) }
      // in the picture in which the layers go the enlargement passes from the scene to this drawing, also when nobody scrolls
      if (q && !q.gone) q.lifted.push(() => { ctx.redraw(); ctx.kick() })
      place(); z.draw(0); hear(); if (y > 0) ctx.redraw()
      // Nobody has scrolled yet: the layers of the opening are not needed any more, and their picture has no sun yet. In the same breath in which this drawing is first seen, so that a hand finds one of the two at every moment
      if (q && !q.on && ctx.$('.scene > canvas[data-live]')) q.lift()
      // First sun runs down the speaker, once, and is there within three seconds of opening the page. Nothing else moves unasked.
      if (sun.up < 1) {
        set({ risen: true })
        rise = ctx.gsap.to(sun, { up: 1, duration: clamp(1.3, 2.1, 2.9 - performance.now() / 1000), ease: 'power1.inOut', onUpdate: () => { place(); ctx.kick() } })
        if (k > 0.03) rise.timeScale(4)
      }
      z.widen().then(() => { if (s === z) { place(); ctx.kick() } })
    },
    show: () => s?.show(),
    hide: () => { print(null); s?.hide(); clearTimeout(wait); aim = -1 },
    progress(p) {
      k = p.y / p.dwell; y = p.y; far = p.far ?? p.y
      if (k > 0.03) rise?.timeScale(4)
      if (k > 0.04 && aim >= 0) { clearTimeout(wait); aim = -1 }
      place()
      ctx.kick()
      if (s?.ready) s.draw()
    },
    grows: () => !!s?.ready && own(),
    /** The picture's box in the window: the rendered move begins with exactly this frame. */
    box: () => lies ?? undefined,
    free() { gone = true; lit?.remove(); clearTimeout(wait); rise?.kill(); s?.free(); s = null },
  }
}
