// "Turn it up." gets louder with the ring: the letters gain weight (wght) and their stems a waist (VOLM), two axes of our own file.
// Up to 40 its width never changes: a heavier letter is wider, and the space between the letters takes that back. NAT is the natural width of the three words in em, kerning included,
// at every 5 % of volume, read from the font itself (look/advances.py). From 40 on the space stays as it is, so that the heaviest letters do not touch: "rn" is still .02 em apart at 100.
// The words then end up to .18 em farther to the right, in the .45 em of air before the number. They lie in a box of their own, so nothing beside them can move.
const NAT = [4.476, 4.487, 4.5, 4.5115, 4.5225, 4.537, 4.552, 4.568, 4.5825]
const AT = 40, LETTERS = 11, TIGHT = -0.03                  // at 40 it is set like the other large words: weight 500, style.css
export const STEPS = 100                                     // one step is a tenth of a px in the width of a stem: nobody sees it
export const WIDTH = NAT[AT / 5] + LETTERS * TIGHT           // em; the same number stands in style.css
const cut = (v) => { const x = Math.min(NAT.length - 1.001, v / 5), i = Math.floor(x); return NAT[i] + (NAT[i + 1] - NAT[i]) * (x - i) }
/** v: 0..100. What the words need for it: [font-variation-settings, letter-spacing]. */
export const loud = (v) => [`'FLAR' 100,'VOLM' ${v},'wght' ${Math.round(v <= AT ? 280 + 5.5 * v : 500 + ((v - AT) * 280) / 60)}`, `${(TIGHT + (NAT[AT / 5] - cut(v)) / LETTERS).toFixed(5)}em`]
