// Every kind of drawing needs a program of its own on the graphics card, and the browser builds it when the kind first appears:
// 50 to 120 ms each, in which nothing moves. So each kind is drawn once at rest, three pixels large, in the corner of the
// window and too faint to see, one after the other. A trace names the kinds (skia.gpu, CreatePipeline); this list answers it.
// scripts/check/order.mjs finds out which kind builds which program, and where the scroll asks for it first. Measured on 23 December at 1440 and 390: of the kinds that were tried, these seven build something
// the page needs, and in this order. The others built nothing new and are gone (they lie in _src-before-noon-2243/core/kinds.js, should the page change so much that they have to be tried again).
import { ART } from './art.js'
import { tried } from './env.js'

const S = 'position:absolute;left:.3px;top:.4px;width:3px;height:3px;', TURN = 'transform:rotate(.7deg) scale(1.013);', LAYER = 'will-change:transform,opacity;'
const kinds = (pic) => ({
  large: `<img src="${pic}" style="position:absolute;left:0;top:0;width:110vw;height:70svh;${TURN}${LAYER}opacity:.5">`,           // a photograph larger than the window: whole tiles of it, fading
  fading: `<img src="${pic}" style="${S}${TURN}${LAYER}opacity:.5">`,                                 // a layer that moves and fades
  lines: `<svg viewBox="0 0 270 270" style="position:absolute;left:0;top:0;width:270px;height:270px;overflow:visible;will-change:transform" fill="none" stroke="#0e1116"><path d="M1 9q134 9 268 0"/><path d="M1 20q134 9 268 0" stroke-opacity=".2"/></svg>`, // a long arc, opaque and clear; a short one goes another way in the browser and needs neither of these programs. It is drawn, then changed in one place (AGAIN): the browser loads what is there and draws into it, which is a program of its own
  mixed: `<b style="position:absolute;left:0;top:0;width:270px;height:60px;will-change:transform"><img src="${pic}" style="${S}${TURN}"><svg viewBox="0 0 270 60" style="position:absolute;left:0;top:0;width:270px;height:60px;overflow:visible"><path d="M1 9q134 9 268 0" fill="none" stroke="#0e1116"/></svg><i style="position:absolute;left:20px;top:22px;width:30px;height:20px;border-radius:2px;background:#0e1116"></i><span style="position:absolute;left:60px;top:22px;font-size:17px;color:#0e1116">Aa</span></b>`, // a photograph, an arc, words and a button in one layer
  curve: `<b style="${S}clip-path:path('M0 1C0 0 3 0 3 1C3 4 0 4 0 1')"><i style="${S}${LAYER}background:#0e1116"></i></b>`, // cut along a curve
})
// These stand by themselves and straight on the window: what fades there without a group is a program of its own (the window has another format than a layer). Nearly clear, one step of 255.
const ALONE = (tried('half') ? 'opacity:.002;' : 'opacity:.004;') + 'will-change:transform,opacity;position:fixed;z-index:20;pointer-events:none;left:0;top:0;width:var(--page,100vw);height:90svh;'
const alone = (pic) => ({
  photo: `<img src="${pic}" style="${ALONE}">`,
  shade: `<i style="${ALONE}transform:translate(.4px,.3px) scale(1.013);background:var(--fade) 0 0/8px 100% repeat-x"></i>`,      // a soft shade that lies between the pixels
})
/** All of them: [name, drawn inside the small box?, html] */
export const KINDS = (pic) => [
  ...Object.entries(kinds(pic)).map(([n, html]) => [n, true, html]),
  ...Object.entries(alone(pic)).map(([n, html]) => [n, false, html]),
]
/** What the first half screen needs: drawn before the page calls itself ready. */
const FIRST = ['large', 'photo', 'fading']
/** What comes next, on the way to the second and third hour: in the first quiet moments. */
const SOON = ['lines', 'mixed']
/** All that the page draws, in the order in which the scroll asks for it. Met one after the other while the first picture stands. */
export const OPENING = [...FIRST, ...SOON.filter((n) => !(ART && n === 'lines')), 'shade']
/** Until 25 December. What only a late hour needs: when that hour is two away, or nearer. */
export const LATE = { inside: 'curve', colours: 'shade' }
const AGAIN = {
  lines: (el) => { const [a, b] = el.querySelectorAll('path'); a.setAttribute('d', 'M1 9q134 7 268 0'); b.setAttribute('d', 'M1 20q134 7 268 0') },
  mixed: (el) => { el.querySelector('i').style.background = '#1b2430'; el.querySelector('span').textContent = 'Bb' },
}
const idle = () => new Promise((r) => (window.requestIdleCallback ? requestIdleCallback(r, { timeout: 160 }) : setTimeout(r, 16)))
export const draw = async (list, rest, frame) => {
  if (!list.length) return
  const el = document.createElement('div'); el.ariaHidden = true; el.inert = true
  document.body.append(el)
  for (const [name, inside, html] of list) {
    await rest()
    el.className = inside ? 'kinds' : ''; el.style.cssText = inside ? '' : 'position:fixed;left:0;top:0;width:0;height:0;pointer-events:none'
    el.innerHTML = html; await el.querySelector('img')?.decode().catch(() => {}); await frame(); await frame()
    if (AGAIN[name]) { await rest(); AGAIN[name](el); await frame(); await frame() }
  }
  el.remove()
}
/** which: 'first', 'soon', or the name of a kind. rest(): answers when nobody touches or scrolls the page. frame: waits for one frame. One kind at a time, never two in one frame. */
export const meet = async (pic, rest, frame, which) => {
  const all = KINDS(pic), calm = async () => { await rest(); await idle(); await rest() }
  return draw((which === 'first' ? FIRST : which === 'soon' ? SOON : [which]).map((n) => all.find(([m]) => m === n)), which === 'first' ? rest : calm, frame)
}
