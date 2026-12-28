// The header while the camera moves: an ink for the word on the left and one for the pair on the right, and a shade that falls off softly towards the top of the picture where neither ink could be read (rock and water in
// middle light). Nothing is read back from the card and nothing depends on when somebody stops: scripts/pictures/tops.mjs writes for every frame how dark and how bright its upper fifth is, in 64 by 10 cells, and plan()
// turns that, for the window as it is, into one curve for the whole move. The curve belongs to the frame. It is 0 where the move begins, and at the end it goes with the coming of the words, so both joints stay exact.
// Two inks (24 December): in the middle of Move 4 SKJÆR stands on the pale sea (dark letters 8.8, light ones 2.2) and Buy and Menu on the dark speaker (1.5 and 9). No single ink fits both. At every hour, in the menu and as
// long as the header has the focus of the keyboard all words have one ink.
// There is no glow round the letters of any kind. A soft dark one was there until then: on the plain blurred sea it read as a dirty cloud round SKJÆR.
import { clamp, mix, soft, wide } from './env.js'

export const COLS = 64, ROWS = 10, PART = 0.2             // as in tops.mjs
export const DEEP = 0.22, MOST = 0.25                    // so far down the window the shade reaches; so much darker it may get at the very top
const WANT = 5, WHITE = 1, BLACK = 0.004               // contrast it goes for, by the table; luminance of the two inks in a move (top.css, .far)
const LEVELS = 10, RUN = 2                               // the shade in tenths of the most, and by how many of them it may differ from one frame to the next: from nothing to all in five frames
const TURN = 0.6, SPAN = 6                               // what a change of ink costs, so that it only comes where the ground changes by itself; two changes of one side lie at least so many frames apart
const POOR = 3.3                                         // below this at a change neither ink can be read (the strap passes under Menu in Move 5): the words of that side go for the quarter of a second of the change (ui/top.js)
const REST = 4.6, DEEPER = 0.42                          // at rest: 4.5, and a trace for what the table does not know; so much shade it may have then
const BACK = 4                                           // frames: whoever turns round so soon after a change keeps the new ink for so long, so that the words do not flicker under a hand that goes to and fro
/** on: the shade; off only while a check looks at the picture without it. The inks are always chosen. one: the header has the focus of the keyboard, so all its words have one ink (ui/top.js). */
export const head = { on: true, one: false, nook: true }
/**
 * A second soft shade in the upper right corner alone, only at rest and only in a move that asks for it (def.nook: Move 5, where the strap and the sun on the water pass under Menu): a wide round falloff, gone at a quarter of the
 * width and of the height. Together with the first one it takes at most FULL of the light under a word. The same line stands in the shader (reel.js, TAIL).
 */
const NOOK = 0.25, FULL = 0.6, round_ = (x, y) => 1 - soft(Math.hypot(x, y) / NOOK)

/** What a word costs that cannot be read. */
const miss = (c) => 8 * Math.max(0, 4.5 / c - 1) + Math.max(0, WANT / c - 1)
/** How much of the shade there is at share y of the window. The same line stands in the shader (reel.js, TAIL). */
const at_ = (y) => 1 - soft(y / DEEP)
/** Share of a cell that is brighter than t: a tenth of it lies under a, a tenth over z, and the rest evenly between. */
const above = ([, a, z], t) => { const rim = 0.15 * (z - a) + 4; return t <= a ? 0.9 + 0.1 * Math.min(1, (a - t) / rim) : t >= z ? 0.1 * Math.max(0, 1 - (t - z) / rim) : 0.9 - (0.8 * (t - a)) / (z - a) }
/** The darkest and the brightest tenth of the ground under a word, as shares of white on the screen. at: where the frame lies in the window; word: [x, y, w, h], all in px. Every cell counts by how much of the word lies on it. */
const ground = (top, i, at, [x, y, w, h]) => {
  const c0 = clamp(0, COLS, ((x - at[0]) / at[2]) * COLS), c1 = clamp(0, COLS, ((x + w - at[0]) / at[2]) * COLS), r0 = clamp(0, ROWS - 0.2, ((y - at[1]) / at[3] / PART) * ROWS), r1 = clamp(r0 + 0.1, ROWS, ((y + h - at[1]) / at[3] / PART) * ROWS), cells = []; let all = 0
  for (let r = Math.floor(r0); r < Math.ceil(r1); r++) for (let c = Math.floor(c0); c < Math.ceil(c1); c++) {
    const p = ((i * ROWS + r) * COLS + c) * 2, m = (Math.min(c1, c + 1) - Math.max(c0, c)) * (Math.min(r1, r + 1) - Math.max(r0, r)); cells.push([m, top[p], top[p + 1]]); all += m
  }
  const find = (share) => { let a = 0, z = 255; for (let k = 0; k < 9; k++) { const t = (a + z) / 2; cells.reduce((s, q) => s + q[0] * above(q, t), 0) / all > share ? (a = t) : (z = t) } return ((a + z) / 510) ** (2 / 2.2) }
  return [find(0.9), find(0.1)]
}
/** What one word reaches on its ground [lo, hi, g] (lo, hi as shares of white on the screen, g: how much of the shade reaches it) with ink v under shade s. */
const reach = ([lo, hi, g, n], v, s, c = 0) => { const k = (1 - s * g) * (1 - c * n); return v === 'light' ? (WHITE + 0.05) / ((hi * k) ** 2.2 + 0.05) : ((lo * k) ** 2.2 + 0.05) / (BLACK + 0.05) }
const other = (v) => (v === 'light' ? 'dark' : 'light')

