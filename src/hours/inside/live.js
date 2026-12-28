import { env, clamp, mix, soft, tried } from '../../core/env.js'
import { sea } from '../../core/sea.js'
import { join } from '../../core/clock.js'
import { entry, geo } from '../../core/pictures.js'
import { cover, close, nearer } from './place.js'
import { PARTS } from './parts.js'
import { tried as trial } from '../../core/env.js'

// In screens of scroll since the hour stands alone (there are 1.7): you come nearer, the edge passes, the parts are named, the edge comes back.
const NEAR = [0, 0.42], OPEN = [0.26, 0.56], NAMES = 0.5, ONE = [0.52, 1.3], SHUT = [1.33, 1.6]
/** s425. Chrome sent the photograph to the card when it first painted it, in the middle of the flight that ends here, though the canvas over it showed the same picture already. So on computers it is not painted while the canvas is there (style.css, data-covered). ?try=coverlate: as it was, for comparing. */
const COVERED = !tried('coverlate')
// ?try=hush: the headline and the edge together with the engine's --say, never instead of it: set alone they were there from the start and shone through the last frames of the flight
const HUSH = tried('hush'), hushed = (v) => (HUSH ? `min(var(--say),${v})` : v)
const ramp = ([a, b], y) => clamp(0, 1, (y - a) / (b - a))
// s407. The scroll says which name is meant, the clock makes the change, always to its end: nobody can stop between two names. In seconds: a name goes, comes, comes beside the speaker, the soft light. TURNS: how fast the line turns (it is there after 0.3 s). SHAKE: so much of a name's way a finger may tremble at the border
const GO = 0.1, COME = 0.18, BESIDE = 0.3, MIST = 0.35, TURNS = 26, SHAKE = 0.04, TIMED = !tried('scrolllabels')
// ?try=pass: beside the speaker each part is named when the edge has passed it
const PASS = trial('pass')
// With room for the names beside the speaker the edge goes evenly and slowly through the parts, each of which is named as it passes (parts.js), and quicker before and after: [screens, how far open].
const SLOW = [[0.24, 0], [0.42, 0.335], [0.98, 0.7], [1.12, 1]]
const slowly = (y) => {
  const i = SLOW.findIndex(([a], n) => n && y < a); if (i < 0) return 1
  const [[a, p], [b, q]] = [SLOW[i - 1], SLOW[i]], even = (SLOW[2][1] - SLOW[1][1]) / (SLOW[2][0] - SLOW[1][0]) * (b - a), k = clamp(0, 1, (y - a) / (b - a)), s = i === 1 ? 0 : even, e = i === 3 ? 0 : even
  return p + s * k + (3 * (q - p) - 2 * s - e) * k * k + (s + e - 2 * (q - p)) * k ** 3
}

