// One behaviour for every small thing, taken from the product: light finds an edge, metal moves by a click, water carries it away.
import gsap from 'gsap'
import { CustomEase } from 'gsap/CustomEase'
import { SplitText } from 'gsap/SplitText'
gsap.registerPlugin(CustomEase, SplitText)
import { env, wide } from '../core/env.js'
CustomEase.create('click', 'M0,0 C.16,0 .2,1.05 .44,1.05 .64,1.05 .7,1 1,1')        // a machined stop: quick, one tiny overshoot
export const buzz = (ms) => { if (matchMedia('(pointer:coarse)').matches) navigator.userActivation?.hasBeenActive && navigator.vibrate?.(ms) }


/** Everything here listens on the document, so it also works for buttons that React makes later. */
export function startFeel() {
/* 1. Light finds the edge. The bright part of a button's edge follows the pointer. */
const PRESS = '.btn,.qty button,.word,.text,.link,.mark'
const at = (el, e) => { const r = el.getBoundingClientRect(); el.style.setProperty('--px', (e.clientX - r.left).toFixed(1) + 'px'); el.style.setProperty('--py', (e.clientY - r.top).toFixed(1) + 'px'); if (el.classList.contains('btn')) { el.style.setProperty('--gx', (e.clientX - r.left - 86).toFixed(1) + 'px'); el.style.setProperty('--gy', (e.clientY - r.top - 86).toFixed(1) + 'px') } }      // --gx, --gy: the corner of the picture of the light, 172 px wide
document.addEventListener('pointermove', (e) => { if (e.pointerType !== 'touch') { const b = e.target.closest?.('.btn'); if (b) at(b, e) } }, { passive: true })

/* 2. Metal moves by a click. The press shows for at least 90 ms, so a quick tap is still seen. */
let held = null
document.addEventListener('pointerdown', (e) => { const b = e.target.closest?.(PRESS); if (!b || b.disabled || b.getAttribute('aria-disabled') === 'true') return; at(b, e); b.classList.add('down'); held = [b, performance.now()]; buzz(6) }, { passive: true })
const up = () => { if (!held) return; const [b, t] = held; held = null; setTimeout(() => b.classList.remove('down'), Math.max(0, 90 - (performance.now() - t))) }
addEventListener('pointerup', up); addEventListener('pointercancel', up)

/* 3. Water carries it away. A ring leaves the point you pressed and stays inside the button. */
document.addEventListener('click', (e) => { const b = e.target.closest?.('.btn'); if (!b || env.reduced) return; if (e.detail === 0) { b.style.setProperty('--px', '50%'); b.style.setProperty('--py', '50%') } b.classList.remove('ring'); void b.offsetWidth; b.classList.add('ring'); b.addEventListener('animationend', () => b.classList.remove('ring'), { once: true }) })

}

/* The pulse. One wave, one speed. Whatever it passes moves a few pixels and settles. */
export const SPEED = 1500 // px per second
let live = null
export function pulse(x, y, power = 1, reach = 1) {
  if (env.reduced || power <= 0) return 0
  live?.()
  const set = [...document.querySelectorAll('[data-feel]')].filter((e) => e.getClientRects().length).map((el) => { const r = el.getBoundingClientRect(), dx = r.left + r.width / 2 - x, dy = r.top + r.height / 2 - y, d = Math.hypot(dx, dy) || 1; return { el, d, ux: dx / d, uy: dy / d, a: power * 11 * reach * Math.exp(-d / 1100) * (+el.dataset.feel || 1) } })
  const t0 = performance.now(), end = Math.max(...set.map((s) => s.d)) / SPEED + 1.1
  const tick = () => { const t = (performance.now() - t0) / 1000
    for (const s of set) { const q = t - s.d / SPEED; if (q < 0) continue; const m = s.a * Math.sin(q * 30) * Math.exp(-q * 5.2); s.el.style.translate = `${(s.ux * m).toFixed(2)}px ${(s.uy * m).toFixed(2)}px`; if (s.el.classList.contains('ch')) s.el.style.rotate = (m * .16).toFixed(2) + 'deg' }
    if (t > end) live() }
  live = () => { gsap.ticker.remove(tick); set.forEach(({ el }) => { el.style.translate = ''; el.style.rotate = '' }); live = null }
  gsap.ticker.add(tick); buzz(Math.round(8 + power * 26))
  return (el) => { const r = el.getBoundingClientRect(); return Math.hypot(r.left + r.width / 2 - x, r.top + r.height / 2 - y) / SPEED }   // seconds until the wave reaches el
}
/** Letters of a headline can feel the wave one by one. */
export const letters = (el) => { if (env.reduced) return; const s = SplitText.create(el, { type: 'words,chars', charsClass: 'ch', aria: 'auto' }); s.chars.forEach((c) => c.setAttribute('data-feel', '1')); return s }

