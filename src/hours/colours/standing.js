// The evening's frame once more, in other light: Details and Night, always in Granite. The camera stands where Colours has left it; only the light is another one.
import { env, wide, clamp, soft } from '../../core/env.js'
import { pick } from '../../core/pictures.js'
import { on } from '../../core/store.js'
import { metal } from './metal.js'
import { UPRIGHT, WHOLE, far } from './frame.js'

const WAIT = !!import.meta.env.VITE_DAY && location.search.includes('lamp=wait')      // as until 25 December, for comparing
/** name: the picture. off: the same with the lamp out, lit(): is it on? view(far, y): what of the still the window shows after y px of the rest. */
export function scene(ctx, { name, off, lit = () => true, view = (v) => v }) {
  const cam = ctx.$('.cam'), cut = env.phone ? UPRIGHT : WHOLE
  let m = null, W = 1, H = 1, r0 = null, y = 0, dark = lit() ? 0 : 1, gone = false, there = !off         // there: the picture with the lamp out is on the card
  const fit = () => {
    const cs = getComputedStyle(ctx.view)
    W = ctx.width || wide(); H = ctx.height || innerHeight
    r0 = far(W / H, env.phone, +cs.getPropertyValue('--fx') || 0.5, +cs.getPropertyValue('--fy') || 0, H / (H - (ctx.bar ?? 0)))
  }
  const step = (dt = 0) => {
    const to = lit() || (m && !there) ? 0 : 1
    dark = env.reduced ? to : clamp(0, 1, dark + (to > dark ? dt / 0.22 : to < dark ? -dt / 0.5 : 0))
    if (m) { m.view = view(r0, y); const k = soft(dark); m.wt = [1 - k, k, 0, 0] }
    return dark !== to
  }
  /** What lies on the photograph (the drawing, the picture without the graphics card) moves with it. */
  const lay = (e) => {
    if (!r0 || !e) return
    const v = view(r0, y), z = r0[2] / v[2]
    e.style.transform = Math.abs(z - 1) < 1e-5 ? '' : `translate(${((r0[0] - v[0]) / v[2] * W).toFixed(2)}px,${((r0[1] - v[1]) / v[3] * H).toFixed(2)}px) scale(${z.toFixed(5)})`
  }
  const plain = () => {                                      // no graphics card: the photograph itself
    if (m) return
    lay(cam)
    const img = cam.querySelector('img'), u = off && !lit() ? ctx.pic(off) : ''
    if (u !== (img.dataset.now ?? '')) { img.dataset.now = u; img.closest('picture').querySelectorAll('source').forEach((q) => q.remove()); img.srcset = ''; img.src = u || ctx.pic(name) }
  }
  const stop = on('lamp', () => (m ? ctx.kick() : plain()))
  return {
    lay, box: (at) => { r0 ?? fit(); const v = view(r0, at); return [(cut[0] - v[0]) / v[2] * W, (cut[1] - v[1]) / v[3] * H, cut[2] / v[2] * W, cut[3] / v[3] * H] },
    async load(o) {
      fit(); step(); plain()
      if (env.reduced) return
      const z = metal(ctx, ctx.canvas('.scene canvas'), { a: ctx.pic(name), mask: pick('evening_sea', W, H, 'l'), cut })
      if (!(await z.load(o))) return z.free()
      if (gone) return z.free()
      m = z; m.step = step
      // the hour stands as soon as its own picture is there. The one with the lamp out follows; whoever turns the lamp off in between sees it go out softly when it has come
      if (off) { const more = m.add(1, ctx.pic(off), lit() && !WAIT ? {} : o).then(() => { there = true; if (!gone) ctx.kick() }); if (!lit() || WAIT) await more }
      if (gone) return
      cam.style.transform = ''; step(); m.draw(0); ctx.kick()
      if (ctx.active) m.show()
    },
    size() { fit(); step(); plain() },
    at(px) { y = px; if (r0) { m ? ctx.kick() : plain() } },
    show: () => m?.show(), hide: () => m?.hide(),
    free() { gone = true; stop(); m?.free(); m = null },
  }
}