/**
 * The cheapest way through the move for all sides at once: at every frame the ink of every side (as the number of its changes so far, at most two) and the shade, which they share. Every step of it is looked at (99 states a
 * frame for two sides), so the place of a change is judged together with the shade that has to come before it.
 * sides[s][i](v, shade): what the words of side s reach on frame i. a, b: the inks at both ends. shades(i): the shades to choose from; at frame 0 only the first of them. may[s]: false: this side keeps its ink.
 */
const course = (n, sides, a, b, shades, may, dense) => {
  const run = Math.max(1, Math.round(RUN / dense)), S = sides.length, C = 3 ** S, L = shades(0).length, N = C * L, HIGH = 1e9, came = new Int16Array(n * N), inks = [a, other(a), a]
  const count = Array.from({ length: C }, (_, c) => Array.from({ length: S }, (_, s) => Math.floor(c / 3 ** s) % 3)), legal = count.map((q) => q.every((k, s) => !k || may[s]))
  // from which counts one gets to c: every side either as it was or with one change less
  const steps = count.map((q) => { const l = []; for (let m = 0; m < 2 ** S; m++) { if (q.some((k, s) => m >> s & 1 && !k)) continue; l.push([q.reduce((c, k, s) => c + (k - (m >> s & 1)) * 3 ** s, 0), q.reduce((t, _, s) => t + (m >> s & 1), 0)]) } return l })
  let cost = new Float64Array(N).fill(HIGH), next = new Float64Array(N)
  for (let i = 0; i < n; i++) {
    const list = shades(i), here = sides.map((q) => [0, 1].map((k) => list.map((s) => miss(q[i](inks[k], s)))))
    for (let c = 0; c < C; c++) for (let l = 0; l < L; l++) {
      let low = HIGH, who = 0
      if (!i) low = c || l ? HIGH : 0
      else if (legal[c]) for (const [d, t] of steps[c]) for (let m = Math.max(0, l - run); m <= Math.min(L - 1, l + run); m++) { const v = cost[d * L + m] + t * TURN * dense + Math.abs(l - m) * 0.01; if (v < low) { low = v; who = d * L + m } }
      if (low < HIGH) { for (let s = 0; s < S; s++) low += here[s][count[c][s] % 2][l]; low += list[l] / 4 }
      next[c * L + l] = low; came[i * N + c * L + l] = who
    }
    [cost, next] = [next, cost]
  }
  let end = -1; for (let q = 0; q < N; q++) if (count[(q / L) | 0].every((k) => inks[k] === b) && (end < 0 || cost[q] < cost[end])) end = q
  const turns = sides.map(() => []), shade = new Array(n)
  for (let i = n - 1, q = end; i >= 0; i--) { const c = (q / L) | 0; shade[i] = shades(i)[q % L]; q = came[i * N + q]; if (i) count[(q / L) | 0].forEach((k, s) => { if (k < count[c][s]) turns[s].unshift(i) }) }
  return { turns, shade }
}
/** The corners of the curve go, its first frame stays 0. */
const round = (l, times) => { for (let k = 0; k < times; k++) l = l.map((v, i) => (i ? (l[i - 1] + 2 * v + (l[i + 1] ?? v)) / 4 : 0)); return l }

/**
 * top: the table of the move, frames: how many it has. k: rows of the table for each step from one frame to the next, 1 or 2; with 2 there is a row for the calculated picture half way, too, where frames are far apart
 * (24 December: the strap ran under Buy between two frames, and no row knew it). From here on i counts rows; read() and stand() are asked in frames. at(i): the box of frame i in the window. words(i): the boxes of the words that are there, [those on the left, those on the right]. H: height of the window. a, b: the inks of the
 * hour before and of the one after. Gives the shade for every frame, turns (for each side the frames at which its ink changes; the third list is for one ink for all words) and worst: what each side reaches on every frame.
 */