/* Numbers are engraved on drums: only the digits that change turn, up for more and down for less. */
/** A number that follows the hand changes at once: a slide would always be caught halfway. The last digit has a fixed cell, so the others stand still. */
export function count(el, n) { const t = String(n); if (el.dataset.v === t) return; el.dataset.v = t; el.innerHTML = `${t.slice(0, -1)}<span class="unit">${t.slice(-1)}</span>` }
export function roll(el, text, { d = .34 } = {}) {
  text = String(text); const old = el.dataset.v ?? ''; if (old === text) return
  const num = (s) => +s.replace(/[^\d.]/g, ''), dir = num(text) >= num(old) ? 1 : -1; el.dataset.v = text
  el._t?.progress(1); const n = text.length, pad = old.padStart(n).slice(-n)
  el.innerHTML = `<span class="sr">${text}</span>` + [...text].map((c, i) => `<span class="dg" aria-hidden="true"><span class="new">${c === ' ' ? '&nbsp;' : c}</span>${old && pad[i] !== c && !env.reduced ? `<span class="off">${pad[i] === ' ' ? '' : pad[i]}</span>` : ''}</span>`).join('')
  const off = [...el.querySelectorAll('.off')]; if (!off.length) return
  const on = off.map((o) => o.previousElementSibling), st = { each: .035, from: 'end' }
  el._t = gsap.timeline({ onComplete() { off.forEach((o) => o.remove()) } }).fromTo(on, { yPercent: 100 * dir }, { yPercent: 0, duration: d, ease: 'click', stagger: st }, 0).fromTo(off, { yPercent: 0 }, { yPercent: -100 * dir, duration: d, ease: 'click', stagger: st }, 0)
}

/* A button that works, then says so: the level line fills its lower edge, the label turns over like a digit. */
export async function work(btn, job, done) {
  if (btn.getAttribute('aria-busy') === 'true') return; const label = btn.querySelector('.lb') ?? btn, was = label.textContent; btn.style.minWidth = btn.offsetWidth + 'px'   // the plate keeps its width when its words change
  btn.setAttribute('aria-busy', 'true'); await Promise.all([job(), new Promise((r) => setTimeout(r, 500))]); btn.removeAttribute('aria-busy'); btn.classList.add('done'); turn(label, done)
  setTimeout(() => { btn.classList.remove('done'); turn(label, was) }, 1900)
}
export function turn(label, text) { if (env.reduced) { label.textContent = text; return } gsap.timeline().to(label, { yPercent: -60, opacity: 0, duration: .13, ease: 'power2.in' }).add(() => { label.textContent = text }).fromTo(label, { yPercent: 70, opacity: 0 }, { yPercent: 0, opacity: 1, duration: .26, ease: 'click' }) }

export function startTips() {
/* Tooltips are one more tab of the ground: no arrow, no shadow. 450 ms by pointer, at once by keyboard, never on touch. */
let tipEl = null, tipT = 0
const showTip = (el) => { hideTip(); tipEl = document.createElement('span'); tipEl.className = 'tt'; tipEl.setAttribute('aria-hidden', 'true'); tipEl.textContent = el.dataset.tip; document.body.append(tipEl); const r = el.getBoundingClientRect(), w = tipEl.offsetWidth; tipEl.style.left = gsap.utils.clamp(8, wide() - w - 8, r.left + r.width / 2 - w / 2) + 'px'; tipEl.style.top = r.top - tipEl.offsetHeight - 10 + 'px' }
const hideTip = () => { clearTimeout(tipT); tipEl?.remove(); tipEl = null }
document.addEventListener('pointerover', (e) => { if (e.pointerType === 'touch') return; const t = e.target.closest?.('[data-tip]'); clearTimeout(tipT); if (t) tipT = setTimeout(() => showTip(t), 450); else hideTip() })
document.addEventListener('focusin', (e) => { const t = e.target.closest?.('[data-tip]'); if (t && e.target.matches(':focus-visible')) showTip(t); else hideTip() })
document.addEventListener('focusout', hideTip); document.addEventListener('pointerdown', hideTip); document.addEventListener('keydown', (e) => e.key === 'Escape' && hideTip())
}
