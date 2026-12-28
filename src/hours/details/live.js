import { env, clamp, mix, soft } from '../../core/env.js'
import { box } from '../../core/gl.js'
import { H as STILL, W as WIDE, MID, beside } from '../colours/frame.js'
import { scene } from '../colours/standing.js'

// In shares of the rest: the lines come over the speaker, then the words; the words go first, then the lines, and midnight finds the picture as dusk did.
const LINES = [0.05, 0.17, 0.86, 0.94], WORDS = [0.16, 0.24, 0.79, 0.86], NEAR = [0.02, 0.17, 0.86, 1]
const NEARER = STILL / 1.45, LID = 0.3002 * STILL
/** ?drill=card: the holes drawn on the graphics card, for comparing. */
const CARD = !!import.meta.env.VITE_DAY && /[?&]drill=card/.test(location.search)
const span = (k, [a, b, c, d]) => Math.min(soft((k - a) / (b - a)), 1 - soft((k - c) / (d - c)))

export default function live(ctx) {
  // --l and --w in style.css are only the resting state without a script
  const holes = ctx.$('.holes'), paper = ctx.$('.paper'), page = ctx.$('.sheetpage'), veil = ctx.$('.veil'), lines = ctx.$('.outline'), come = ctx.$$('.paper .dim,.paper .tag'), v = ctx.view
  let dots = null, head = 88, seen = ''
  /** The camera comes nearer on its own axis, the same still, until the lid stands under the header and the drawing is the main thing. Beside it, or on upright windows under it, the facts have the rock. */
  const view = (r, y) => {
    const k = env.reduced ? 1 : span(y / dwell(), NEAR), c = r[2] / r[3]
    if (beside(c) && !env.phone) {
      const h1 = Math.min(r[3], NEARER), w1 = h1 * c, h = mix(r[3], h1, k), m = Math.abs(r[3] - h1) < 1 ? k : (r[3] - h) / (r[3] - h1)
      return [mix(r[0], clamp(0, WIDE - w1, MID - 0.655 * w1), m), mix(r[1], clamp(0, STILL - h1, LID - (head + 62) / ctx.height * h1), m), h * c, h]
    }
    // low: the part of the picture over the address bar of a phone, everywhere else all of it
    const low = 1 - (ctx.bar ?? 0) / ctx.height, R = r[3] * low, top = LID - r[1], z = (R - (head + (!env.phone ? 62 : r[2] / R < 0.54 ? 74 : 92)) / ctx.height * r[3]) / (R - top)
    if (!k || z <= 1) return r
    const s = 1 / mix(1, z, k), w = r[2] * s, h = r[3] * s, x = MID - w * mix((MID - r[0]) / r[2], 0.5, k)
    return [clamp(0, WIDE - w, x), r[1] + R - h * low, w, h]
  }
  const dwell = () => Math.max(1, ctx.peer('details').dwell)
  const s = scene(ctx, { name: 'dusk2', view })
  // the holes are drawn once per size: as 1,500 strokes they would be redrawn at every step of the change
  const drill = () => {
    if (!dots) return
    const [cw, ch] = box(holes), d = Math.min(devicePixelRatio, 2), w = Math.round(cw * d), h = Math.round(ch * d)
    if (!w || (holes.width === w && holes.height === h)) return
    holes.width = w; holes.height = h; holes.setAttribute('data-live', '')
    const c = holes.getContext('2d', { willReadFrequently: !CARD }), k = w / 1800, t = performance.now()      // by the processor: filled curves would be three programs of their own for the card, built while the camera moves
    c.scale(1, h / 1050 / k); c.fillStyle = '#dfe6f2'; c.beginPath()
    for (let i = 0; i < dots.length; i += 2) { c.moveTo((dots[i] + 1) * k, dots[i + 1] * k); c.arc(dots[i] * k, dots[i + 1] * k, k, 0, 6.2832) }
    c.fill()
    if (import.meta.env.VITE_DAY) window.__drill = [Math.round((performance.now() - t) * 10) / 10, w, h]
  }
  return {
    async load(o) { dots = (await import('./holes.js')).default; drill(); await s.load(o) },
    size() { head = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--head')) || 88; drill(); s.size(); s.lay(paper) },
    box: (y) => s.box(y),
    show: () => s.show(), hide: () => s.hide(),
    progress(p) {
      s.at(p.y); s.lay(paper)
      const l = env.reduced ? 1 : span(p.k, LINES), w = env.reduced ? 1 : span(p.k, WORDS), key = l.toFixed(3) + w.toFixed(3) + p.say.toFixed(3)
      if (key === seen) return
      // straight onto the few things that change: a number handed down would make the browser work out all hundred parts of the page anew at every step
      seen = key; for (const [e, x] of [[veil, 0.475 + 0.105 * l], [holes, l * 0.62], [lines, l], [page, Math.min(p.say, w)], ...come.map((e) => [e, w])]) e.style.opacity = x.toFixed(3)
      page.classList.toggle('off', w < 0.5); v.classList.toggle('drawn', w >= 0.5)
    },
    free() { s.free(); holes.width = 0 },
  }
}