export default function live(ctx) {
  const { $, $$, view } = ctx, scenes = $$('.scene'), gone = $('.gone'), inner = gone.firstElementChild, title = $('.half'), blade = $('.blade'), line = $('.blade i'), knob = $('.blade span'), input = $('.blade input'), grab = $('.grab'), mist = $('.mist'), reach = $('.reach'), [v, h, hin, dot] = reach.children
  const parts = PARTS.map((p, i) => { const li = $$('.inner li')[i]; return { ...p, li, out: li.children[0], in: li.children[1], dot: li.children[2], text: li.children[3], title: li.querySelector('h3') } })
  const phone = parts, order_ = [...parts].sort((a, b) => a.pass - b.pass), inner_ = $('.inner')
  view.classList.toggle('passes', PASS && !env.reduced)
  let s = null, c = null, n = null, m = null, one = false, y = 0, open = 0, hand = null, press = null, last = null, leave = null, was = '', foot = 0, pad = 0, there = false, fresh = true
  const W = () => ctx.width, H = () => ctx.height, g = geo('inside'), span = g.x1 - g.x0, EDGES = [g.x0 - 0.035 * span, g.x1 + 0.1 * span]
  /** Shares of the wide picture, which the list of parts uses, in the picture of this window. */
  const px = (u) => (env.o === 'p' ? g.x0 + ((u - 0.5338) / (0.6675 - 0.5338)) * span : u)
  const X = (u) => c.x(u) * m.z + m.x, Y = (w) => c.y(w) * m.z + m.y

  if (import.meta.env.VITE_DAY && COVERED) {
    const e = $('canvas'); let on = false; const look = () => { const now = e.hasAttribute('data-live') && 'covered' in view.dataset; if (now !== on) { on = now; performance.mark(`reel photo ${on ? 'covered' : 'shown'} inside`) } }, eye = new MutationObserver(look)
    eye.observe(e, { attributes: true, attributeFilter: ['data-live'] }); ctx.signal.addEventListener('abort', () => { look(); eye.disconnect() })
  }
  const size = () => {
    view.toggleAttribute('data-covered', COVERED && !env.phone)
    const cs = getComputedStyle(view)
    c = cover(W(), H(), +cs.getPropertyValue('--fx') || 0.5, +cs.getPropertyValue('--fy') || 0); n = close(c, W(), H(), parseFloat(cs.getPropertyValue('--sill')) || 16, parseFloat(cs.getPropertyValue('--head')) || 88); m = nearer(n, 1)
    // the names stand at the height of their part, and never closer to each other than they are tall
    pad = title.offsetLeft; const left = X(g.x0), right = X(g.x1 + 0.055 * span)
    for (const p of parts) { p.x = X(px(p.at[0])); p.y = Y(p.at[1]) }
    if (env.phone) for (const p of phone) { if (p.hand) { p.x = X(px(p.hand[0])); p.y = Y(p.hand[1]) } }
    else for (const side of ['l', 'r']) {
      // inside on the left, close to the speaker, so that name and part are seen as one; the outside on its right
      const list = parts.filter((p) => p.side === side), gap = clamp(26, 56, W() * 0.036), start = side === 'l' ? left - gap : right + gap, room = side === 'l' ? start - pad : W() - start - pad
      for (const p of list) {
        p.li.style.display = side === 'r' && room < 150 ? 'none' : ''      // no room: the names inside matter more
        p.text.style.maxWidth = `${Math.max(120, room)}px`
        p.text.style.transform = `translate(${start.toFixed(1)}px,${(p.y - p.title.offsetHeight / 2).toFixed(1)}px)${side === 'l' ? ' translateX(-100%)' : ''}`
        const a = side === 'l' ? start + 12 : right - 0.055 * span * c.w * m.z, b = side === 'l' ? left : start - 12
        p.out.style.width = `${Math.max(0, b - a).toFixed(1)}px`; p.out.style.left = `${a.toFixed(1)}px`; p.in.style.width = `${Math.max(0, side === 'l' ? p.x - left : a - p.x).toFixed(1)}px`; p.in.style.left = `${(side === 'l' ? left : p.x).toFixed(1)}px`
        p.out.style.top = p.in.style.top = `${Math.round(p.y)}px`; p.dot.style.transform = `translate(${p.x.toFixed(1)}px,${Math.round(p.y)}px)`
      }
      if (side === 'l') { const top = Y(g.shore) - 0.05 * H(); mist.style.cssText = `left:0;width:${start + 90}px;top:${top}px;height:${Y(g.base) - top + 110}px` }
      one = list.some((p, i) => i && p.y - list[i - 1].y < p.text.offsetHeight + 4) || (side === 'r' && one)
    }
    if (env.phone) one = true
    view.classList.toggle('one', one); inner_.classList.toggle('each', PASS && !one && !env.reduced)
    if (PASS && !one && !env.reduced) for (const p of parts) p.li.style.opacity = p.in.style.transform = p.out.style.transform = ''
    grab.style.cssText = `left:${X(EDGES[0]) - 24}px;width:${X(EDGES[1]) - X(EDGES[0]) + 48}px;top:${Y(g.top) - 20}px;height:${Y(g.base) - Y(g.top) + 76}px`
    line.style.top = `${(Y(g.top) - 26).toFixed(1)}px`; line.style.height = `${(Y(g.base) - Y(g.top) + 52).toFixed(1)}px`; knob.style.top = input.style.top = `${(Y(g.base) + 26).toFixed(1)}px`
    if (env.phone) { v.style.left = `${pad + 1}px`; dot.style.top = h.style.top = hin.style.top = '0px'; hin.style.left = h.style.left = `${pad + 1}px` }
    was = told.key = ''; told.line = 0      // a new size: the line stands at its part at once
  }

  /* s407: how far each name is there, which one is meant, where the line is */
  const there_ = parts.map(() => 0), told = { i: 0, head: 1, mist: 0, line: 0, x: 0, y: 0, vx: 0, vy: 0, key: '' }
  const step = (v, to, dt, up, down) => (v < to ? Math.min(to, v + dt / up) : Math.max(to, v - dt / down))
  /** dt in seconds; Infinity: at once. Returns true while something is still on its way. */
  const names = (dt) => {
    const at = mix(EDGES[0], EDGES[1], open), n = parts.length, lone = env.phone || one, by = !lone && hand !== null, now = dt === Infinity
    const over = y > SHUT[0] - 0.05, on = y >= ONE[0] && !over, turn = clamp(0, n - 0.001, ramp(ONE, y) * n)
    // nothing of this may stand while the camera moves: at both ends of the hour the scroll takes away what the clock has not
    const cap = soft(ramp([0, 0.1], y)) * (1 - soft(ramp([SHUT[0] - 0.05, SHUT[0]], y))), headCap = env.phone ? 1 - soft(ramp([ONE[0], ONE[0] + 0.1], y)) : 1 - soft(ramp([SHUT[0] + 0.06, SHUT[0] + 0.18], y))
    if (now || turn < told.i - SHAKE || turn > told.i + 1 + SHAKE) told.i = Math.floor(turn)        // the last one named; whatever was passed on the way is left out
    let more = false
    if (env.phone) {
      // the line runs from wherever it is to the part that is named now
      const p = parts[told.i]
      if (now || told.line < 0.02) { told.x = p.x; told.y = p.y; told.vx = told.vy = 0 }
      else {
        const f = Math.exp(-TURNS * dt)
        for (const [a, v, to] of [['x', 'vx', p.x], ['y', 'vy', p.y]]) { const d = told[a] - to, c = told[v] + TURNS * d; told[a] = to + (d + c * dt) * f; told[v] = (told[v] - TURNS * c * dt) * f }
        if (Math.abs(told.x - p.x) + Math.abs(told.y - p.y) < 0.1 && Math.abs(told.vx) + Math.abs(told.vy) < 4) { told.x = p.x; told.y = p.y; told.vx = told.vy = 0 } else more = true
      }
      told.line = cap ? step(told.line, +on, dt, COME, GO) : 0; if (told.line !== +(on && cap > 0)) more = true
    }
    const near = !env.phone || Math.abs(told.y - parts[told.i].y) < 10
    // the headline of the phone makes room first, and a name comes only when the one before it has gone and the line is with its part
    const head = env.phone ? +(y < ONE[0]) : +(y < SHUT[0] + 0.06)
    told.head = now ? head : headCap ? step(told.head, env.phone && there_.some((v) => v > 0.02) ? 0 : head, dt, COME, GO) : 0
    if (told.head !== head && headCap) more = true
    parts.forEach((p, i) => {
      const to = !cap || over ? 0 : lone ? +(on && i === told.i) : +(by || y > NAMES + i * 0.05 + 0.07), free = !lone || (near && (!env.phone || told.head < 0.02) && there_.every((v, j) => j === i || v < 0.02))
      if (!cap) there_[i] = 0; else if (now || to < there_[i] || free) there_[i] = step(there_[i], to, dt, lone ? COME : BESIDE, GO)
      if (there_[i] !== to) more = true
    })
    const m_ = env.phone || over ? 0 : +(y > NAMES + 0.11); told.mist = step(told.mist, m_, dt, MIST, MIST); if (told.mist !== m_) more = true

    const key = [at.toFixed(4), cap.toFixed(3), headCap.toFixed(3), told.head.toFixed(3), told.mist.toFixed(3), told.line.toFixed(3), told.x.toFixed(1), told.y.toFixed(1), ...there_.map((v) => v.toFixed(3))].join()
    if (key === told.key) return more
    told.key = key
    parts.forEach((p, i) => {
      const bare = soft(clamp(0, 1, (at - px(p.at[0]) + (p.side === 'r' && !env.phone ? 0.12 * span : 0)) / (0.05 * span))), see = bare * soft(there_[i])
      p.li.style.opacity = (see * cap).toFixed(3); if (!env.phone) p.out.style.transform = p.in.style.transform = `scaleX(${see.toFixed(4)})`
    })
    if (env.phone) {
      const top = foot, from = pad + 1, edge = X(g.x0), lx = told.x, ly = told.y
      reach.style.opacity = `min(var(--say),${(cap * soft(told.line) * soft(clamp(0, 1, (at - px(0.56)) / (0.1 * span)))).toFixed(3)})`; v.style.transform = `translateY(${top}px) scaleY(${(ly - top).toFixed(1)})`
      h.style.transform = `translateY(${ly.toFixed(1)}px) scaleX(${(edge - from).toFixed(1)})`; hin.style.transform = `translate(${(edge - from).toFixed(1)}px,${ly.toFixed(1)}px) scaleX(${Math.max(0, lx - edge).toFixed(1)})`; dot.style.transform = `translate(${lx.toFixed(1)}px,${ly.toFixed(1)}px)`
    }
    title.style.opacity = hushed((headCap * soft(told.head)).toFixed(3)); mist.style.opacity = (cap * soft(told.mist)).toFixed(3)
    return more
  }

  /** Where the hand or the scroll wants the edge: 0 whole, 1 open. */
  const goal = () => (hand ?? (env.reduced ? 1 : (one || !PASS ? soft(ramp(OPEN, y)) : slowly(y)) * (1 - soft(ramp(SHUT, y)))))
  const draw = () => {
    const k = env.reduced ? 1 : soft(ramp(NEAR, y)); m = nearer(n, k)
    const t = m
    for (const e of scenes) e.style.transform = `matrix(${t.z.toFixed(5)},0,0,${t.z.toFixed(5)},${t.x.toFixed(2)},${t.y.toFixed(2)})`
    if (s) { s.near = [t.x / W(), t.y / H(), t.z]; s.over = c.over; s.draw() }

    const at = mix(EDGES[0], EDGES[1], open), q = clamp(0, 1, (at - g.box[0]) / (g.box[2] - g.box[0])), key = `${q.toFixed(4)} ${y.toFixed(4)} ${hand !== null}`
    if (key === was) return
    was = key
    gone.style.transform = `translateX(${((q - 1) * 100).toFixed(3)}%)`; inner.style.transform = `translateX(${((1 - q) * 100).toFixed(3)}%)`; gone.style.visibility = open > 0.001 ? '' : 'hidden'
    const held = env.reduced ? 1 : soft(ramp([OPEN[0], OPEN[0] + 0.06], y)) * (1 - soft(ramp([SHUT[1] - 0.05, SHUT[1]], y)))
    blade.style.opacity = hushed(held.toFixed(3)); grab.style.visibility = held > 0.5 ? '' : 'hidden'; there = held > 0.9
    const to = `translateX(${(c.x(at) * m.z + m.x).toFixed(1)}px)`; knob.style.transform = input.style.transform = to
    // quite open there is nothing left to cut: the line draws back to its knob, out of the way of the names
    line.style.transform = `${to} scaleY(${mix(1, 0.09, soft(ramp([0.9, 1], open))).toFixed(4)})`
    const say = document.activeElement === input && hand !== null ? hand : open         // the keys count from where the edge is going, not from where it is on the way
    input.value = Math.round(say * 100); input.setAttribute('aria-valuetext', say < 0.02 ? 'closed' : say > 0.98 ? 'open' : `${Math.round(say * 100)} percent open`)

    if (TIMED && !env.reduced && !(PASS && !one)) return void names(fresh || !ctx.active ? Infinity : 0)
    // the headline of the phone stays until the first name takes its place
    // the names: beside the speaker they come one after the other and stay; where there is no room only one is there at a time
    const end = env.reduced ? 1 : 1 - soft(ramp([SHUT[0] - 0.05, SHUT[0]], y)), list = env.phone ? phone : parts, turn = clamp(0, list.length - 0.001, ramp(ONE, y) * list.length), begun = env.reduced ? 1 : soft(ramp([ONE[0], ONE[0] + 0.03], y))
    if (PASS && !one && !env.reduced) {
      const now = order_.findLast((p) => at >= px(p.pass))
      for (const p of order_) { p.li.classList.toggle('on', at >= px(p.pass)); p.li.classList.toggle('now', p === now) }
    } else list.forEach((p, i) => {
      const bare = soft(clamp(0, 1, (at - px(p.at[0]) + (p.side === 'r' && !env.phone ? 0.12 * span : 0)) / (0.05 * span)))
      const come = one ? begun * (env.reduced ? +(Math.floor(turn) === i) : soft(clamp(0, 1, (turn - i) / 0.05 + 1)) * (i === list.length - 1 ? 1 : soft(clamp(0, 1, (i + 0.94 - turn) / 0.05)))) : env.reduced || hand !== null ? 1 : soft(ramp([NAMES + i * 0.05, NAMES + i * 0.05 + 0.14], y))
      const see = bare * end * come
      p.li.style.opacity = see.toFixed(3)
      if (env.phone) return
      const far = env.reduced ? 1 : come * bare
      p.out.style.transform = p.in.style.transform = `scaleX(${far.toFixed(4)})`
    })
    if (env.phone) {
      // one line for all of them: it runs down beside the speaker and turns to the part that is named
      const i = Math.floor(turn), e = env.reduced ? 0 : soft(clamp(0, 1, (turn - i - 0.76) / 0.24)), p = list[i], r = list[Math.min(i + 1, list.length - 1)], ly = mix(p.y, r.y, e), lx = mix(p.x, r.x, e), top = foot, from = pad + 1, edge = X(g.x0)
      const see = end * (env.reduced ? 1 : soft(ramp([ONE[0], ONE[0] + 0.05], y))) * soft(clamp(0, 1, (at - px(0.56)) / (0.1 * span)))
      reach.style.opacity = see.toFixed(3); v.style.transform = `translateY(${top}px) scaleY(${(ly - top).toFixed(1)})`
      h.style.transform = `translateY(${ly.toFixed(1)}px) scaleX(${(edge - from).toFixed(1)})`; hin.style.transform = `translate(${(edge - from).toFixed(1)}px,${ly.toFixed(1)}px) scaleX(${Math.max(0, lx - edge).toFixed(1)})`; dot.style.transform = `translate(${lx.toFixed(1)}px,${ly.toFixed(1)}px)`
    }
    title.style.opacity = !env.phone ? (env.reduced ? '' : hushed((1 - soft(ramp([SHUT[0], SHUT[0] + 0.12], y))).toFixed(3))) : hushed((1 - (env.reduced ? 1 : soft(ramp([ONE[0] - 0.035, ONE[0]], y)))).toFixed(3))
    mist.style.opacity = env.phone ? 0 : (end * (env.reduced ? 1 : soft(ramp(one || !PASS ? [NAMES - 0.02, NAMES + 0.24] : [SLOW[0][0], SLOW[1][0]], y)))).toFixed(3)
  }
  const measure = () => { foot = $('.inner').offsetTop + Math.max(...phone.map((p) => p.li.offsetTop + p.li.offsetHeight)) + 10 }

  /* the edge in the hand: drag it, tap to open or close, or use the arrow keys */
  const o = { signal: ctx.signal }, share = (e) => clamp(0, 1, (e.clientX - view.getBoundingClientRect().left - X(EDGES[0])) / (X(EDGES[1]) - X(EDGES[0])))
  const take = (q, quick) => { hand = q; view.classList.add('known'); if (env.reduced || quick) open = q; draw(); ctx.kick() }
  grab.addEventListener('pointerdown', (e) => { if (e.button) return; press = { x: e.clientX, id: e.pointerId, moved: false } }, o)
  grab.addEventListener('pointermove', (e) => {
    if (press?.id !== e.pointerId) return
    if (!press.moved && Math.abs(e.clientX - press.x) > 5) { press.moved = true; grab.setPointerCapture(e.pointerId); view.classList.add('held') }
    if (press.moved) take(share(e))
  }, o)
  const drop = () => { press = null; view.classList.remove('held') }
  grab.addEventListener('pointerup', (e) => { if (press?.id === e.pointerId && !press.moved) take(goal() > 0.5 ? 0 : 1); drop() }, o)
  grab.addEventListener('pointercancel', drop, o)
  // whoever comes with the keyboard is taken to where the edge can be seen
  input.addEventListener('focus', () => { if (!there && input.matches(':focus-visible')) ctx.go('inside', { focus: false, push: false }) }, o)
  input.addEventListener('input', () => take(input.value / 100), o)

  return {
    size() { size(); measure(); draw() },
    async load(opts) {
      const seen = Promise.all($$('.spot img').map((i) => i.decode?.().catch(() => {})))
      if (env.reduced) return seen
      s = sea(ctx, $('canvas'), { a: ctx.pic('inside'), mask: ctx.pic('inside_water'), where: 'inside' })
      const mine = s, [able] = await Promise.all([mine.load(opts), seen])      // the sea does not wait for the parts, but nothing is drawn before both are there
      if (ctx.signal.aborted) return mine.free?.()
      if (!able) { s = null; return }
      draw()
    },
    show() {
      s?.show(); fresh = true
      leave ??= join((t, dt) => {
        if (!ctx.active) return null
        const d = goal() - open, more = TIMED && !env.reduced && !(PASS && !one) && names(dt)
        if (Math.abs(d) < 0.0005) { if (d) { open = goal(); draw() } return more }
        open += d * (1 - Math.exp(-dt * (press?.moved ? 30 : 9))); draw(); return true
      })
    },
    hide() { s?.hide(); leave?.(); leave = null; hand = null; last = null },
    progress(p) {
      y = p.y / p.screen
      // whoever scrolls gives the edge back
      if (hand !== null && last !== null && Math.abs(y - last) * p.screen > 1) hand = null
      const free = hand === null && Math.abs(goal() - open) < 0.25
      last = y; if (free || fresh || env.reduced || !ctx.active) open = goal()      // whoever comes by a link finds it as it is there, not on its way
      draw(); fresh = false; ctx.kick()
    },
    /** The whole picture, as near as it is after y px. The next move goes on from there. */
    box(y = 0) { if (!c) return; const q = nearer(n, env.reduced ? 1 : soft(ramp(NEAR, y / H()))); return [c.x(0) * q.z + q.x, c.y(0) * q.z + q.y, c.w * q.z, c.h * q.z] },
    free() { s?.free(); s = null; leave?.() },
  }
}
