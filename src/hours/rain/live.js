import { entry } from '../../core/pictures.js'
import { env } from '../../core/env.js'
import { join } from '../../core/clock.js'
import { get } from '../../core/store.js'
import { FOCUS, drops, LASTS } from './drops.js'
import { stands } from './stands.js'

let met = false                                          // the shell has played once by itself
const PLAY = [0.35, 0.95, 1.25]                          // seconds after the picture stands: one long note and two short ones
const AT = [0.3, 0.75]                                   // places of the hour where the scroll plays a note

export default function live(ctx) {
  const { $ } = ctx, shell = $('.shell'), o = env.o, e = entry('rain_wet', o), stand = stands(o)
  if (!stand) for (const q of [shell, $('.pour p')]) q.classList.remove('still-l', 'still-p')
  let s = null, box = null, now = 0, end = 0, leave = null, last = null, say = 1, tries = []
  /** One note, heard at x, y of the window. The louder it is set in Volume, the higher the drops go. */
  let kept = null                                        // pressed while the pictures were still on their way
  const beat = (x, y, force = 1) => {
    if (stand) return
    if (!s && !env.reduced) { kept = [x, y, force]; return }
    if (!s || env.reduced || !ctx.active) return
    s.hit((x - box[0]) / box[2], (y - box[1]) / box[3], now, force * (0.45 + 0.55 * get('volume')))
    end = now + LASTS; ctx.kick()
  }
  const middle = (force) => beat(ctx.width * (env.phone ? 0.5 : 0.56), ctx.height * 0.46, force)
  shell.addEventListener('click', (q) => (q.detail ? beat(q.clientX, q.clientY) : middle()), { signal: ctx.signal })
  return {
    size() { const W = ctx.width, H = ctx.height, h = Math.max(H, (W * e.h) / e.w), w = (h * e.w) / e.h, [fx, fy] = FOCUS[o]; box = [(W - w) * fx, (H - h) * fy, w, h] },
    async load(opts) {
      if (stand) return                                   // nothing jumps yet (stands.js)
      const z = drops(ctx, $('canvas'))
      if (!(await z.load(opts)) || ctx.signal.aborted) { z.free(); return }
      s = z; ctx.redraw(); if (kept) { const k = kept; kept = null; met = true; requestAnimationFrame(() => beat(...k)) }
    },
    show() {
      leave ??= join((_, dt) => {
        if (!ctx.active || !s) return null
        now += dt
        if (now > end && !s.moving) return false
        s.draw(now); return now < end
      })
      ctx.kick()
    },
    hide() { leave?.(); leave = null; last = null; tries.forEach(clearTimeout); tries = [] },
    // the first time it plays by itself, once
    enter() { if (met || env.reduced) return; tries = PLAY.map((q, i) => setTimeout(() => { met = true; if (say > 0.5) middle(i ? 0.7 : 1) }, q * 1000)) },
    leave() { tries.forEach(clearTimeout); tries = [] },
    progress(p) {
      say = p.say
      if (last !== null) for (const a of AT) if ((last < a) !== (p.k < a)) middle(0.8)
      last = p.k
      s?.draw(now)
    },
    box: () => box ?? undefined,
    free() { s?.free(); s = null },
  }
}
