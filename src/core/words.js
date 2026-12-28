// Where the words of the header stand: [x, y, w, h] of the wordmark, of Buy (with the bag beside it) and of Menu, in px of the window. Measured once, and again when the window or the bag changes.
let boxes = null
/** n grows whenever they are measured anew. */
export const spots = Object.assign(() => boxes ??= ['.mark', '.buy', '.menu span'].map((s) => {
  const r = document.createRange(), of = (e) => { r.selectNodeContents(e); return r.getBoundingClientRect() }; let { left, top, right, bottom } = of(document.querySelector(`.top ${s}`))
  const bag = s === '.buy' && document.querySelector('.top .bag.has'); if (bag) { const b = of(bag); left = Math.min(left, b.left); right = Math.max(right, b.right) }
  return [left, top, right - left, bottom - top]
}), { n: 0 })
export const forget = () => { boxes = null; spots.n++ }
if (typeof document !== 'undefined') document.fonts?.ready.then(forget)
