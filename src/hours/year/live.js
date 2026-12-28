import { env, clamp, mix, soft, tried } from '../../core/env.js'
import { stacks } from './stacks.js'
import { join, kick } from '../../core/clock.js'
import { framing, back, R } from './framing.js'
import { makeLight, shadow, axis, bright } from './light.js'
import { HOME, twin, plan, pace, lateAt, dateAt, endsAt, evenAt, wordsAt, inkAt } from './season.js'
import { noonEl, dayEl, dayOf, say, MONTHS } from './solar.js'
import { mm } from './files.js'

const OUT = MONTHS.slice(5), BACK = [5, 4, 3, 2, 1, 0, 11].map((i) => MONTHS[i])     // the names in the row, there and back

const GLIDE = 0.6                                                        // seconds from one date to another that was asked for
const STILL = 0.3                                                        // seconds without scroll after which the headline and the months are there again, whatever the light does
const STEP = 0.15                                                       // seconds each of the three parts of a change takes in finished stills
const TALL = 2250                                                        // mm: from here the number says 2.3 m, and that is longer than almost anybody is tall
const spoken = (m) => { const L = shadow(dayEl(m - 1)), { n, u } = say(L); return `${dayOf(m - 1)}, noon shadow ${n} ${u === 'm' ? 'metres' : 'centimetres'}${L >= TALL ? ', longer than you are tall' : ''}` }

