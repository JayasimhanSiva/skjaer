// The crown: one diamond of knurl under the finger is one click and 4 % of volume. The water on the glass shows it; a tap on the glass plays or pauses.
import { Observer } from 'gsap/Observer'
import { env, clamp, soft, tried } from '../../core/env.js'
import { calm as still, hasty } from '../../core/reel.js'
import { oneAPicture } from '../../core/gl.js'
import { bitmap, pick } from '../../core/pictures.js'
import { flow, join } from '../../core/clock.js'
import { get, set, on } from '../../core/store.js'
import { pulse, count, buzz } from '../../ui/feel.js'
import { ART, art, lay as put } from '../../core/art.js'
import { water } from './water.js'
import RING from './ring.js'
import { GLASS, TURNS } from './rim.js'
import { shade } from './rim-draw.js'
import { STEPS, loud as tone } from './loud.js'

const DETENT = 4, LAST = 25
const PHASES = [...Array(12)].map((_, i) => `knurl_${String(i).padStart(2, '0')}`).concat('knurl_fast')
let met = false                                            // the crown has shown once what it does

export default function live(ctx) {
  const { $, gsap } = ctx, phone = env.phone
  gsap.registerPlugin(Observer)
  const obj = $('.obj'), turn = $('.turn'), glass = $('.glass'), vol = $('.vol'), now = $('.level .now'), cv = $('.knurl')
  // the level is drawn along the real edge of the crown, projected with the render camera
  const pts = phone ? RING.filter(([x, y]) => x > 1430 && x < 2310 && y > 900) : RING.slice(13, 152)
  // in a wide window (size) it runs from just under the header to the margin on the right: all of it is seen, from 0 to 100, and it never goes through the wordmark
  let long = 0
  // trial `curve`: the same line as a picture. at: where the frame of the render lies in the window, and px to its unit
  let at = null, way = null, shown = -1, ringed = false, box_ = null
  const cvs = ART ? art($('.level')) : null
  const paint = (part, force) => {
    if (!at || !way) return; part = Math.round(part * long * 2) / 2; if (part === shown && !force) return; shown = part
    const t = import.meta.env.VITE_DAY ? performance.now() : 0, pen = put(cvs, box_, ...at), path = new Path2D(way), draw = (color, w) => { pen.strokeStyle = color; pen.lineWidth = w; pen.stroke(path) }
    pen.setLineDash([]); draw('rgb(255 255 255/.2)', 5); if (part > 0) { pen.setLineDash([part, long * 2]); draw('#fff3e2', 9); pen.setLineDash([]) } if (ringed) draw('#fff', 7)
    if (import.meta.env.VITE_DAY) (window.__art ??= []).push(['volume', Math.round(t), +(performance.now() - t).toFixed(2), +(part / (long || 1)).toFixed(3)])
  }
  const lay = (list) => { if (ART) { way = 'M' + list.map((p) => p.join(' ')).join('L'); long = list.reduce((s, p, i) => (i ? s + Math.hypot(p[0] - list[i - 1][0], p[1] - list[i - 1][1]) : 0), 0); const x = list.map((p) => p[0]), y = list.map((p) => p[1]); box_ = [Math.min(...x) - 8, Math.min(...y) - 8, Math.max(...x) + 8, Math.max(...y) + 8]; shown = -1; return }
    const d = 'M' + list.map((p) => p.join(' ')).join('L'); for (const p of ctx.$$('.level path')) p.setAttribute('d', d); long = now.getTotalLength() }
  lay(pts)
  const box = phone ? { x: 1385.385, y: 1359.615, w: 969.231, h: 320.385 } : { x: 260, y: 480, w: 3220, h: 1200 }
  Object.assign(cv.style, { left: `${box.x / 36}%`, top: `${box.y / 21}%`, width: `${box.w / 36}%`, height: `${box.h / 21}%` })
  const c = cv.getContext('2d')

  const state = { a: get('volume') * LAST, blur: 0 }
  // the headline: aim is how loud it is, in %, heavy how heavy the letters are. They follow the ring as something with a mass does, by time (60 ms), so a click of the ring is a swell and not a step
  const words = $('.loud'), LOOK = [...Array(STEPS + 1)].map((_, i) => tone(i))
  let aim = 0, heavy = 0, worn = -1
  const dress = () => { const i = Math.round(heavy); if (i !== worn) { worn = i;[words.style.fontVariationSettings, words.style.letterSpacing] = LOOK[i] } }
  const grow = (t, dt) => { if (!ctx.active) return null; if (heavy === aim) return; heavy += (aim - heavy) * (1 - Math.exp(-dt / 0.06)); if (Math.abs(aim - heavy) < 0.4) heavy = aim; dress(); return heavy !== aim }
  // the dark rim: drawn while the hour is prepared, before anybody sees it; later only when the window has another size
  let band = null, spot = null
  const dim = () => { const cv = $('.rim'); return band && spot && cv && getComputedStyle(cv).display !== 'none' ? shade(cv, band, GLASS, ...spot) : () => {} }
  const rimmed = async () => { if (phone || band) return; try { const i = new Image(); i.src = (await import('./rim-band.js')).default; await i.decode(); band = i; let to = spot, light = dim(); await ctx.breathe(); if (gone) return; if (to !== spot) light = () => {}; light() } catch { /* without it only the rim under Menu stays bright */ } }
  let frames = null, gone = false, sea = null, last = Math.round(state.a), leave = null, rest = null, vel = 0, near = null, mine = false
  // until the crown has turned itself up once, line and number stand at 0: the line shows through the clearing last frame of the move, and would fall from 40 to 0 when the turn begins
  let asleep = !met && !env.reduced
  const awake = () => { if (asleep) { asleep = false; draw() } }

  // only the ring of the ring's pictures is seen, with an edge that goes out over 12 px of the render: everything else is the crown itself, which is finer
  const only = document.createElement('canvas')
  const cut = () => {
    const m = only.getContext('2d'), p = new Path2D(TURNS); only.width = cv.width; only.height = cv.height
    m.scale(cv.width / box.w, cv.height / box.h); m.translate(-box.x, -box.y); m.lineJoin = 'round'
    m.globalAlpha = 0.35; for (let k = 6; k; k--) { m.lineWidth = 4 * k; m.stroke(p) }
    m.globalAlpha = 1; m.fill(p)
  }
  // trial `crown`. warm: the positions that are on the card; null: all of them. asked: somebody turns the crown and wants one that is not
  let warm = null, asked = false
  const nearest = (k) => { if (!warm || warm.has(k)) return k; asked = true; for (let d = 1; d < 7; d++) for (const q of [(k + d) % 12, (k + 12 - d) % 12]) if (warm.has(q)) return q; return 0 }
  const thaw = async (all) => {
    const own = document.createElement('canvas'); own.width = cv.width; own.height = cv.height; const o = own.getContext('2d'); o.globalAlpha = 0.5
    for (const k of [6, 3, 9, 1, 2, 4, 5, 7, 8, 10, 11, 12]) {
      while (!gone && !asked && (ctx.active ? hasty() : !still.yes())) await new Promise((r) => setTimeout(r, 120))
      if (gone) return
      await oneAPicture(async () => { if (gone) return; const t = performance.now(); o.drawImage(all[k], 0, 0); const see = createImageBitmap(own, 0, 0, 1, 1); if (import.meta.env.VITE_DAY) (window.__crown ??= []).push([k, Math.round(t), +(performance.now() - t).toFixed(1)]); (await see.catch(() => null))?.close() })
      warm?.add(k)
    }
    warm = null
  }
  const metal = () => {
    if (!frames) return
    if (warm) {
      const p = ((((state.a % 1) + 1) % 1) * 12), a = nearest(Math.floor(p) % 12), z = nearest((Math.floor(p) + 1) % 12), f = p - Math.floor(p)
      c.globalAlpha = 1; c.drawImage(frames[a], 0, 0); if (f > 0.02 && z !== a) { c.globalAlpha = f; c.drawImage(frames[z], 0, 0) }
      if (state.blur > 0.02 && warm.has(12)) { c.globalAlpha = Math.min(1, state.blur); c.drawImage(frames[12], 0, 0) }
      c.globalAlpha = 1; c.globalCompositeOperation = 'destination-in'; c.drawImage(only, 0, 0); c.globalCompositeOperation = 'source-over'
      return
    }
    const p = ((((state.a % 1) + 1) % 1) * 12), i = Math.floor(p) % 12, f = p - Math.floor(p)
    c.globalAlpha = 1; c.drawImage(frames[i], 0, 0)
    if (f > 0.02) { c.globalAlpha = f; c.drawImage(frames[(i + 1) % 12], 0, 0) }
    if (state.blur > 0.02) { c.globalAlpha = Math.min(1, state.blur); c.drawImage(frames[12], 0, 0) }
    c.globalAlpha = 1; c.globalCompositeOperation = 'destination-in'; c.drawImage(only, 0, 0); c.globalCompositeOperation = 'source-over'
  }
  // calm: 0 the water rests, 1 it moves. When the clock of the water slows down (a minute without a hand, or "Stop the sea") the waves sink in a second, while they still move, so that no shape is ever left standing; the first touch lets them rise again
  let calm = 1, went = 1
  const loud = () => { if (sea) sea.level = get('playing') ? (ctx.tide * soft(calm) * clamp(0, LAST, state.a)) / LAST : 0 }
  const ebb = (dt) => { const f = flow(), goes = f > 0.02 && f > went - 1e-4, was = calm; went = f; calm = clamp(0, 1, calm + (goes ? dt : -dt)); if (calm !== was) loud(); return calm !== was }
  const line = (hush = asleep && !ctx.again) => { if (ART) return paint(hush ? 0 : clamp(0, LAST, state.a) / LAST); now.style.strokeDasharray = `${((hush ? 0 : clamp(0, LAST, state.a) / LAST) * long).toFixed(1)} ${long * 2}` }
  const draw = () => {
    metal()
    const notch = Math.round(state.a), v = clamp(0, 100, notch * DETENT), hush = asleep && !ctx.again, seen = hush ? 0 : v
    if (notch !== last) { buzz(notch <= 0 || notch >= LAST ? 14 : 5); last = notch }
    line(hush)
    aim = hush ? 0 : clamp(0, 100, state.a * DETENT); if (env.reduced || !ctx.active) { heavy = aim; dress() } else ctx.kick()
    if (sea) { loud(); if (env.reduced) sea.draw(0); else ctx.kick() }
    if (+turn.getAttribute('aria-valuenow') !== v || vol.dataset.v !== `${seen}`) { count(vol, seen); turn.setAttribute('aria-valuenow', v); turn.setAttribute('aria-valuetext', `${v} of 100`) }
    if (!ctx.demo) { mine = true; set({ volume: v / 100 }); mine = false }
  }
  let goal = null                                          // where it is going; quick key presses add up from here, not from where it is on the way
  const to = (a, duration = 0.32) => { goal = clamp(0, LAST, Math.round(a)); gsap.to(state, { a: goal, blur: 0, duration: env.reduced ? 0 : duration, ease: 'click', onUpdate: draw, onComplete: () => { goal = null }, overwrite: true }) }
  const pitch = () => (obj.clientWidth * 47) / 3600        // px of one diamond, so the metal stays under the finger
  // A finger that scrolls often begins on the crown, which lies under the thumb on a phone. So a finger turns it only once it has gone 10 px and clearly sideways; until then nothing happens, and the crown's own run at the beginning goes on to its end. When the browser takes the finger over for scrolling, or the page has moved under it, the volume goes back to where it was. Mouse and keys as ever. ?try=oldcrown: as before
  // held: the press began on the crown. GSAP's Observer hears every finger and mouse that is lifted anywhere in the page, and a release elsewhere ended the crown's own run and kept what it showed just then as the volume (turn 407)
  let hand = null, held = false
  const finger = (o) => !tried('oldcrown') && (/^touch/.test(o.event?.type) || o.event?.pointerType === 'touch')
  const giveBack = (h) => { h.over = true; if (h.turns) { h.turns = false; vel = 0; to(h.v) } }
  const take = () => { awake(); gsap.killTweensOf(state); goal = null; ctx.demo = false }
  const watch = Observer.create({
    target: turn, type: 'touch,pointer', dragMinimum: 2, lockAxis: true,
    onPress: (o) => {
      held = true
      hand = finger(o) ? { x: o.x, y: o.y, last: o.x, page: scrollY, v: goal ?? Math.round(get('volume') * LAST), turns: false, over: false } : null
      if (!hand && !(ctx.demo && !tried('oldcrown'))) take()      // a click of the mouse alone does not end the crown's own run, only a turn does
    },
    onDrag: (o) => {
      const h = hand; let d = o.deltaX
      if (h) {
        if (h.over) return
        if (Math.abs(scrollY - h.page) > 3) return giveBack(h)
        if (!h.turns) { const x = Math.abs(o.x - h.x); if (x < 10 || x < 1.2 * Math.abs(o.y - h.y)) return; h.turns = true; h.last = o.x; take() }
        d = o.x - h.last; h.last = o.x
      }
      if (ctx.demo) take()
      const n = state.a + d / pitch()
      state.a = n < 0 ? n * 0.3 : n > LAST ? LAST + (n - LAST) * 0.3 : n
      vel = o.velocityX / pitch(); state.blur = clamp(0, 1, (Math.abs(vel) - 14) / 26); draw()
    },
    onRelease: (o) => {
      const mine_ = held, h = hand; held = false; hand = null
      if (!mine_ && !tried('oldcrown')) return
      if (h ? h.over || !h.turns : ctx.demo) return
      if (h && /cancel$/.test(o.event?.type)) return giveBack(h)
      to(state.a + vel * 0.06)
    },
    onStop: () => gsap.to(state, { blur: 0, duration: 0.15, onUpdate: draw }), onStopDelay: 0.06,
  })
  turn.addEventListener('keydown', (e) => {
    const s = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 5, PageDown: -5, Home: -LAST, End: LAST }[e.key]
    if (!s) return
    e.preventDefault(); awake(); ctx.demo = false; to((goal ?? Math.round(state.a)) + s, 0.22)
  }, { signal: ctx.signal })
  // a tap plays or pauses, as on the speaker itself: the first ring leaves the glass and passes through the page, a pause lets the water come to rest
  glass.addEventListener('click', (e) => {
    const r = obj.getBoundingClientRect(), key = e.detail === 0, x = key ? 0.519 : (e.clientX - r.left) / r.width, y = key ? 0.16 : (e.clientY - r.top) / r.height, s = get('volume'), play = !get('playing')
    set({ playing: play }); told()
    if (sea) { sea.hit(...sea.plane(x, y), play ? 0.3 + s : 0.16); loud(); env.reduced ? sea.draw(0) : ctx.kick() }
    if (play) pulse(r.left + x * r.width, r.top + y * r.height, s * s * 1.5)
    obj.classList.add('lit'); setTimeout(() => obj.classList.remove('lit'), 160)
  }, { signal: ctx.signal })
  if (ART) for (const e of ['focus', 'blur', 'keydown']) turn.addEventListener(e, () => { const v = turn.matches(':focus-visible'); if (v !== ringed) { ringed = v; shown = -1; line() } }, { signal: ctx.signal })
  const told = () => glass.setAttribute('aria-label', get('playing') ? 'Pause' : 'Play')      // what a tap does now, for a screen reader; the hand sees it on the water
  told()
  const stop = on('volume', (v) => { if (!mine) { asleep = false; gsap.killTweensOf(state); goal = null; ctx.demo = false; state.a = v * LAST; draw() } })

  // the crown turns up from silence by itself, once, and the water wakes with it. That is the instruction.
  const arrive = () => {
    if (!ART && !frames && !met && !ctx.again) { setTimeout(() => { if (!gone && !frames) awake() }, 2500); return }      // its pictures are still on the line: load() comes back here
    if (met || ctx.again || env.reduced || (!ART && !frames)) return awake()      // again: the visitor was already here when the camera began to move
    met = true; asleep = false; ctx.demo = true
    gsap.from(state, { a: 0, duration: 1.5, delay: ART ? 0.02 : 0.1, ease: ART ? 'steps(10, true)' : 'steps(10)', onUpdate: draw, onComplete: () => { ctx.demo = false; draw() }, onInterrupt: () => { ctx.demo = false } })
  }

  draw()
  return {
    async load({ now }) {
      await rimmed(); if (gone) return; await ctx.breathe()
      const w = obj.clientWidth
      sea = water($('.water'), { url: pick('crown', w, 0), box: phone ? [0.384829, 0, 0.269231, 0.565] : [0.165, 0, 0.707, 0.565], win: phone ? [0.384829, 0, 0.269231, 1] : [0, 0, 1, 1] })
      const there = await sea.load({ now })
      if (gone) return                                      // left while it was loading: free() has already given the water back
      if (!there) sea = null; else { loud(); sea.draw(0) }
      const all = []
      for (const n of PHASES) { all.push(await bitmap(pick(n, (w * box.w) / 3600, 0), { now })); await ctx.breathe(); if (gone) { all.forEach((f) => f.close()); return } }
      // each picture of the knurl goes to the graphics card here, half clear as it will be drawn between two clicks, and not in the first turn of the crown. The picture of the canvas makes the browser do it now
      cv.width = all[0].width; cv.height = all[0].height; cut()
      const gentle = tried('crown') && !env.reduced; for (const f of env.reduced || gentle ? [] : all) { c.globalAlpha = 0.5; c.drawImage(f, 0, 0); (await createImageBitmap(cv, 0, 0, 1, 1).catch(() => null))?.close(); await ctx.breathe() }
      if (gone) { all.forEach((f) => f.close()); return }
      frames = all; if (gentle) { warm = new Set([0]); thaw(all) } cv.setAttribute('data-live', ''); draw()
      if (ctx.peer('volume').open) arrive()
    },
    size() {
      const c = getComputedStyle(obj), [left, top, w] = [c.left, c.top, c.width].map(parseFloat), q = w / 3600, m = new DOMMatrix(c.transform)        // not offsetTop, which is rounded: the moves would end up to half a pixel beside the still
      near = { x: left + m.m41 + 1865.1 * q, y: top + 408.1 * q, rx: 1511.3 * q, ry: 1014.2 * q, box: [left + m.m41, top, 3600 * q, 2100 * q] }
      at = [left + m.m41, top, q]
      if (!phone) { const low = (document.querySelector('.top .mark')?.getBoundingClientRect().bottom ?? 70) + 10, pad = parseFloat(getComputedStyle($('.read')).left), edge = ctx.width - pad, seen = pts.filter((p) => top + p[1] * q > low && left + m.m41 + p[0] * q > pad * .6 && left + m.m41 + p[0] * q < edge); if (seen.length > 20) { lay(seen); line() } }
      if (ART) { shown = -1; line() }
      // the rim of the glass has less light where Menu stands: its middle is found in the frame of the render, its reach grows with the letters
      const menu = !phone && document.querySelector('.top .menu span')?.getBoundingClientRect()
      if (menu?.width) { spot = [{ x: left + m.m41, y: top, q }, menu]; dim()() }
      Object.assign(obj.style, { transformOrigin: `${1865.1 * q}px ${408.1 * q}px` })
    },
    // as long as the speaker plays its water moves, like every other water of the page: a minute without a hand, then it comes to rest. In silence nothing is drawn
    show() { if (!env.reduced) rest ??= join(grow); if (!env.reduced) leave ??= join((t, dt) => { if (!ctx.active || !sea) return null; const turns = ebb(dt); return sea.draw(t) || turns || (get('playing') && state.a > 0 ? false : null) }, { sea: true }); ctx.kick() },
    hide() { leave?.(); rest?.(); leave = rest = null },
    enter: arrive,
    // the water on the glass comes to rest before the camera moves, and wakes when it stands again
    progress() { loud(); ctx.kick() },
    /** The whole picture of the crown in the window: every move ends or begins in it. */
    box: () => near?.box,
    free() { gone = true; stop(); watch.kill(); gsap.killTweensOf(state); ctx.demo = false; sea?.free(); sea = null; frames?.forEach((f) => f.close()); frames = null },
  }
}
