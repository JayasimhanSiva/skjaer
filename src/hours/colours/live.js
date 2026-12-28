import { SHARP, entry, file, pick } from '../../core/pictures.js'
import { env, wide, clamp, mix, soft, tried } from '../../core/env.js'
import { FINISHES, PRICE, get, on, set } from '../../core/store.js'
import { join } from '../../core/clock.js'
import { pulse, roll } from '../../ui/feel.js'
import { show, eur } from './index.jsx'
import { calm as resting } from '../../core/reel.js'
import { metal } from './metal.js'
import { nearby, sharper } from './near.js'
import { UPRIGHT, WHOLE, beyond, between, far, near, onwards } from './frame.js'
import { times } from './times.js'

// Scrolling shows Granite in the evening and nothing else. A name chosen by hand brings its metal and its scene; the next scroll takes them back before the camera moves (ctx.chose, settle).
const ALL = Object.keys(FINISHES), one = (f) => ALL.map((x) => +(x === f)), GRANITE = one('granite')
const step = (s, [a, b]) => soft((s - a) / (b - a)), blend = (a, b, k) => a.map((x, i) => mix(x, b[i], k))
// How bright the speaker stands in each scene, in linear light (make.py's pictures). A sum of light runs ahead for the eye when it gets brighter: the first eighth of the way would be half of
// what is seen. So the share is bent until the brightness goes evenly.
const LEVEL = [0.11, 0.33, 0.41, 0.12], level = (w) => w.reduce((n, x, i) => n + x * LEVEL[i], 0)
const evenly = (from, to, k) => { const a = level(from), c = level(to); return blend(from, to, k <= 0 ? 0 : k >= 1 ? 1 : Math.abs(c - a) < 0.02 ? k : (mix(a ** 0.4545, c ** 0.4545, k) ** 2.2 - a) / (c - a)) }
const TIME = 0.9, CALM = 0.4                    // seconds a change takes, and in finished stills
// ?try=kept: the order shows the finish its words name; while the page scrolls the speaker is Granite. REST: ms the hand rests before the scene turns to it. It stays through small steps: SMALL is how far, in windows, a slow hand may move in one direction.
// A faster one gets less, evenly down to nothing: the way back must find the time it needs (FULL, s) before the camera or the light goes on. ROOM is always left: whoever begins slowly and is fast in the end still gets 0.15 s at 1.2 windows a second
const KEPT = tried('kept'), REST = 400, SMALL = 0.125, ROOM = 0.19, FULL = 0.62, TAIL = 0.05
const PLACE = { names: 0.2, order: 0.86 }

