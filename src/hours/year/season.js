// The year in numbers: which date the scroll stands for, how much of the low winter light lies on the rock then, and whether its words are dark or light.
// No window and no picture is needed for it, so a script can count how far the rock changes from one picture of a film to the next.
const clamp = (a, b, x) => Math.min(b, Math.max(a, x)), mix = (a, b, k) => a + (b - a) * k, soft = (x) => { x = clamp(0, 1, x); return x * x * (3 - 2 * x) }
/** The last place between a and b where `yes` holds. */
const find = (a, b, yes) => { for (let i = 0; i < 24; i++) { const m = (a + b) / 2; if (yes(m)) a = m; else b = m } return (a + b) / 2 }
/** The stretch while the clock stands at noon, as shares of it: June holds, the months run, December holds, and the year comes home. June again, and a rest.
 *  A date is a number: 6 is June, 12 December, 18 the next June. */
export const RUN = [0.045, 0.43], HOME = [0.5, 0.912]
/** The same noon on the way out: the sun stands as high in January as in November. */
export const twin = (v) => (v > 12 ? 24 - v : v)

/** The sun gives less light the lower it stands: from autumn to December the rock grows deeper. On half-lit rock neither dark nor light words can be read well, so that moment lies between two of the names in the row,
 *  and every named month stands on rock that is clearly light or clearly dark. In upright windows the shadow grows up to the words of the header before the winter comes, and the ink has to be light by then: there the same
 *  change comes whole months earlier. tip(date): where the end of the shadow stands, in px from the top. value(date, mid): how bright the rock is if its change lies round `mid`. */
const HALF = 0.6, LEVEL = 0.5
export const plan = (up, tip, value) => { const turn = up ? clamp(7.5, 9.5, Math.floor(find(6, 12, (m) => tip(m) > 56) + 0.5) - 0.5) : 9.5; return { turn, mid: find(turn - HALF, 12, (m) => value(turn, m) < LEVEL) } }
export const lateAt = (pos, mid) => soft((pos - mid + HALF) / (2 * HALF))

/** The days pass more slowly while much changes: a day costs its time, times HOLD the brightness it takes from the rock, and times WAY what moves in the window (per 100 px: the end of the shadow as long as it is in the picture,
 *  or the rock at the rim while the camera draws back). So the shadow grows by almost the same way in every picture, although it gets longer ever faster toward the winter, and no picture takes more than a small share of the light.
 *  Upright the shadow has the same way in less height, so the days wait a little longer for the light. */
const HOLD = { l: 14, p: 18 }, WAY = 4, DAYS = 600, EVEN = 0.1, RIM = 0.4
/** v(date): the brightness of the rock. see(date): { x, y, s, L }, where the camera has the speaker and how long the shadow is. a: the direction of the shadow in the window. Gives date(t), t: 0 June, 1 December. */
export const pace = (w, h, a, v, see, o) => {
  const date = (i) => 6 + (6 * i) / DAYS, tip = (f) => [f.x + Math.cos(a) * (f.L + 36) * f.s, f.y + Math.sin(a) * (f.L + 36) * f.s], cost = []; let p = see(6), was = v(6)
  for (let i = 1; i <= DAYS; i++) {
    const q = see(date(i)), is = v(date(i)), g = q.s / p.s, m = tip(p), n = tip(q)
    let px = 0; for (const x of [0, w]) for (const y of [0, h]) px = Math.max(px, Math.hypot(q.x + (x - p.x) * g - x, q.y + (y - p.y) * g - y))
    // beyond the rim the end of the shadow counts for less and less, so that it leaves the window at its pace and does not rush out
    const out = Math.max(Math.min(-m[0], -n[0]) / w, Math.min(-m[1], -n[1]) / h); px = Math.hypot(px, Math.hypot(n[0] - m[0], n[1] - m[1]) * soft(1 - (out - .03) / RIM))
    cost.push(6 / DAYS + HOLD[o] * Math.max(0, was - is) + (WAY * px) / 100); p = q; was = is
  }
  // no corner in the pace where the camera sets off or the end of the shadow leaves the window: the cost of a day is shared with the days around it
  const r = Math.round((EVEN / 6) * DAYS * 2), bell = Array.from({ length: 2 * r + 1 }, (_, j) => Math.exp(-2 * ((j - r) / r) ** 2)), all = bell.reduce((s, x) => s + x), sum = [0]
  for (let i = 0; i < DAYS; i++) { let s = 0; for (let j = -r; j <= r; j++) { const n = i + j; s += bell[j + r] * cost[n < 0 ? -n - 1 : n >= DAYS ? 2 * DAYS - 1 - n : n] } sum.push(sum[i] + s / all) }
  return (t) => { if (t <= 0) return 6; if (t >= 1) return 12; const want = t * sum[DAYS]; let i = 0, n = DAYS; while (n - i > 1) { const m = (i + n) >> 1; if (sum[m] <= want) i = m; else n = m } return date(i + (want - sum[i]) / (sum[n] - sum[i])) }
}
/** Begins softly and arrives softly, and keeps one pace in between. */
const ease = (t) => { const e = 0.17, p = 1 / (1 - e); return t < e ? (p * t * t) / (2 * e) : t > 1 - e ? 1 - (p * (1 - t) * (1 - t)) / (2 * e) : p * (t - e / 2) }
/** at: what pace() gave for this window. */
export const dateAt = (k, at) => (k < HOME[0] ? at(ease(clamp(0, 1, (k - RUN[0]) / (RUN[1] - RUN[0])))) : 24 - at(1 - ease(clamp(0, 1, (k - HOME[0]) / (HOME[1] - HOME[0])))))