export default function live(ctx) {
  const { $, $$ } = ctx, canvas = ctx.canvas(), input = $('.months input'), row = $('.months'), names = $$('.months li'), box = $('.noon'), len = $('.noon__len'), tail = $('.noon__of'), day = $('.noon__day'), tall = $('.tall'), head = $('.every'), title = $('.every h2')
  const light = makeLight(ctx)
  // The number and the date change with every picture, and another text or another size of letters would lay them out again each time (25 December: 90 layouts on the way down, 230 on the way up). So everything they can say
  // stands here from the beginning, one over the other, and only what is seen of it changes. The number is laid out in its largest size and made smaller by its transform.
  const stack = (list) => { const e = document.createElement('span'); e.className = 'stack'; e.append(...list.map((t) => { const i = document.createElement('i'); i.textContent = t; return i })); let at = -1; return { e, set(n) { if (n === at) return; e.children[at]?.classList.remove('on'); e.children[at = n].classList.add('on') } } }
  const form = (dot, unit) => { const e = document.createElement('span'), n = document.createElement('span'), u = document.createElement('span'), c = [0, 1].map(() => stack([...'0123456789'])); e.className = 'form'; n.className = 'noon__n'; u.className = 'noon__u'; u.textContent = unit; n.append(c[0].e, dot, c[1].e); e.append(n, ' ', u); return { e, c } }
  const fresh = () => { const f = { cm: form('', 'cm'), m: form('.', 'm') }, d = stack(Array.from({ length: 31 }, (_, i) => i + 1)), m = stack(MONTHS); len.replaceChildren(f.cm.e, f.m.e); day.replaceChildren(d.e, ' ', m.e); box.classList.add('set'); return { forms: f, days: d, months: m } }
  const { forms, days, months } = tried('year') ? stacks(ctx.view) : fresh()
  // px, read at rest and after a change of the window, never in motion. num, sentence: the size the letters are laid out in; cm, m, digits, whole: the number and the box; day, month: widths; date: where the month begins; left, top, title: the headline
  let is = null
  let sun = 1, k = 0, y = null, asked = 0, shown = 6, hand = null, on = false, face = '', rem = 16, reach = 0, foot = 0, spots = [], valued = 0
  let from = 6, left = 0                                                                      // a glide: where it began and how much of it is still to go, 1..0
  // the hour may be made anew while its words already stand on the way home: what they say is read from them, and the first drawing puts them right
  let seen = '', spring = names[1].dataset.m !== OUT[1], turning = null, again = title.classList.contains('again'), covered = false                          // covered: the frames of a move lie over this hour. They begin and end in June, so it stands in June behind them

  let mid = 12, dated = null, there = 1, rest = 1, since = 9                                                 // mid: round which date the light goes in this window. there: how much of the headline and the months the light allows, rest: how much of them comes back when nobody scrolls
  /** How much winter light lies on the rock at a date, and how bright that leaves it. */
  const low = (pos) => lateAt(pos, mid), value = (pos) => bright(noonEl(pos - 1), low(pos))
  /** The date the scroll stands for. */
  const scrolled = () => { const at = dated ? dateAt(k, dated) : 6; return env.reduced ? Math.round(at) : at }
  const goal = () => (!light.ready ? 6 : hand ?? scrolled())
  const glide = () => { if (env.reduced) { left = 0; return } from = shown; left = 1; kick() }
  const settle = () => { if (env.reduced && on && light.ready) { if (goal() !== shown) kick(); return } shown = left ? mix(goal(), from, soft(left)) : goal() }
  /** Bold is the month that stands in the date beside the speaker, and never two at once. */
  const mark = () => { for (const e of names) e.classList.toggle('is-now', e.dataset.m === marked) }
  /** On the way home the row carries the other months: where November stood, January. They change while December rests. */
  const turn = (home) => {
    if (home === spring) return
    spring = home
    const list = home ? BACK : OUT, put = () => { names.forEach((e, i) => { e.dataset.m = list[i]; e.dataset.s = list[i].slice(0, 3); const [a, b] = e.firstElementChild.children; a.textContent = list[i].slice(0, 3); b.textContent = list[i].slice(3) }); mark(); spots = names.map((e) => e.offsetLeft + e.offsetWidth / 2) }
    if (env.reduced || !on) return put()
    const some = names.slice(1, 6), o = { duration: 150, easing: 'ease-in-out', fill: 'forwards' }
    turning?.cancel?.()
    const a = some.map((e) => e.animate({ opacity: [1, 0] }, o))
    turning = { cancel: () => a.forEach((x) => x.cancel()) }
    const mine = turning
    a[0].finished.then(() => { if (mine !== turning) return; put(); a.forEach((x) => x.cancel()); some.forEach((e) => e.animate({ opacity: [0, 1] }, { ...o, duration: 220, fill: 'none' })) }, () => {})
  }

  // In finished stills nothing runs from one date to the next, and no speaker is seen twice: speaker, shadow and number leave together, the rock alone changes from one month to the other, they come back together.
  let body = 1, cross = 0, over = null, marked = ''                                          // body: how much of the speaker and its shadow is there. cross: how much of the rock before lies over the new one
  const still = () => { cross = 0; body = 1; over?.remove() }
  const swap = () => {
    over ??= document.createElement('canvas'); over.className = 'cover'; over.setAttribute('aria-hidden', 'true'); over.setAttribute('data-live', '')
    over.width = canvas.width; over.height = canvas.height
    if (over.width && over.height) { over.getContext('2d').drawImage(canvas, 0, 0); over.style.opacity = 1; canvas.after(over); cross = 1 }
    shown = goal()
  }
  /** One step of that change. Who asks for another month in the middle of it gets there from where it stands. */
  const change = (dt) => {
    if (cross > 0) { cross = Math.max(0, cross - dt / STEP); over.style.opacity = soft(cross).toFixed(3); if (!cross) over.remove(); draw(); return true }
    if (goal() !== shown) { if (body > 0) body = Math.max(0, body - dt / STEP); else swap(); draw(); return true }
    if (body < 1) { body = Math.min(1, body + dt / STEP); draw(); return true }
    return false
  }
  const turnInk = (ink) => { if (cross > .5) return; ctx.view.classList.toggle('dim', ink === 'light'); ctx.ink(ink) }      // the words turn when half of the new rock is there
  let faded = 1
  const calm = () => { const o = Math.max(there, soft(rest)).toFixed(3); if (o !== seen) { seen = o; ctx.view.style.setProperty('--there', o) } }

  const tell = (v) => { input.value = v; input.setAttribute('aria-valuetext', spoken(shown)) }

  /** The only place that asks where something stands or how large it is. */
  const measure = () => {
    const up = env.o === 'p', w = (z) => 2 * R * framing(ctx.width, ctx.height, z, ctx.bar).s, num = up ? clamp(30, 72, (w(0) - 26) / 2.55) : clamp(34, 200, w(0) * .52), sentence = up ? 34 : 76, wide = (e) => e.offsetWidth
    box.style.setProperty('--num', `${num.toFixed(1)}px`); box.style.setProperty('--of', `${clamp(15, 17, (w(1) - 25) / 5.95).toFixed(1)}px`); tall.style.setProperty('--size', `${sentence}px`)          // --of: the longest date keeps 11 px to both edges of the shadow
    const left = head.offsetLeft, [a, b] = tail.children
    is = { num, sentence, cm: wide(forms.cm.e), m: wide(forms.m.e), digits: len.offsetHeight, whole: box.offsetHeight, day: [...days.e.children].map(wide), month: [...months.e.children].map(wide), date: months.e.offsetLeft, lines: up ? Math.max(wide(a), wide(b)) : 0, fixed: !up && innerWidth <= 1400 ? wide(tail) : 0, left, top: head.offsetTop, title: Math.min(parseFloat(getComputedStyle(title).fontSize), (ctx.width - 2 * left) / 11.1) }
    foot = is.top + head.offsetHeight; face = ''                                                       // foot: the lower edge of the headline
    spots = names.map((e) => e.offsetLeft + e.offsetWidth / 2)             // the middle of each name
  }
  function draw() {
    if (!is?.whole) measure()                                                     // not laid out yet: ask again
    const pos = twin(shown), el = noonEl(shown - 1), L = shadow(el), z = back(L) * reach, f = framing(ctx.width, ctx.height, z, ctx.bar), up = env.o === 'p', a = axis(), band = 2 * R * f.s, gap = up ? 14 : 20 * rem / 16
    const late = low(pos), v = value(pos), ink = inkAt(v, env.o)
    light.draw(canvas, { sun, el, z, body: soft(body), own: true, late, ends: endsAt(pos, env.o), even: evenAt(pos, v) })
    // all words turn where dark and light letters are equally readable. The headline and the months are away at that moment, unless a hand is on the row or nobody scrolls; the header stays
    there = env.reduced || hand !== null ? 1 : wordsAt(v, env.o); turnInk(ink); calm(); if (faded !== body) { faded = body; ctx.view.style.setProperty('--body', soft(body).toFixed(3)) }
    // the words: beside the speaker, inside the shadow, along it
    const lean = Math.PI - Math.abs(a), near = R * f.s + gap, room = Math.min((L + 34) * f.s, up ? 1e9 : (f.x - is.left - Math.sin(lean) * is.whole / 2) / Math.cos(lean)) - near      // no farther than the margin of the page; the lower line lies a little more to the left
    const at = (d) => [f.x + Math.cos(a) * d, f.y + Math.sin(a) * d], tilt = (a > 0 ? a - Math.PI : a + Math.PI).toFixed(4)
    const { n, u } = say(shadow(dayEl(shown - 1))), d = dayOf(shown - 1), now = n + u + d, [dd, mm_] = d.split(' '), dn = dd - 1, mn = MONTHS.indexOf(mm_)
    const num = up ? clamp(30, 72, (band - 26) / 2.55) : clamp(34, 200, Math.min(band * .52, room / 2.75)), q = num / is.num, slip = is.day[dn] - Math.max(...is.day), said = Math.max(is[u] * q, is.lines, is.fixed || is.date + slip + is.month[mn])
    const wide = up ? clamp((band - 26) * .78, band - 26, said) : said, high = is.whole - (1 - q) * is.digits
    if (now !== face) {
      face = now; const digits = n.replace('.', '')
      for (const k in forms) forms[k].e.style.visibility = k === u ? '' : 'hidden'
      forms[u].c.forEach((c, i) => c.set(+digits[i])); days.set(dn); months.set(mn); months.e.style.transform = `translateX(${slip}px)`
    }
    len.style.transform = `scale(${q.toFixed(4)})`
    if (up) {
      const [x, h] = [f.x + Math.cos(a) * (near + 34), f.y + Math.sin(a) * near]
      box.style.transform = `translate(${(x - wide / 2).toFixed(1)}px,${(h - is.whole).toFixed(1)}px)`
    } else {
      const [x, h] = at(near)
      box.style.transform = `translate(${x.toFixed(1)}px,${h.toFixed(1)}px) rotate(${tilt}rad) translate(${(-wide).toFixed(1)}px,${(high / 2 - is.whole).toFixed(1)}px)`
    }
    turn(shown > 12)
    // June again: the headline says so, once, when the shadow is home
    const june = shown > 17.93 && k > HOME[0]
    if (june !== again) { again = june; title.classList.toggle('again', june) }
    // December has something of its own to say, far out in its shadow
    // on a low phone window there is no room between the headline and the number: then the sentence takes the place of the headline
    const size = up ? clamp(20, 34, band / 5.4) : 0, long = clamp(0, 1, (L - TALL) / 20), swap = up && f.y - foot - near - high < size * 3.24 + 10
    tall.classList.toggle('lone', swap); title.style.opacity = swap && long ? (1 - soft(long * 2)).toFixed(3) : ''
    tall.style.visibility = long ? 'inherit' : 'hidden'
    if (long) {
      // it takes the room that the number leaves, and never runs into it. The foot of its first letter stands on the margin, and the larger the letters, the farther in that puts the line
      const edge = (f.x - is.left) / Math.cos(lean), slant = Math.tan(lean) * .54, large = up ? size : Math.min(76, band * .32, (edge - near - wide - gap * 1.5) / (10.4 + slant))
      const [x, h] = up ? at(Math.min(near + (ctx.height - (ctx.bar ?? 0)) * .29, Math.max(near + high + 46, f.y - foot - 52))) : at(edge - slant * large)
      tall.firstElementChild.style.opacity = (soft(swap ? long * 2 - 1 : long) * soft(body)).toFixed(3)
      if (swap) tall.style.transform = `translate(${is.left}px,${is.top}px) scale(${(is.title / is.sentence).toFixed(4)})`
      else {
      const s = `scale(${(large / is.sentence).toFixed(4)})`
      tall.style.transform = up ? `translate(${x.toFixed(1)}px,${h.toFixed(1)}px) ${s} translate(-50%,-50%)` : `translate(${x.toFixed(1)}px,${h.toFixed(1)}px) rotate(${tilt}rad) ${s} translate(0,-50%)`
      }
    }
    if (mm_ !== marked) { marked = mm_; mark() }
    // the slider lays its thumb out for every value, so it is told when the date has come to rest; whoever uses the keys is told at once, and is already where the light is still going
    clearTimeout(valued); if (document.activeElement === input) tell(goal()); else valued = setTimeout(() => tell(shown), 200)
    const m = Math.round(pos * 4) / 4
    if (m !== ctx.store.get('month')) ctx.store.set({ month: m })
  }
  /** The visitor names a date. `slide`: the finger is on the row, so the date stays under it. */
  const take = (v, slide) => { hand = clamp(6, 18, v); if (slide) left = Math.min(left, 0.35); else glide(); settle(); draw(); kick() }

  /* tap a month, or slide along the row; the native slider under it is for the keyboard and for screen readers */
  const o = { signal: ctx.signal }
  let press = null
  const spot = (e) => { const x = e.clientX - row.getBoundingClientRect().left, i = spots.findIndex((s) => s > x); return i < 0 ? 12 : i ? 5 + i + (x - spots[i - 1]) / (spots[i] - spots[i - 1]) : 6 }
  /** The date under the finger, on the side of the year that is shown. */
  const month = (e) => (shown > 12 ? 24 - spot(e) : spot(e))
  row.addEventListener('pointerdown', (e) => { if (e.button) return; press = { x: e.clientX, id: e.pointerId, moved: false } }, o)
  row.addEventListener('pointermove', (e) => {
    if (press?.id !== e.pointerId) return
    if (!press.moved && Math.abs(e.clientX - press.x) > 5) { press.moved = true; row.setPointerCapture(e.pointerId); from = shown; left = env.reduced ? 0 : 0.35 }
    if (press.moved) take(month(e), true)
  }, o)
  row.addEventListener('pointerup', (e) => { if (press?.id === e.pointerId && !press.moved) take(Math.round(month(e))); press = null }, o)
  row.addEventListener('pointercancel', () => { press = null }, o)
  input.addEventListener('input', () => take(+input.value), o)
  input.addEventListener('keydown', (e) => {
    const at = hand ?? scrolled(), to = { ArrowRight: at + .5, ArrowUp: at + .5, ArrowLeft: at - .5, ArrowDown: at - .5, PageUp: at + 1, PageDown: at - 1, Home: 6, End: 18 }[e.key]
    if (to === undefined) return
    e.preventDefault(); take(Math.round(to * 2) / 2)
  }, o)

  return {
    async load({ now }) { await light.load(now, () => { if (light.ready && shown !== goal() && !left) glide(); settle(); if (on) { draw(); kick() } }) },
    /** Where the plate of rock lies in the window: All round has the same, so the camera leaves and comes to one place. */
    box() { const f = framing(ctx.width, ctx.height, 0, ctx.bar), [x, y, w, h] = mm('round'); return [f.x + x * f.s, f.y + y * f.s, w * f.s, h * f.s] },
    size() {
      rem = parseFloat(getComputedStyle(document.documentElement).fontSize)
      const see = (m) => { const L = shadow(noonEl(m - 1)); return { L, ...framing(ctx.width, ctx.height, back(L), ctx.bar) } }
      mid = plan(env.o === 'p', (m) => { const f = see(m); return f.y - (f.L + 36) * f.s }, (m, mid) => bright(noonEl(m - 1), lateAt(m, mid))).mid
      dated = pace(ctx.width, ctx.height, axis(), value, see, env.o)
      measure(); draw()
    },
    progress(s) {
      k = s.k
      if (!on) { covered = true; shown = light.ready && k > .5 ? 18 : 6; draw(); return }
      // whoever scrolls gets the date of the scroll again, on the way there and not in a jump
      // fast: px a second, the same on every screen. Slower than 60 it may be a finger that only rests there; from 30 on the words stay away while the page moves
      const t = performance.now(), fast = y === null ? 0 : (Math.abs(s.y - y) * 1000) / clamp(8, 34, t - asked); asked = t
      if (hand !== null && fast > 60) { hand = null; if (on) glide() }
      if (fast > 30) since = 0
      y = s.y; settle(); draw(); if (left || reach !== +light.wide || rest < 1 || there < 1) kick()
    },
    show() {
      on = true
      if (covered && Math.abs(twin(goal()) - 6) > .05) glide()          // the camera came later than the scroll: the date goes from June to where the scroll stands, words and light together
      covered = false; if (env.reduced) { still(); shown = goal() } settle()
      this.leave_ ??= join((t, dt) => {
        if (!on) return null
        const r = +light.wide - reach; let busy = false
        if (r) { const near = back(shadow(noonEl(shown - 1))) === 0; reach = Math.abs(r) < .004 || env.reduced || near ? +light.wide : reach + r * (1 - Math.exp(-dt * 5)); busy = true }
        if (left) { left = Math.max(0, left - dt / GLIDE); settle(); busy = true }
        if (busy) draw()
        if (env.reduced) busy = change(dt) || busy; else if (cross || body < 1) { still(); draw() }
        // whoever stops in the middle of the change gets the words back
        if (rest < 1 || there < 1) { since += dt; const to = +(since > STILL); rest = clamp(0, 1, rest + (to ? dt : -dt) / .24); calm(); busy ||= rest < 1 }
        return busy
      })
      draw()
    },
    hide() { on = false; still(); hand = null; left = 0; y = null; rest = 1 },
    /** The places at which the moving page and the still one show the same picture: noon on the 21st of every month, there and back (day.js, renew). */
    calm: () => Array.from({ length: 13 }, (_, i) => { let a = 0, b = 1; for (let n = 0; n < 20; n++) { const m = (a + b) / 2; if (dateAt(m, dated) < 6 + i - 1e-4) a = m; else b = m } return [b, b] }),
    /** Can the resting place in June be drawn? Until then the engine keeps the last sharp picture (take.js). */
    there: () => light.ready,
    free() { this.leave_?.(); clearTimeout(valued); turning?.cancel?.(); still(); for (const v of ['--body', '--there']) ctx.view.style.removeProperty(v); light.free() },
  }
}