export default function live(ctx) {
  const { $ } = ctx, cam = $('.cam'), say = $('[data-say]'), names = $('.near-by'), order = $('.evening'), shade = $('.shade')
  let m = null, s = 0, share = 1, W = 1, H = 1, ends = null, stood = 1, aim = 1, low = null, over = null, base = null, leave = null, freed = false
  let now = GRANITE, from = GRANITE, goal = GRANITE, b = 1, home = null, from0 = 0
  let want = null, view = null, last = null
  let slow = false, back = false, before = false, push = 0, leaves = -1e9, again = 0            // the last piece of the way here, after frames that came late: see on() and away()
  let pointed = null, wakes = null            // the name somebody points at, and what tells the loading of it
  const there = new Set(['granite']), phone = env.phone, cut = phone ? UPRIGHT : WHOLE
  const { screens: SCREENS, names: NAMES, back: BACK, turn: TURN, order: ORDER } = times(env.phone, env.reduced)

  /* ---------- the choice */
  // Where the camera has finished drawing back. Only from there on may another finish stand, and it is gone again before the camera moves. An hour in which the camera never stands under the order (upright, back until the end) keeps Granite: KEEPS false
  const STOOD = env.reduced ? BACK[0] : BACK[1], KEEPS = KEPT && (env.reduced || SCREENS - STOOD > 0.4)
  /** Named by the words of the order: with the bag open the finish in the bag, otherwise the chosen one. */
  const named = () => { const { finish, panel, bag } = get(); return panel !== 'choose' && bag ? bag.finish : finish }
  const high = () => H - (ctx.bar ?? 0), atOrder = (s) => (env.reduced ? s > BACK[0] : s >= Math.max(ORDER[1], STOOD + 0.08)), ordering = () => ctx.active && share > 0.99 && atOrder(s)
  /** For the engine (day.js, settleAt): does the choice stay at y px after the beginning? true, or the place from which the way back counts. */
  let border = null, notch = -1e9, turns = 0          // notch: the last notch of a mouse wheel, which is no small step
  const stays = () => {
    border = null
    const least = STOOD; if (!KEEPS || s <= least) return null
    let lo = s, hi = s, past = [[performance.now(), s]]
    return (y) => {
      const u = y / high(), t = performance.now(), [t0, u0] = past.at(-1); if (u === u0) return true
      if (t - t0 > REST) { lo = hi = u0; past = [[t - 16, u0]] }                 // the hand has rested there: a new step begins
      const [t1, u1] = past.find(([q]) => t - q < 60) ?? past.at(-1), v = Math.abs(u - u1) / Math.max(16, t - t1) * 1000, room = Math.abs(u0 - (u > u0 ? SCREENS + TAIL : least + 0.01))
      lo = Math.min(lo, u0); hi = Math.max(hi, u0); past.push([t, u]); if (past.length > 24) past.shift()
      if (t - notch > 250 && (u > u0 ? u - lo : hi - u) < SMALL && room > Math.max(ROOM, FULL * v)) return true
      return (border = u0) * high()                                              // from where the last picture stood, so nothing jumps
    }
  }
  const turnTo = (wait = REST) => {
    if (!KEEPS) return
    clearTimeout(turns); turns = 0
    if (!home && goal[ALL.indexOf(named())] === 1) return
    turns = setTimeout(() => {
      turns = 0; if (freed || get('cover') || !ordering()) return
      if (home || !resting.yes()) return turnTo(100)
      const f = named(); if (want !== f && goal[ALL.indexOf(f)] !== 1) choose(f)
    }, wait)
  }
  const begin = (f) => {
    if (KEEPS && f !== 'granite' && s > TURN[0] && s < STOOD + 0.01) { want = null; set({ waits: null }); return }          // the camera is on its way: the choice is kept, the scene follows when it stands
    want = null; home = null; from = now; goal = one(f); b = 0; from0 = s; ctx.chose(f !== 'granite', stays()); set({ shown: f, waits: null }); kick()
  }
  const choose = (f) => {
    if (there.has(f)) return begin(f)
    want = f; wakes?.(); set({ waits: f }); from0 = s                                         // not on the graphics card yet: the name waits, the picture stays whole
  }
  const evening = () => { if (now !== GRANITE || want) { now = from = goal = GRANITE; b = 1; home = null; want = null; ctx.chose(false); set({ shown: 'granite', waits: null }) } }
  const change = (dt) => {
    if (home) return false                                                         // on the way back the scroll and the engine's clock lead
    if (b < 1) { b = Math.min(1, b + dt / (env.reduced ? CALM : TIME)); now = b < 1 ? evenly(from, goal, soft(b)) : goal }
    return b < 1
  }

  /** Lichen and Salt stand at midday: there the rock under the order keeps its own light and the words have dark ink, both on one signal. In windows with a shade (.shade: phones, upright, small, low) the words lie on that, in light ink. */
  let open = true, dark = false
  const noon = () => (open ? now[1] + now[2] : 0), dusk = () => (env.reduced ? +(s > BACK[0]) : step(s, ORDER)) * (1 - noon())
  const dye = () => { const k = noon() > .3; if (k !== dark) order.classList.toggle('midday', dark = k) }          // at once, not faded: on its way the ink would be as grey as the rock

  /* ---------- the camera */
  const lens = () => {
    const cs = getComputedStyle(ctx.view), r = W / H, tall = H / (H - (ctx.bar ?? 0))
    open = getComputedStyle(shade).display === 'none'
    ends = [near(r, phone, tall), far(r, phone, +cs.getPropertyValue('--fx') || 0.5, +cs.getPropertyValue('--fy') || 0, tall)]
  }
  const look = (s) => {
    if (!ends) lens()
    // the resting picture is never quite still: it draws back by a hair on the way to the next move
    const d = 0.04 * Math.min(s, BACK[1]) / BACK[1], k = env.reduced ? +(s > BACK[0]) : d + (1 - d) * step(s, BACK)
    const v = between(ends[0], ends[1], k)
    return stood < 1 ? onwards(W / H, phone, v, stood) : v
  }
  /** Without the graphics card: the photograph itself, moved, and the other scenes as pictures over it. */
  const plain = () => {
    if (low) low.style.opacity = dusk().toFixed(3)
    const f = ends[1], z = f[2] / view[2]
    cam.style.transform = `translate(${((f[0] - view[0]) / view[2] * W).toFixed(2)}px,${((f[1] - view[1]) / view[3] * H).toFixed(2)}px) scale(${z.toFixed(5)})`
    if (!over) return
    let sum = now[0]
    ALL.forEach((k, i) => { if (!i) return; sum += now[i]; if (over[k]) over[k].style.opacity = now[i] ? (now[i] / sum).toFixed(3) : 0 })
  }
  /** Brings the photograph to where the scroll has it, from the speed it has: it does not swing, starts from nothing and is there after 0.7 s. */
  const spring = (dt) => {
    if (back) { back = false; return }          // the hand has just brought it, see on()
    const w = 12, d = stood - aim, b = push + w * d, e = Math.exp(-w * dt); stood = clamp(0, 1, aim + (d + b * dt) * e); push = (push - w * b * dt) * e
    if (Math.abs(stood - aim) < 0.002 && Math.abs(push) < 0.05) { stood = aim; push = 0; slow = false }
  }
  const draw = (dt = 0) => {
    const wait = stood !== aim; if (wait && dt) { spring(dt); if (stood !== aim) ctx.redraw() }
    const v = look(s), busy = change(dt) || wait, jump = env.reduced && last && Math.abs(v[2] - last[2]) > 9
    if (jump) { const g = cam.cloneNode(true); cam.after(g); g.animate({ opacity: [1, 0] }, { duration: 260, easing: 'ease-out' }).finished.then(() => g.remove(), () => g.remove()) }   // resting pictures change by a short fade, only here
    view = last = v; dye()
    if (m?.ready) { m.view = v; m.wt = now; m.dim = dusk() } else plain()
    return busy
  }
  const kick = () => (m?.ready || leave ? ctx.kick() : ends && draw(TIME))

  /* ---------- the other three scenes: which file, as large as the near view needs it */
  const scene = (f) => {
    const e = entry(`scene_${f}`), q = SHARP[env.o].find(([c]) => !c || matchMedia(c).matches)[1], need = e.w * W * Math.min(devicePixelRatio, 3) * q / ends[0][2]
    return '/pic/' + (e.files.find(([w]) => w >= need * 0.985) ?? e.files.at(-1))[1]
  }
  const lay = (q = cut) => { const r = ends[1], a = W / r[2], b = H / r[3]; return `left:${(q[0] - r[0]) * a}px;top:${(q[1] - r[1]) * b}px;width:${q[2] * a}px;height:${q[3] * b}px` }
  const arrived = (f) => { there.add(f); if (want === f) begin(f); else turnTo(0) }
  const queue = () => { const f = get('finish'); return [...new Set([f, ...ALL.slice(1)])].filter((x) => x !== 'granite') }      // the kept choice first
  // What the camera needs next goes to the graphics card first: Details, then Night. The three other colours are extras: they come when the hand rests here, or at once when somebody points at one or chooses it. ?scenes=early: as it was, for comparing.
  const given = new Set(), BEFORE = !!import.meta.env.VITE_DAY && /[?&]scenes=early/.test(location.search)
  const nextOne = async () => {
    while (!freed) {
      const left = queue().filter((f) => !given.has(f)); if (!left.length) return null
      const f = left.find((x) => x === want) ?? left.find((x) => x === pointed) ?? (KEEPS && resting.yes() ? left.find((x) => x === named()) : undefined), go = f ?? (BEFORE || (ctx.active && resting.yes()) ? left[0] : null)
      if (go) { given.add(go); return [go, f ? { now: true } : {}] }
      await new Promise((r) => { wakes = r; setTimeout(r, 120) })
    }
    return null
  }
  /** The sharp window of a finish (near.js). It belongs to its own scene: it comes and goes with it, never over another one. Granite's comes together with the hour's own picture. Without it the still stays as it is. */
  const fits = (f) => sharper(f, W * Math.min(devicePixelRatio, 2) / ends[0][2])
  const image = async (src, name) => { const e = new Image(); e.alt = ''; e.className = name; e.src = src; await e.decode(); return e }
  /** One layer over the photograph: a scene and its window fade as one picture. */
  const layer = (name, ...parts) => { const e = document.createElement('div'); e.className = name; e.style.cssText = lay(); e.append(...parts.filter(Boolean)); return e }
  const sharpen = async (f, opts) => {
    if (!fits(f)) return
    try {
      if (m) return await m.near(ALL.indexOf(f), nearby(f), opts)
      const e = await image(nearby(f), 'fine'); if (freed || base) return
      base = layer('coat base', e); cam.insertBefore(base, cam.querySelector('.coat')); base.getBoundingClientRect(); base.classList.add('on')          // right over the photograph and under all scenes
    } catch { /* the still is enough */ }
  }
  const scenes = async (opts) => {
    for (let n; (n = await nextOne());) {
      const [f, o] = n
      await ctx.breathe(); if (freed) return
      try {
        if (m) { const [ok] = await Promise.all([m.add(ALL.indexOf(f), scene(f), { ...opts, ...o }), sharpen(f, { ...opts, ...o })]); if (ok) arrived(f); continue }
        const [whole, near] = await Promise.all([image(scene(f), 'whole'), fits(f) ? image(nearby(f), 'fine').catch(() => null) : null]), e = layer('coat', whole, near); if (freed) return
        cam.insertBefore(e, low); (over ??= {})[f] = e; arrived(f)
      } catch { /* the name goes on waiting, the evening stays */ }
    }
    if (!env.saveData) for (const f of ALL) file(pick(`mini_${f}`, 110, 147, 'l')).catch(() => {})
  }
  const flat = async (opts) => {
    low = new Image(); low.alt = ''; low.className = 'coat low'; low.src = '/pic/' + entry('evening_dim', 'l').files[0][1]; low.style.cssText = lay(WHOLE); cam.append(low)       // the lower light under the order
    draw()
    leave = join((t, dt) => (ctx.active ? draw(dt) : null))
    sharpen('granite', opts); scenes(opts)
  }
  const strip = () => { low?.remove(); low = null; if (over) Object.values(over).forEach((e) => e.remove()); over = null; base?.remove(); base = null }

  /* ---------- hands */
  const tell = (f) => { say.textContent = `${FINISHES[f].name}, ${FINISHES[f].note}, ${eur(PRICE)}, sample price` }
  let late = 0
  const stops = [
    // the address and the word for a reader come when the change is over: together with it they would cost the first frames
    on('finish', (f) => { clearTimeout(late); late = setTimeout(() => { if (freed) return; const u = new URL(location.href); u.searchParams.set('finish', f); history.replaceState(history.state, '', u); tell(f) }, 1000) }),
  ]
  const o = { signal: ctx.signal }, v = ctx.view
  // the bag may name another finish; and what could not turn under the menu turns when it has closed
  if (KEPT) { stops.push(on('panel', () => turnTo(0)), on('cover', (c) => { if (!c) turnTo(0) })); addEventListener('wheel', (e) => { if (e.deltaMode || Math.abs(e.deltaY) >= 60) notch = performance.now() }, { passive: true, signal: ctx.signal }) }
  // whoever comes with the keyboard is taken to where the words can be read
  v.addEventListener('focusin', (e) => {
    if (!e.target.matches(':focus-visible')) return
    if (e.target.closest('.evening')) { if (!ctx.active || s < ORDER[0]) ctx.go('colours', { at: PLACE.order, focus: false, push: false }) }
    else if (e.target.closest('.near-by') && (!ctx.active || s < NAMES[1] || s > NAMES[2])) ctx.go('colours', { at: PLACE.names, focus: false, push: false })
  }, o)
  // The names and the light answer in the frame of the tap; the order, which nobody sees yet, two frames later: together they cost a slow phone 0.1 s. Granite at once, or the old finish would be "kept" for a moment.
  let soon = 0
  const hand = (f) => {
    if (f === get('finish')) tell(f)
    clearTimeout(soon)
    const keep = () => set({ finish: f, panel: 'choose' })
    if (f === 'granite' || env.reduced || s > BACK[0]) { keep(); choose(f) } else { choose(f); soon = setTimeout(keep, 40) }
  }
  for (const t of ['pointerover', 'focusin']) v.addEventListener(t, (e) => { const f = e.target.closest?.('[data-fin]')?.dataset.fin; if (f && !there.has(f) && f !== pointed) { pointed = f; wakes?.() } }, o)
  // click, tap, and the arrow keys: a radio button answers all three with a click, also the one that is chosen already
  for (const e of [names, order]) e.addEventListener('click', (ev) => { const f = ev.target.closest('input')?.value; if (f) hand(f) }, o)
  v.addEventListener('click', (e) => {
    const a = e.target.closest('[data-add]')
    if (!a) return
    // the wave leaves the button, and the bag counts when it arrives there
    const { finish, qty, bag } = get(), r = a.getBoundingClientRect(), c = Math.min(9, (bag?.finish === finish ? bag.qty : 0) + qty)
    const when = pulse(e.clientX || r.left + r.width / 2, e.clientY || r.top + r.height / 2, 0.5), count = document.querySelector('[data-roll=bag]')
    set({ bag: { finish, qty: c } })
    setTimeout(() => roll(count, get('bag')?.qty ?? 0), when ? when(count) * 1000 : 0)
    show('bag')
  }, o)

  // The order is drawn once, too pale to be seen, while the camera stands and nobody scrolls: otherwise the browser draws it for the first time at the first step of the way back, and one frame takes 0.2 s.
  let seen = '', met = 0, calm = 0, drawn = false
  const trace = (v) => { met = v; seen = ''; words() }
  const meet = () => {
    if (drawn) return
    clearTimeout(calm); calm = setTimeout(() => {
      if (freed || !ctx.active || s >= BACK[0]) return
      drawn = true; trace(0.002); calm = setTimeout(() => freed || trace(0), 160)      // and gone again, so that a change of finish does not draw it anew each time
    }, 500)
  }
  const words = () => {
    const n = env.reduced ? +(s <= BACK[0]) : Math.min(step(s, NAMES.slice(0, 2)), 1 - step(s, NAMES.slice(2))), w = env.reduced ? +(s > BACK[0]) : step(s, ORDER), k = n.toFixed(3) + w.toFixed(3) + share.toFixed(3)
    if (k === seen) return
    seen = k
    names.style.opacity = n.toFixed(3); names.classList.toggle('off', n < 0.5)
    for (const e of [order, shade]) e.style.opacity = Math.min(share, Math.max(w, met)).toFixed(3); order.classList.toggle('off', w < 0.5)
  }
  return {
    async load(opts) {
      W = ctx.width || wide(); H = ctx.height || innerHeight; lens(); draw()
      if (env.reduced) return flat(opts)
      const z = metal(ctx, ctx.canvas(), { a: ctx.pic('metal_granite'), mask: pick('evening_sea', W, H, 'l'), cut })
      z.step = draw
      const able = await z.load(opts)
      if (freed) return z.free()
      if (!able) { z.free(); return flat(opts) }
      m = z; draw(); z.draw(0)
      if (import.meta.env.VITE_DAY) performance.mark('reel upload colours')      // for the tester: from here on the drawing stands
      if (ctx.active) z.show()
      sharpen('granite', opts)
      scenes(opts)                            // not waited for: the hour is ready without them
    },
    /** Which of its two places the calm page shows (day.js, renew). */
    calm: (k) => (k * SCREENS > BACK[0] ? [[.77, 1]] : [[.1, .26]]),
    size() {
      W = ctx.width || wide(); H = ctx.height || innerHeight; lens()
      if (over) for (const e of Object.values(over)) e.style.cssText = lay()
      if (low) low.style.cssText = lay(WHOLE)
      if (base) base.style.cssText = lay()
      draw()
    },
    show: () => { m?.show() },
    hide: () => { m?.hide() },
    enter: () => { document.body.dataset.tone = ctx.view.dataset.tone; meet(); turnTo() },
    /** Behind the straight edge the picture that goes stays as it is; day.js takes the choice back when the edge has passed. */
    leave: () => { if (KEPT && ctx.self.held && ctx.edge()?.from === ctx.self) return; evening() },
    /** Somebody comes by a press to y px after the beginning (day.js). false: the picture of the kept finish is needed there and not on the graphics card yet. */
    ready(y) { const f = named(); if (!KEEPS || there.has(f) || !atOrder(y / high())) return true; pointed = f; wakes?.(); return false },
    /** They have landed: the kept finish stands there at once, drawn in this call, before the edge shows the first of it. */
    landed() {
      const f = named(); if (!KEEPS) return
      if (f === 'granite' || !there.has(f) || !atOrder(s)) return turnTo(0)
      clearTimeout(turns); turns = 0; want = home = null; now = from = goal = one(f); b = 1; ctx.chose(true, stays()); set({ shown: f, waits: null }); draw(); m?.draw()
    },
    /** Where the whole picture lies in the window: near when the camera arrives, drawn back when the light goes on to Details. */
    box(y) { const v = look(clamp(0, SCREENS, y / (H - (ctx.bar ?? 0)))); return [(cut[0] - v[0]) / v[2] * W, (cut[1] - v[1]) / v[3] * H, cut[2] / v[2] * W, cut[3] / v[3] * H] },
    /** left 1..0: how much of the chosen scene is still there. Here the camera also moves within the hour, between the names and the order: all of it is gone before that, from both sides. */
    settle(left) {
      if (want) { want = null; set({ waits: null }) }
      if (!home) { home = now; from0 = border ?? s; border = null; set({ shown: 'granite' }) }
      const edge = from0 < TURN[0] ? TURN[0] - 0.01 : (KEEPS ? STOOD : TURN[1]) + 0.01, l = Math.min(left, soft((s - edge) / (from0 - edge)))
      now = l > 0 ? evenly(GRANITE, home, l) : GRANITE
      if (!l) { home = null; from = goal = GRANITE; b = 1 }
      kick()
    },
    /** The last piece of the way here lies on this photograph (frame.js, beyond). 0: where the last frame is, 1: the camera stands. It follows the scroll, however fast the hand is. late: the last frame stands for a camera that came
     *  late; the picture after that the photograph is still where the frame was, and a spring brings it to the scroll. */
    on(k, late = false) {
      const was = before; before = late
      if (performance.now() - leaves < 80) { clearTimeout(again); again = setTimeout(ctx.redraw, 100); return }          // away() leads; when it stops, the scroll is asked again
      if (late) slow = true
      const direct = !slow || late || !beyond(W / H, phone) || (!was && !ctx.active)
      if (direct && !late) slow = false
      if (slow && !late && k < aim) { stood *= k / aim; push = 0; back = true }          // turned back before it stood: what is left of its way shrinks with the scroll, the film takes over exactly where it lies
      if (k === aim && (!direct || stood === k)) return
      aim = k; if (direct) { stood = k; push = 0 }
      if (!m?.ready) draw(); else if (ctx.active) ctx.kick(); else { draw(); m.draw() }
      if (stood !== aim) ctx.kick()
    },
    /** Asked in every picture before a late camera leaves this hour upwards: is the photograph still on its way back to where the last frame lies? */
    away() {
      if (!beyond(W / H, phone)) return false
      leaves = performance.now(); slow = true; if (aim) { aim = 0; ctx.kick() }
      return stood > 0
    },
    progress(p) {
      const s_ = s; s = clamp(0, SCREENS, p.k * SCREENS); share = p.say
      if (want && Math.abs(s - from0) > 0.1) { want = null; set({ waits: null }) }          // scrolled on before it was there
      if (KEPT && env.reduced ? s > BACK[0] !== s_ > BACK[0] : s >= TURN[0] && s <= (KEEPS ? STOOD : TURN[1])) evening()          // in finished stills there is no way between the two places, only the step
      words(); meet(); if (KEEPS && ordering()) turnTo(); if (!m?.ready) draw(); else if (ctx.active) ctx.kick(); else { draw(); m.draw() }          // behind the frames of the camera move it already stands where they end
    },
    free() { freed = true; clearTimeout(calm); clearTimeout(again); clearTimeout(turns); evening(); stops.forEach((f) => f()); leave?.(); m?.free(); m = null; strip() },
  }
}