/** How much light is left at the upper and the lower edge under the low sun: in June (only on short phones), until October, and from November on. */
const ENDS = { l: [[.65, .7], [.75, .69], [.84, .75]], p: [[.65, .7], [.7, .665], [.84, .75]] }       // upright the words are light from late summer on, so the edges are a touch deeper then
export const endsAt = (pos, o) => ENDS[o][1].map((v, i) => mix(mix(ENDS[o][0][i], v, clamp(0, 1, (pos - 6) / 3.5)), ENDS[o][2][i], clamp(0, 1, pos - 10)))
/** Where words stand, at the upper edge (the header) and at the lower one (headline and months), the rock gets a little more even, never the letters stronger: under dark words its hollows come up, under light words its palest lichen goes down, each by at most so much.
 *  It belongs to the date and not to stopping, and it is nothing in June, where the moves join. It lets go slowly while the light turns, and October is even enough by itself, so no picture of a film changes by more than the light does. 0..1: dark words; -1..0: light words. light.js, EVEN. */
export const evenAt = (pos, v) => soft((pos - 6.2) / 0.8) * soft((v - 0.4) / 0.22) - soft((0.31 - v) / 0.06)
/** At first the light goes evenly from all rock, and only in the deep of winter the picture is multiplied by itself (light.js). BAR: the brightness that stands for all rock while it goes evenly. */
export const BAR = 0.62, SELF = [0.5, 1], CURVE = 0.9
/** How bright the lit rock is, 0..1 as in a picture: the mean of the three rendered months, their shares and the winter light. */
export const rockValue = (months, w, late) => { const c = [0, 1, 2].map((k) => ['june', 'september', 'december'].reduce((a, m, i) => a + w[i] * months[m].mean[k], 0)), L = .2126 * c[0] + .7152 * c[1] + .0722 * c[2]; return L * (1 - CURVE * late * (1 - mix(BAR, L, soft((late - SELF[0]) / (SELF[1] - SELF[0]))))) }

/** The headline and the names of the months step back while the rock is neither light nor dark, and come back in the other ink. Not for a hand on the row. 0..1: how much of them is there. */
const AWAY = { l: [0.44, 0.565], p: [0.49, 0.575] }, FADE = 0.02
export const wordsAt = (v, o) => soft((v > LEVEL ? v - AWAY[o][1] : AWAY[o][0] - v) / FADE)
/** Dark words or light ones. The header decides, because it is there all the time: upright it stands where the light falls off to the upper edge, so its ground is half dark a little before the rest of the rock. */
const TURN = { l: 0.5, p: 0.54 }
export const inkAt = (v, o) => (v > TURN[o] ? 'dark' : 'light')