export function plan(top, frames, at, words, H, a, b, W = wide(), k = 1) {
  const n = (frames - 1) * k + 1
  const on = Array.from({ length: n }, (_, i) => { const box = at(i); return words(i).map((l) => l.map((w) => [...ground(top, i, box, w), at_((w[1] + w[3] / 2) / H), round_((W - w[0]) / W, (w[1] + w[3] / 2) / H)])) })
  const all = (l) => (v, s) => { let m = 99; for (const q of l) m = Math.min(m, reach(q, v, s)); return m }
  const sides = [0, 1].map((s) => on.map((q) => all(q[s]))), whole = [on.map((q) => all(q.flat()))], list = Array.from({ length: LEVELS + 1 }, (_, l) => (l / LEVELS) * MOST), may = [true, true]
  let way = course(n, sides, a, b, () => list, may, k)
  const short = way.turns.map((t) => t.length > 1 && t[1] - t[0] < SPAN * k); if (short.some(Boolean)) way = course(n, sides, a, b, () => list, short.map((v) => !v), k)
  const shade = round(way.shade, 2 * k), one = course(n, whole, a, b, (i) => [shade[i]], [true], k).turns[0], turns = [...way.turns, one]
  const ink = (t, i) => (t.filter((v) => i >= v).length % 2 ? other(a) : a)
  const worst = sides[0].map((_, i) => { const v = way.turns.map((t) => ink(t, i)); return { ink: v, with: sides.map((q, s) => q[i](v[s], shade[i])), without: sides.map((q, s) => q[i](v[s], 0)), one: whole[0][i](ink(one, i), shade[i]) } })
  const dips = turns.map((t, s) => t.map((v) => [v - 1, v].some((i) => (s < 2 ? worst[i]?.with[s] : worst[i]?.one) < POOR)))
  return { a, b, n, k, on, turns, shade, worst, dips, at: null, back: [-1, -1, -1], dip: [false, false, false] }
}
/** What counts at place x of the move, in frames (12.4: between the 12th and the 13th): the inks of SKJÆR, Buy and Menu, the shade, whether a side still wears an ink only because the hand has just turned round, and which words go for the moment of the change. */
export const read = (p, x_) => {
  const x = x_ * p.k, BACK_ = BACK * p.k
  const i = clamp(0, p.n - 1, Math.floor(x)), j = Math.min(p.n - 1, i + 1), f = clamp(0, 1, x - i)
  // at: how many changes of a side lie behind. back: the one that was made last, as long as the camera is not BACK frames beyond it. Until then it is not made undone, unless the picture stands (letGo)
  p.at ??= p.turns.map((t) => t.filter((v) => x >= v - 0.5).length)
  const [l, r, one] = p.turns.map((t, s) => {
    if (p.back[s] >= 0 && Math.abs(x - t[p.back[s]] + 0.5) >= BACK_) p.back[s] = -1
    while (p.at[s] < t.length && x >= t[p.at[s]] - 0.5 && p.back[s] !== p.at[s]) { p.back[s] = p.at[s]; p.dip[s] = p.dips[s][p.at[s]]; p.at[s]++ }
    while (p.at[s] && x < t[p.at[s] - 1] - 0.5 && p.back[s] !== p.at[s] - 1) { p.at[s]--; p.back[s] = p.at[s]; p.dip[s] = p.dips[s][p.at[s]] }
    return p.at[s] % 2 ? other(p.a) : p.a
  })
  return [head.one ? [one, one, one] : [l, r, r], head.on ? mix(p.shade[i], p.shade[j], f) : 0, p.back.some((v) => v >= 0), head.one ? [false, false, false] : [p.dip[0], p.dip[1], p.dip[1]]]
}
/**
 * The picture stands at place x: the shade nearest to that of the curve with which both sides reach it, at most DEEPER, each side with its better ink, its own first.
 * nook: so much of the second shade in the corner, 0 wherever the first one is enough. weak: what the worst word reaches where no shade is enough; then the best one is given.
 */
export const stand = (p, x_) => {
  const x = x_ * p.k
  const i = clamp(0, p.n - 1, Math.floor(x + 0.01)), j = x - i > 0.01 ? Math.min(p.n - 1, i + 1) : i, base = mix(p.shade[i], p.shade[j], clamp(0, 1, x - i)), now = read(p, x_)[0], words = head.one ? [[...p.on[i].flat(), ...p.on[j].flat()]] : [0, 1].map((s) => [...p.on[i][s], ...p.on[j][s]])
  const least = (l, v, s, c) => l.reduce((m, w) => Math.min(m, reach(w, v, s, c)), 99), all = Array.from({ length: 26 }, (_, k) => (k / 25) * DEEPER).sort((a, b) => Math.abs(a - base) - Math.abs(b - base)); let best = null
  for (const c of p.nook && head.nook ? Array.from({ length: 13 }, (_, k) => k / 20) : [0]) {
    for (const s of [base, ...all]) {
      if (c && words.flat().some(([, , g, n]) => n > 0 && (1 - s * g) * (1 - c * n) < 1 - FULL)) continue
      const inks = words.map((l, k) => { const v = now[k]; return least(l, v, s, c) >= REST || least(l, v, s, c) >= least(l, other(v), s, c) ? v : other(v) }), low = Math.min(...words.map((l, k) => least(l, inks[k], s, c)))
      if (!best || low > best.low + (c ? 0.05 : 0)) best = { inks, shade: s, nook: c, low }
      if (low >= REST) break
    }
    if (best.low >= REST) break
  }
  const [l, r = l] = best.inks; return { ink: [l, r, r], shade: best.shade, nook: best.nook, weak: best.low < REST ? best.low : 0 }
}
/** The picture stands: every side takes the ink that is right there, also when somebody has just turned round. */
export const letGo = (p) => { p.back = [-1, -1, -1] }
