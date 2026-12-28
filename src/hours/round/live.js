import { env, clamp, span, tried } from '../../core/env.js'
import { join } from '../../core/clock.js'
import { get, set, on } from '../../core/store.js'
import { count, buzz } from '../../ui/feel.js'
import { framing } from '../year/framing.js'
import { mm } from '../year/files.js'
import { ART, art, lay } from '../../core/art.js'
import { salt } from './salt.js'

export default function live(ctx) {
  const { $, $$, view } = ctx, dial = $('.dial'), arc = $('.arc'), num = $('.dial .num'), kinds = $$('[name=kind]')
  let s = null, f = framing(ctx.width, ctx.height, 0, ctx.bar), leave = null, flat = null, sound = 0

  const draw = (t) => s?.draw(f, t)
  const still = () => { if (!s) return; for (let i = 0; i < 60; i++) s.step(); draw(0) }
  const wake = () => (env.reduced ? still() : ctx.kick())
  const level = () => { if (s) { s.level = get('playing') === false ? 0 : get('volume') * sound; wake() } }
  // trial `curve`: dial and front arc as pictures, in millimetres round the speaker as in the drawing
  const ring = ART ? art($('.dial svg')) : null, front = ART ? art($('.faces svg')) : null
  let drawn = '', at = null
  const paint = (n) => {
    if (!at) { const c = getComputedStyle(dial), [l, t, w] = [c.left, c.top, c.width].map(parseFloat), [a, b = 0] = (c.translate === 'none' ? '0 0' : c.translate).split(' ').map(parseFloat); if (!(w > 0)) return; at = [l + a + w / 2, t + b + w / 2, w / 108, l + a, t + b] }
    const key = [n, devicePixelRatio, ...at].join(); if (key === drawn) return; const same = drawn.slice(drawn.indexOf(',')) === key.slice(key.indexOf(',')); drawn = key
    const t = import.meta.env.VITE_DAY ? performance.now() : 0, [x, y, q, px, py] = at, pen = lay(ring, [-47, -47, 47, 47], x, y, q, px, py), arc_ = (color, w, to) => { pen.strokeStyle = color; pen.lineWidth = w; pen.beginPath(); pen.arc(0, 0, 45, -Math.PI / 2, -Math.PI / 2 + to); pen.stroke() }
    arc_('rgb(255 255 255/.26)', 0.5, 2 * Math.PI); if (n) arc_('#fff3e2', 1.1, (2 * Math.PI * n) / 100)
    if (!same) { const f = lay(front, [-65, -52, -34, 52], x, y, q, 0, 0); f.strokeStyle = '#fff3e2'; f.lineWidth = 1.6; f.stroke(new Path2D('M-37.3-49.5A62 62 0 0 0-37.3 49.5')) }
    if (import.meta.env.VITE_DAY) (window.__art ??= []).push(['round', Math.round(t), +(performance.now() - t).toFixed(2), n])
  }
  const face = (v) => {
    const n = Math.round(v * 100)
    if (ART) paint(n)
    count(num, n); arc.style.strokeDasharray = `${n} 100`; arc.style.opacity = n ? 1 : 0
    dial.setAttribute('aria-valuenow', n); dial.setAttribute('aria-valuetext', `${n} of 100`)
  }
  const pick = () => {
    const all = kinds.find((r) => r.checked).value === 'field'
    view.classList.toggle('oneway', !all); keep()
    for (const z of [s, flat]) if (z) z.round = all
    wake()
  }
  /* no salt among the letters, those of the header included: their boxes, in px of the window */
  const keep = () => {
    const box = view.getBoundingClientRect(), list = [...$$('.every h2 span'), $('.every p'), $('.compare'), view.classList.contains('oneway') ? $('.faces span') : null]
    for (const z of [s, flat]) if (z) {
      const put = (r, i, y = box.top) => z.keep.set(r ? [r.left - box.left + r.width / 2, r.top - y + r.height / 2, r.width / 2, r.height / 2] : [0, 0, 0, 0], i * 4)
      for (let i = 0; i < 6; i++) put(list[i]?.getBoundingClientRect(), i)
      put(document.querySelector('.top .mark')?.getBoundingClientRect(), 6, 0)
      const [a, b] = ['.buy', '.menu'].map((q) => document.querySelector('.top ' + q)?.getBoundingClientRect())
      put(a && b && new DOMRect(a.left, b.top, b.right - a.left, b.height), 7, 0)
    }
    if (flat) { clearTimeout(later); later = setTimeout(() => flat?.still(f), 60) }
  }
  let later = 0

  /* the same crown, from above: turn it round its centre, one click is 4 % */
  const o = { signal: ctx.signal }
  let from = null, turned = 0, n0 = 0
  // A finger that scrolls often begins on the dial, or passes it. So a finger turns it only once it has gone 10 px and clearly sideways, as on the crown of Volume (hours/volume/live.js); when the browser takes the finger over for scrolling, or the page has moved under it, the volume goes back to where it was. Mouse and keys as ever. ?try=olddial: as before
  let hold = null
  const giveBack = () => { if (hold?.turns) put(n0); from = hold = null }
  const angle = (e) => { const r = dial.getBoundingClientRect(); return (Math.atan2(e.clientY - r.top - r.height / 2, e.clientX - r.left - r.width / 2) * 180) / Math.PI }
  const put = (n) => { n = clamp(0, 25, n); if (n !== Math.round(get('volume') * 25)) { buzz(5); set({ volume: n / 25 }) } }
  dial.addEventListener('pointerdown', (e) => { dial.setPointerCapture(e.pointerId); from = angle(e); turned = 0; n0 = Math.round(get('volume') * 25); hold = e.pointerType === 'touch' && !tried('olddial') ? { x: e.clientX, y: e.clientY, page: scrollY, turns: false } : null }, o)
  dial.addEventListener('pointermove', (e) => { if (from === null) return
    if (hold) {
      if (Math.abs(scrollY - hold.page) > 3) return giveBack()
      if (!hold.turns) { const x = Math.abs(e.clientX - hold.x); if (x < 10 || x < 1.2 * Math.abs(e.clientY - hold.y)) return; hold.turns = true; from = angle(e); return }
    }
    const a = angle(e); turned += ((a - from + 540) % 360) - 180; from = a; put(n0 + Math.round(turned / 14.4)) }, o)
  dial.addEventListener('pointercancel', giveBack, o)
  for (const v of ['pointerup', 'lostpointercapture']) dial.addEventListener(v, () => { from = hold = null }, o)
  dial.addEventListener('keydown', (e) => {
    const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 5, PageDown: -5, Home: -25, End: 25 }[e.key]
    if (!d) return
    e.preventDefault(); put(Math.round(get('volume') * 25) + d)
  }, o)
  for (const r of kinds) r.addEventListener('change', pick, o)
  const stop = on('volume', (v) => { face(v); level(); if (flat) { flat.level = v; keep() } })
  const stopPlay = on('playing', level)                    // a tap on the glass in Volume: without sound the salt lies loose
  face(get('volume'))

  return {
    size() { f = framing(ctx.width, ctx.height, 0, ctx.bar); if (ART) { at = null; paint(Math.round(get('volume') * 100)) } keep(); if (env.reduced) still() },
    async load() {
      const mine = ctx.signal, z = salt(ctx, ctx.canvas()), im = $('.ground img'), able = await z.load()
      // the speaker first, then the salt: without its picture the rings would lie round an empty place
      while (!(im.complete && im.naturalWidth)) { await new Promise((r) => { im.addEventListener('load', r, { once: true }); setTimeout(r, 1500) }); if (mine.aborted) { z.free(); return } }
      await im.decode?.().catch(() => {})
      if (mine.aborted) { z.free(); return }
      view.classList.add('there')
      if (able) s = z; else { flat = z; flat.level = get('volume') }
      pick(); level(); ctx.redraw()
    },
    show() { if (!env.reduced) leave ??= join((t, dt) => { if (!ctx.active) return null; if (!s) return; const m = s.step(dt || undefined); draw(t); return m > 0.0004 }); ctx.kick() },
    hide() { leave?.(); leave = null; if (s && !env.reduced) { s.show = 0; draw(0) } },          // no salt is left on the rock for the moment the camera comes down again
    progress(p) {
      // the camera stands straight above. The salt lies loose, the sound finds it, and before noon it stops: the rings loosen, then the wind has the salt
      const calm = env.reduced, heard = calm ? 1 : +(p.k > 0.02 && p.k < 0.8) * (1 - span(p.k, 0.66, 0.8)), show = calm ? 1 : 1 - span(p.k, 0.78, 0.96)
      if (s) { s.show = show * (calm ? 1 : p.say); s.words = 1 }
      if (flat) ctx.canvas().style.opacity = heard ? show : show * 0.6
      if (heard !== sound) { sound = heard; level() }
      wake()
    },
    /** Where the plate of rock lies in the window: The year has the same, so between the two only the light changes. */
    box() { const c = framing(ctx.width, ctx.height, 0, ctx.bar), [x, y, w, h] = mm('round'); return [c.x + x * c.s, c.y + y * c.s, w * c.s, h * c.s] },
    free() { stop(); stopPlay(); clearTimeout(later); leave?.(); s?.free(); flat?.free(); s = flat = null },
  }
}
