// The one take. Between two hours lies a stretch of scroll that belongs to neither. In it either the camera moves (rendered frames on one canvas over the whole page) or the light changes
// (both pictures have the same camera). While the canvas is there it covers the window, so two framings can never be seen together: which hour stands behind it changes unseen.
//
// The place in the take is one number, g: 3 is the fourth hour at rest, 3.4 is 40 % of the way from it to the fifth... It follows the scroll exactly. Only when somebody comes to a move
// whose frames are not there yet does it wait at the hour before, and then catch up.
import { clamp, env, mix, soft, tried } from './env.js'
import { join } from './clock.js'
import { FIRST, film, learn, lineAtStart, lineOf, lineSeen, mesh, yields } from './film.js'
import { entry, file, has, pick, spare } from './pictures.js'
import { get, on } from './store.js'
import { cut, divide, share } from './divide.js'
import { duskOf, pace as runs, runOf, wayOf } from './places.js'
import { openLaw } from '../hours/dawn/opening.js'
import { MOVING, dots, reading } from './fine.js'
import { FLY, awakes, backdrops, blend, calm, context, hasty, wild, broken, drop, mixes, pace, place as set, shade, sharpen, show } from './reel.js'
import { head, letGo, plan, read, stand as legible } from './head.js'

/** In screens of scroll. OUT: the words leave. The camera starts at OUT and stands again LAND before the end; then the big picture comes up behind the last frame, and the words come. */
export const OUT = 0.1, LAND = 0.34, SEEM = 0.05, SAY = [0.12, 0.01]
/** When the camera starts on the way to p. def.dusk: [picture, screens] (screens per format: places.js): before it starts the light changes to that of the first frame, seen from the same place. The picture is that frame in full size; as long as there is none, the frame itself is taken. */
const lead = (p) => OUT + (p?.def.dusk && has(p.def.film, env.o) ? duskOf(p.def) : 0)
const TAU = 0.11, FAST = 1.6, PATIENCE = 4000, RAMP = 0.24        // PATIENCE: ms in which nothing at all arrives; as long as something comes the camera waits where it is
/** Starts slowly, goes evenly, ends slowly. It does not start from nothing: the resting picture was already drifting, and that goes on. */
export const glide = (t, r = RAMP, go = 0.22) => { const v = 1 / (1 - r + (go * r) / 2), a = v * (go * t + ((1 - go) * t * t) / (2 * r)), b = v * r * (1 + go) / 2; return t < r ? a : t > 1 - r ? 1 - (v * (1 - t) ** 2) / (2 * r) : b + v * (t - r) }

/** The window, read once a tick: asked for between two changes it makes the browser lay the page out again. */
export const size = { w: 1, h: 1, s: 1 }          // h: the height of a picture (the high window of a phone). s: one screen of scroll (the low one)
const films = new Map()
const PAUSE = (import.meta.env.VITE_DAY && /[?&]pause=(part|all)/.exec(globalThis.location?.search ?? '')?.[1]) || (tried('all6') ? 'all' : '')
/** The camera has passed the move of this film, its photograph stands, and what comes next in the direction of the hand is still on the line: then this film lets it go first. */
let going = 0, toward = 0
/** s375. What is fetched one after the other must never wait for a film that itself waits for one further down the line. After a jump to Round, Inside or Rain the coarse frames of the move behind came before the rest of the
 *  next one, and the move behind was stopped (gone) until the next one is complete: both waited until the camera needed the film (turn 289, 26 December). A stopped film goes to the end of the line, and what is alone in it may go. ?try=stuck: as it was, for comparing. */
const STUCK = tried('stuck')
const gone = (f) => {
  const k = parts.findIndex((p) => p.i && films.get(p.def.film + env.o) === f), at = Math.round(take.g)
  if (!going || k < 1 || f.missed || f.alone || (going > 0 ? take.g < k - 1e-6 : take.g > k - 1 + 1e-6) || (Math.abs(take.g - at) < 1e-6 && !stands(parts[at]))) return false
  const ahead = []; for (let j = going > 0 ? Math.floor(take.g + 1e-6) + 1 : Math.ceil(take.g - 1e-6); j > 0 && j < parts.length && ahead.length < 2; j += going) { const x = filmOf(parts[j]); if (x) ahead.push(x) }
  return !!ahead[0] && (PAUSE === 'all' ? !(ahead[0].has > 1) || (!!ahead[1] && !(ahead[1].has > 0)) : !(ahead[0].has > 0))
}
const turns = (goal) => {
  if (Math.abs(goal - toward) > 1e-4) { going = goal > toward ? 1 : -1; toward = goal }
  for (const f of films.values()) if (f?.line && f.passed()) f.halt()
}
/** When nothing may go to the card: while the menu is open, while another move runs, and while it runs itself; it then takes every second or fourth frame. A move that has not even those does not run (late). */
let ranAt = -1e9, ranQ = -1, again = 0
// FLY: a move that runs goes on loading what lies ahead of the hand. One comes before all others: the one that runs, or the next one, also while the camera waits for it; as soon as it can be drawn everywhere between two frames (half, and its backdrops) the others may, too
/** s404. Under a fast hand the card gets what is needed next. Once the camera is past the middle of a move and every second frame ahead of it is there, the next move in the direction of the hand gets what it needs, with its backdrops, before the frames that are still missing here;
 *  and as soon as the camera is out, that move is the first one, also while The Year lies between them: Move 3 began to load only when All round had come to rest, and flew at its limit (26 December). Nothing the way back needs is given up that was not given up before, only earlier. ?try=oldserve: as it was */
const SERVES = FLY === 'all' && !env.phone && !tried('oldserve'); let serving = null
/** s409. The program for frames with a backdrop (Moves 4 and 5) takes 1.1 to 1.3 s to be built. It was asked for when Move 4's film was opened on the card; where Moves 2 and 3 came late that was only behind the middle of Move 3, and Move 4 showed whole frames for a quarter of a second
 *  (26 December). So it is asked for once the camera is past the middle of Move 2. ?try=backslate: as it was */
const EARLYBACKS = !env.phone && !tried('backslate')
const serves = () => {
  serving = null; if (!SERVES || !going || env.reduced || room() < 2 || !canvas || broken() || !hasty()) return
  const g = take.g, on = going > 0, k = g % 1 ? Math.ceil(g) : 0, x = k ? filmOf(parts[k]) : null, q = g - (k - 1); if (x && ((on ? q < 0.5 : q > 0.5) || !held.includes(x))) return
  let j = on ? (k || g) + 1 : k ? k - 1 : g; while (j > 0 && j < parts.length && !filmOf(parts[j])) j += going
  const n = j > 0 && j < parts.length ? filmOf(parts[j]) : null, end = on ? 0 : 1; if (!n || missed.has(n) || n === x) return
  if (!x) { if (held[0] !== n) openOnly(parts[j], end); return }
  if (!held.includes(n)) { if (!x.eased() || x.whole + n.least > ROOM) return; hold([[x, end], [n, end]]); if (import.meta.env.VITE_DAY) (window.__served ??= []).push([Math.round(performance.now()), x.name, n.name, +q.toFixed(3)]) }
  serving = { x, n }
}
const leads = () => (!late && take.film && held.includes(take.film) ? take.film : held[0]), fits = (f) => f.enough()
const quiet = (x) => !!get('cover') || (serving?.x === x && held.includes(serving.n) && x.eased() && serving.n.starved()) || (FLY === 'all' ? ((f) => !!f && f !== x && !fits(f))(leads()) : (!!take.film && (take.film !== x || (x.ready && performance.now() - ranAt < 250))))
const MANY = !!import.meta.env.VITE_DAY && /[?&]book=many/.test(globalThis.location?.search ?? '')
/** Trial `later`: a fast hand, and what the next move needs is not there yet. Then nothing else is prepared. */
export const pressed = () => hasty() && !!leads() && !fits(leads())
let booked = false
let parts = [], canvas = null, redraw = () => {}, drawn = '', late = null, leave = null
/** g: where the picture stands. goal: where the scroll stands. el: the layer of the canvas. */
export const EDGE = tried('divides')
const GIVES = tried('gives'), LED = tried('edge'), TOO = tried('soonedge') ? 500 : 2400, PASS = 4.5, WAIT = 1500         // PASS: the edge crosses the window in no less than 0.22 s, however fast the hand is. WAIT: so long, in ms, the camera waits for a film once the hand wants on
/** s387. A film that cannot come in time: its way goes behind the straight edge, as long as it is not there. TOO: so late, in ms, it may be by forecast when the scroll leaves the hour, or so long the camera has stood there: half a second until 30 December, and then a slow line showed one straight edge after the other, which looks like a cut. Now such a line gets the light frames (lighten), and the camera rather stands for a moment. On the phone as before. ?try=noedge: without it. */
export const CUTS = !LED && !env.phone && !tried('noedge')
export const take = { g: 0, goal: 0, el: null, film: null, head: null, spots: () => [], ask: () => {}, parted: () => {} }        // ask(p): day.js fetches the picture of an hour. head: what the header does on the picture of a move, { ink: [SKJÆR, Buy, Menu] }, or null. spots(): where its words stand (ui/top.js). stops: only for a check that stands still for every picture of a film

export function startTake(list, again) {
  parts = list; redraw = again; raise(); awakes(() => { for (const f of held) f.more(); redraw() })
  on('cover', (v) => { if (!v) for (const f of held) f.more() })      // nothing goes to the card while the menu is open
}
/** Draws once more what stands there: the header has another ink because the keyboard has come to it (ui/top.js). */
export const look = () => redraw()
/** Somebody lets the camera move, or stops it (day.js, renew): what is on its way is forgotten, the frames are given back, and the canvas is made when it is needed for the first time. */
export const renewTake = () => { line++; late = null; stop(); bare = rest = base = rises = linger = poise = null; held0 = -1; swap = { i: -1, to: 0, k: 0 }; for (const f of held) f.close(); held = []; leaves(); last = null; raise() }
/** s412, a trial, off unless the address asks for it: what Move 1 does for the first time under the hand is done once while Dawn rests. warmdraw: a picture between two frames and a whole frame, drawn while the canvas is hidden. meetcanvas: the canvas stands in the window for two pictures with .4 % of its strength, showing Dawn's own first frame. */
const WARMDRAW = tried('warmdraw'), MEETCANVAS = tried('meetcanvas')
/** s418, trials, off unless the address asks for them. clearcanvas: like meetcanvas, but the canvas is wiped in the same picture and stands there at full strength with nothing in it. earlycanvas: that already as soon as the canvas has its context and the first photograph stands, without a frame, and clearcanvas after it. */
/** s419, trials as well. halfcanvas, earlyhalf: the same two with the empty canvas at half strength. fullcanvas, only to learn from: the frame itself at full strength, cut to a spot in the corner. */
const RULE = !env.phone && !['latecanvas', 'halfcanvas', 'meetcanvas', 'clearcanvas', 'earlycanvas', 'fullcanvas'].some(tried)      // s420: the rule on a computer, ?try=latecanvas: as it was
const HALFCANVAS = RULE || tried('halfcanvas') || tried('earlyhalf'), EARLYCANVAS = tried('earlycanvas') || tried('earlyhalf'), CLEARCANVAS = EARLYCANVAS || HALFCANVAS || tried('clearcanvas'), FULLCANVAS = tried('fullcanvas'), STRONG = HALFCANVAS ? '0.500' : '1.000'
/** Two pictures with the empty canvas in the window. draw(): what is drawn before it is wiped. on(): still nobody there. A picture counts only when the canvas was in it to the end (draw() takes it out of the window when the page draws at rest). */
const empties = async (draw, on, say, wipe = true, strong = STRONG) => {
  const picture = () => new Promise((r) => requestAnimationFrame(r)); let seen = 0, n = 0; await picture()
  while (seen < 2 && n < 8 && on()) {
    n++; draw(); if (wipe) { const g = context(); g.bindFramebuffer(g.FRAMEBUFFER, null); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT) }
    canvas.style.opacity = strong; canvas.setAttribute('data-live', ''); await picture(); if (canvas.hasAttribute('data-live')) seen++
  }
  if (!take.film) canvas.removeAttribute('data-live'); drawn = ''; if (import.meta.env.VITE_DAY) performance.mark(`reel ${say}: ${seen} of ${n} at ${strong}`)
}
const earlies = async () => {
  const on = () => !!context() && !broken() && size.w > 1 && calm.yes() && take.g === 0 && !(take.goal > 0) && !take.film
  while (!(on() && stands(parts[0]))) { await new Promise((r) => setTimeout(r, 30)); if (begun || take.g > 0 || performance.now() > 30000) return }
  const { w, h } = size, s = (env.phone ? Math.min(3, devicePixelRatio) : dots(w, h)) * MOVING, W = Math.round(w * s), H = Math.round(h * s)
  await empties(() => { if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H } }, on, 'cleared early')
}
const primes = async () => {
  if (EARLYCANVAS) await earlies()
  const picture = () => new Promise((r) => requestAnimationFrame(r)), still = () => calm.yes() && take.g === 0 && !(take.goal > 0) && !take.film && !broken() && !!filmOf(parts[1])?.ready && mixes() > 0
  while (!still()) { await new Promise((r) => setTimeout(r, 100)); if (begun || take.g > 0 || performance.now() > 30000) return }
  const f = filmOf(parts[1]), b = parts[1], { w, h } = size, q = 0.004, at = frameBox(1, f, false, true)(q), s = env.phone ? Math.min(3, devicePixelRatio) : dots(w, h), how = (k) => [at, w, h, Math.round(w * s * k), Math.round(h * s * k), 0, b.def.sun ?? [1, 0], 0]
  const whole = () => show(f.shot(0), ...how(MOVING)), said = [], ready_ = () => { shade(0, corner); sharpen(reading((at[2] * s) / f.w, q), null) }
  if (WARMDRAW) {
    ready_(); const two = f.cam ? f.pair(q, false, at[2]) : null; said.push(two && blend(two.a, two.b, f.cam(q), two.f, [f.w, f.h], f.grow, ...how(mixes())) ? 'pair' : 'no pair'); await picture()
    if (still()) { ready_(); said.push(whole() ? 'frame' : 'no frame'); await picture() }
  }
  if (MEETCANVAS && still()) {
    canvas.style.opacity = '0.004'; canvas.setAttribute('data-live', '')
    for (let i = 0; i < 2 && still(); i++) { ready_(); said.push(whole() ? 'seen' : 'not seen'); await picture() }
    await picture(); if (!take.film) canvas.removeAttribute('data-live')
  }
  if (FULLCANVAS && still()) { canvas.style.clip = 'rect(0px,8px,8px,0px)'; await empties(() => { ready_(); said.push(whole() ? 'cornered' : 'not drawn') }, still, 'cornered', false, '1.000'); canvas.style.clip = '' }
  if (CLEARCANVAS && still()) await empties(() => { ready_(); said.push(whole() ? 'wiped' : 'not drawn') }, still, 'cleared')
  drawn = ''; if (import.meta.env.VITE_DAY) performance.mark(`reel primed: ${said.join(', ')}`)
}
/** warmdraw: a new window size reaches the canvas as soon as the page rests and nobody sees it, not with the first frame of the next move. Never in the middle of one. */
let fitting = 0
const sizesUp = () => {
  if (!canvas || broken()) return; if (!calm.yes() || take.film || canvas.hasAttribute('data-live')) { fitting = setTimeout(sizesUp, 200); return }
  const { w, h } = size, s = (env.phone ? Math.min(3, devicePixelRatio) : dots(w, h)) * MOVING, W = Math.round(w * s), H = Math.round(h * s); if (w && h && (canvas.width !== W || canvas.height !== H)) { canvas.width = W; canvas.height = H; drawn = '' }
  if (import.meta.env.VITE_DAY) performance.mark(`reel fits: ${canvas.width}x${canvas.height}`)
}
const raise = () => {
  if (canvas || env.reduced) return
  const el = document.createElement('div')
  el.className = 'take'; el.ariaHidden = true; el.innerHTML = '<div><canvas></canvas></div>'
  document.querySelector('main').append(el)
  if (window.cards?.[1]) el.firstChild.replaceChildren(window.cards[1])
  take.el = el; canvas = el.querySelector('canvas')
  // no graphics card, or it was taken away: the photographs change in a short fade. When it is there again the moves are loaded again
  set(canvas, () => { canvas.removeAttribute('data-live'); drawn = ''; late = null; stop(); for (const f of held) f.close(); held = []; leaves(); last = null; redraw(true) }, () => redraw(true))
  if (WARMDRAW) addEventListener('resize', () => { clearTimeout(fitting); fitting = setTimeout(sizesUp, 400) })
  if (WARMDRAW || MEETCANVAS || CLEARCANVAS || FULLCANVAS) primes().catch((e) => console.error('[s412]', e))
  document.querySelector('main').addEventListener('load', (e) => { if (e.target.matches?.('.still img,.plate img')) redraw() }, true)      // a resting picture that was waited for (stands)
}
/** The film that leads to hour p, or null when there is none for this window: then the light changes, or the two pictures are exchanged in a short fade. */
const filmOf = (p) => {
  if (!p?.def.film || !has(p.def.film, env.o) || env.reduced || env.saveData || !canvas || broken()) return null
  const key = p.def.film + env.o
  if (!films.has(key)) { const f = make(p, LIGHT === 'all'); take.films = films; films.set(key, f.n >= 24 || location.search.includes('film') ? f : null) }
  return films.get(key)
}
const make = (p, light) => { const f = film(p.def.film, p.def.dusk?.[0] ?? p.def.carry?.[1], (x) => { if (FLY === 'all') for (const y of held) if (y !== x) y.more(); if (late || take.film === x) redraw() }, quiet, light && !!entry(p.def.film).light); if (PAUSE) f.passed = () => gone(f) || after(f); return f }
/**
 * The light frames, 30 December: the same moves with files a quarter as large (film.js, light). A line under SLOW bytes a ms gets them, so the camera flies there, too, instead of coming too late; and once they are all here and the page rests, the
 * large ones are fetched after them and take their place (betters). ?try=heavy: never, ?try=light: always and only these, for comparing.
 */
const LIGHT = tried('heavy') ? '' : tried('light') ? 'all' : 'slow', SLOW = 2000
let pace_ = 0
/** Bytes a ms, as they were seen last. */
const lineNow = () => (pace_ = lineSeen() || pace_ || lineAtStart()), slowNow = () => { const r = lineNow(); return LIGHT === 'slow' && r > 0 && r < SLOW }
const lightens = (p, f) => !!f && !f.light && !f.ready && !f.sets() && !!entry(p.def.film).light      // ready: the camera may fly with it already
/** The move into hour p goes on with the light frames. What has come of the large ones is given up. */
const lighten = (p) => {
  const old = filmOf(p); if (!old || old.light) return old
  const f = make(p, true), k = held.indexOf(old); old.end(); missed.delete(old); if (choice?.f === old) choice = null; films.set(p.def.film + env.o, f)
  if (k >= 0) { giveBack(old); held[k] = f; f.open(p.i > take.g ? 0 : 1) }
  if (pace_ > 0 && pace_ < 700) spare()
  if (import.meta.env.VITE_DAY) (window.__light ??= []).push([Math.round(performance.now()), f.name, Math.round(pace_)])
  return f
}
/** Would the light frames be here much earlier than the rest of the large ones? */
const heavy = (p, f) => { if (!lightens(p, f) || !slowNow()) return false; const l = entry(p.def.film).light, all = l.at.at(-1); return f.owes() > 1.4 * (all[1] + all[2]) + 300 * pace_ }
/** A slow line belongs to the camera. next: does the move that comes next, straight after this hour, still lack what it runs with? Otherwise: does any move further on? Then the pictures of the menu and what an hour only adds later wait. */
export const crowded = (next = false) => {
  if (LIGHT !== 'slow' || env.reduced || !slowNow()) return false
  const i = Math.floor(take.g + 1e-6), f = (p) => (p?.i ? filmOf(p) : null)
  if (next) { const x = f(parts[i + 1]); return !!x && going >= 0 && !x.sets() && !missed.has(x) }
  return parts.some((p) => p.i > i && f(p)?.sets() === false)
}
const finer = new Map()
/** The large frames after the light ones, while nobody needs the line and the page rests. my: the turn of fetchFilms it belongs to. */
const betters = async (p, my) => {
  const key = p.def.film + env.o, f = films.get(key); if (LIGHT !== 'slow' || !f?.light || env.saveData) return
  const g = finer.get(key) ?? make(p, false), mine = () => my === line && films.get(key) === f, nap = (ms) => new Promise((r) => setTimeout(r, ms)); finer.set(key, g); g.turn = my; g.passed = () => g.turn !== line
  for (const part of [0, 1]) { let over = false; const job = g.fetch(part).catch(() => {}).then(() => { over = true }); while (!over && mine()) await Promise.race([job, nap(100)]); if (!mine()) { g.halt(); return } }
  if (g.has < 2) return
  const takes = () => { films.set(key, g); finer.delete(key); g.passed = () => gone(g) || after(g); f.end(); missed.delete(f); if (import.meta.env.VITE_DAY) (window.__better ??= []).push([Math.round(performance.now()), g.name]) }, still = () => !late && take.goal % 1 === 0 && take.g === take.goal && take.film !== f
  while (mine()) {
    if (!held.includes(f) && take.film !== f) return takes()
    if (still() && !single()) {
      // it lies on the card as the next move: the large frames are laid beside it, and only when all of them are there they change places
      const end = p.i > take.g ? 0 : 1; g.open(end); while (mine() && still() && held.includes(f) && !(g.ready && g.full)) await nap(60)
      if (mine() && still() && held.includes(f) && g.ready && g.full) { held[held.indexOf(f)] = g; giveBack(f); return takes() }
      g.close()
    }
    await nap(250)
  }
}
/**
 * A way between two framings that has no film: the straight edge leads over it, with the scroll (divide.js, slide). pin: the way on which it stands now. A film that comes meanwhile has to wait until the edge has gone through or home.
 */
let pin = 0, gAt = 0, begun = false          // begun: the camera has left Dawn once; until then the time that the opening has held the page belongs to the wait
/** Films that did not come in time. Their ways have the edge until they are there with every second frame, and that is only looked at while the page rests at an hour. */
const missed = new Set(), returns = () => { for (const f of missed) if (f.ready && f.enough()) missed.delete(f) }
const flies = (p) => { if (!p || pin === p.i) return null; const f = filmOf(p); return f && missed.has(f) ? null : f }, splits = (p) => (LED || (CUTS && !!p && missed.size > 0 && missed.has(filmOf(p)))) && !env.reduced && !!p?.i && p.def.by !== 'light' && !flies(p)
/** Are both photographs of this way there, and has the frame of the move before it cleared? */
// s387: the hour that is left, too, or its blurred preview would stand beside the edge; and the new one has been painted unseen, one picture before
const paired = (p, d) => { const to = parts[d > 0 ? p.i : p.i - 1], from = parts[d > 0 ? p.i - 1 : p.i]; if (CUTS && !stands(from)) { urge(from); return false } if (!stands(to)) { urge(to); return false } if (CUTS && !to.shown && !to.soon) return false; return !rest?.more }
const split = (i, q) => { pin = i; return { low: i - 1, up: i, light: 1, split: q, alpha: 0, q, way: i } }
/** The hour that the edge brings next is painted before it moves: i, s as in stand(), k: how much of the hour at rest is through. -1: none. */
const NEXT = CUTS && !tried('scrollnear')
export const nears = (i, s, k) => {
  // s394. While the camera waits at an hour the scroll may be one hour further on. What counts then is where the camera goes: painted by the scroll, the hour it waits for never was, and it stood until the fade (turn 331, 26 December). ?try=scrollnear: as it was
  if (NEXT && !env.reduced && take.g % 1 === 0 && Math.abs(take.goal - take.g) > 0.01) { const on = take.goal > take.g; if (splits(parts[on ? take.g + 1 : take.g])) return on ? take.g + 1 : take.g - 1 }
  return nearby(i, s, k)
}
const nearby = (i, s, k) => (s >= 0 ? (splits(parts[i]) ? CUTS && take.g < i - 0.99 ? i : CUTS && take.g > i - 0.01 ? i - 1 : (s < OUT ? i : s > wayOf(parts[i].def) - SAY[0] ? i - 1 : -1) : -1) : k > 0.8 && splits(parts[i + 1]) ? i + 1 : k < 0.2 && splits(parts[i]) ? i - 1 : -1)
/**
 * s383, the line in the first seconds. On 20 Mbit/s the opening was held for up to 1.8 s and on 8 Mbit/s for 4 s, because everything came side by side (turns 302 and 312, 26 December). Now one after the other: what Move 1 runs with (every second frame) has the line
 * alone; then, where the line is slow, what Move 2 runs with; then the finer frames of both and the photographs further down. Only as long as the opening leads there: whoever jumps gets the pictures of the goal at once. ?try=oldline: as it was, for comparing.
 * lane(): does the line still belong to Move 1? lane(true): or to Move 2?
 */
const OLDLINE = tried('oldline'), OLDHOLD = tried('oldhold')
let wants = false, slow = null
const opens = () => { const q = globalThis.window?.opening; return !!q && /^(|alone|soon|in time|all)$/.test(q.free) && take.goal < 2.5 && take.g < 2 && performance.now() < 15000 }
export const lane = (both = false) => {
  if (OLDLINE || !opens()) return false
  const one = filmOf(parts[1]), two = filmOf(parts[2]); if (one?.name !== FIRST || (!one.has && one.part() === 0 && performance.now() > 6000)) return false
  if (!one.sets()) return true
  if (slow === null) { const r = lineOf(); slow = r > 0 && r < 4000 }
  return both && wants && slow && !!two && !two.sets() && !(missed.has(two) && stands(parts[2]))
}
/** s385. While the camera is in Move 1 and the hand goes on: can Move 2 run through when it gets there? Then it need not be complete to be ready, and nobody waits at Volume for the last frames. trek: where the scroll was in the last 0.15 s, quick: its pace, moves a ms. */
let trek = [], quick = 0
const foresees = () => {
  if (OLDHOLD || !(take.goal > 0 && take.goal < 1.5 && take.g < 1.001)) return
  const now = performance.now(), two = filmOf(parts[2]); if (!two || two.ready) return
  trek.push([now, take.goal]); while (trek.length > 2 && now - trek[0][0] > 150) trek.shift()
  const v = (take.goal - trek[0][1]) / Math.max(16, now - trek[0][0]); if (v < 0) return; if (take.goal < 1) quick = v
  if (quick > 1e-4 && two.short(Math.max(0, 1 - take.g) / quick, 1 / quick) < 0) two.hurry()
}
/** s387. The choice between flight and edge, once, when the scroll leaves the hour. RUN: so long, in ms, a hand takes for a move. k: the way, on: down the day. */
const RUN = 600
let rate_ = 0, choice = null, went = []
// s399. The edge is for a line that does not bring the film. Once every needed frame is here only the card is still busy, and the camera can go with the frames that lie on it (hurry): no edge beforehand, only the net after 0.5 s of standing (follow). ?try=cardcounts: as it was
const CARDCOUNTS = tried('cardcounts'); let flown = ''
const chooses = (k, on) => {
  const p = parts[k], f = CUTS && p?.i && p.def.by !== 'light' && !(k === 1 && on) && !env.reduced ? filmOf(p) : null
  if (!f || f.ready || missed.has(f) || pin === k) return
  rate_ = lineOf() || rate_; if (choice?.f === f && choice.on === on) return
  if (!CARDCOUNTS && f.sets()) {
    if (import.meta.env.VITE_DAY && flown !== `${k}${on}`) { flown = `${k}${on}`; (window.__cuts ??= []).push({ at: Math.round(performance.now()), way: k, on, late: Math.round(f.short(0, RUN, !on, rate_)), line: Math.round(rate_), by: 'flight, all here', stands: stands(parts[on ? k : k - 1]) }) }
    return
  }
  if (!rate_ && !f.sets()) return                                  // nobody knows the line yet: then the time decides (follow)
  if (f.short(0, RUN, !on, rate_) > TOO && heavy(p, f)) { lighten(p).fetch(0).catch(() => {}); return }
  const ms = f.short(0, RUN, !on, rate_); choice = { f, on }; if (ms > TOO) missed.add(f)
  if (import.meta.env.VITE_DAY) (window.__cuts ??= []).push({ at: Math.round(performance.now()), way: k, on, late: Math.round(ms), line: Math.round(rate_), by: missed.has(f) ? 'edge' : 'flight', stands: stands(parts[on ? k : k - 1]) })
}
/** Before that, while the camera is still on its way to the hour: will the next film be too late? Then the photographs on both sides of the edge are asked for now. */
const foretells = () => {
  if (!CUTS || env.reduced) return
  const now = performance.now(), y = take.y ?? 0; went.push([now, y]); while (went.length > 2 && now - went[0][0] > 200) went.shift()
  rate_ = lineOf() || rate_; const v = (y - went[0][1]) / Math.max(16, now - went[0][0]); if (Math.abs(v) < 0.2 || !rate_) return
  const on = v > 0, flying = take.g % 1 ? Math.ceil(take.g) : 0, k = flying ? flying + (on ? 1 : -1) : Math.round(take.g) + (on ? 1 : 0), p = parts[k]; if (!p?.i || p.def.by === 'light' || (k === 1 && on)) return
  const f = filmOf(p); if (!f || f.ready || (flying && filmOf(parts[flying])?.sets() === false)) return
  const a = parts[on ? k - 1 : k], b = parts[on ? k : k - 1], from = Math.max(0, on ? a.from + a.dwell - y : y - a.from) / Math.abs(v)
  if (from < 1500 && (missed.has(f) || f.short(from, RUN, !on, rate_) > TOO)) { if (!stands(a)) { urge(a); if (!yearFirst()) take.ask(b) } else if (!stands(b)) urge(b) }
}
/**
 * s389. The edge into All round saves the film, but The Year behind it draws nothing before its June is there, 500 KB, and that shared the line with the menu, Inside and the ring: at 1 MB/s the page stood for 1.4 s and more under the hand (turn 321, 26 December). So once the photograph
 * behind the edge is there, the files of The Year come next and alone. Files only: nothing is laid out or drawn for it. At most 3 s, and not for somebody who has gone elsewhere. ?try=lateyear: as it was.
 */
const LATEYEAR = tried('lateyear'); let soonYear = null
const juneFirst = () => !!soonYear && !soonYear.done && performance.now() - soonYear.at < 3000 && take.goal > 0.5 && (CHAIN ? take.g : take.goal) < soonYear.i + 0.5
/**
 * s395. The same for the hours behind The Year, by where the hand is and not the camera: where a film was given up, Inside's pictures come right after June and then the photograph of Rain, each alone on the line; films, the menu and the ring after that. Asked for only when the camera
 * set off, they came 0.7 to 0.9 s after the hand (turn 331, 26 December). At most 3 s each, and only on the way down. ?try=yearonly: as it was
 */
const CHAIN = CUTS && !tried('yearonly'), linked = new Set(); let link = null
const linkFirst = () => !!link && !link.done && performance.now() - link.at < 3000 && take.g < link.i + 0.5      // take.g: the camera may still need it when the hand is past it
export const yearFirst = () => juneFirst() || linkFirst()
const onwards = () => {
  if (!CHAIN || env.reduced || !missed.size || choice?.on === false || take.goal < take.g - 1e-6 || yearFirst() || (!soonYear && take.goal < 3.5 && !stands(parts.find((q) => q.id === 'year')))) return      // first the photograph of All round and June (asksNext)
  const from = Math.min(take.g, take.goal), n = parts.find((q) => (q.id === 'inside' || q.id === 'rain') && q.i > from + 0.01 && q.i <= take.goal + 2.3 && !linked.has(q) && !stands(q)); if (!n) return
  linked.add(n); const mine = link = { i: n.i, at: performance.now(), done: false }, end = () => { if (mine.done) return; mine.done = true; if (import.meta.env.VITE_DAY) performance.mark(`open ${n.id} here`); onwards() }
  if (import.meta.env.VITE_DAY) performance.mark(`open ${n.id} asked`)
  if (n.id === 'inside') { take.ask(n); const look = () => { const l = [...n.view.querySelectorAll('picture img')]; if (l.every((e) => e.complete && e.naturalWidth) || performance.now() - mine.at > 3000) end(); else setTimeout(look, 30) }; setTimeout(look, 30) }
  else { let l = []; try { const d = n.def.pictures; l = typeof d === 'function' ? d() : d.map((x) => pick(x)) } catch (e) { console.error('[onwards]', e) } Promise.allSettled(l.map((u) => file(u, { now: true }))).then(end) }
  yields(() => !yearFirst())
}
const asksNext = () => {
  onwards()
  if (!CUTS || LATEYEAR || soonYear || env.reduced || !missed.size || choice?.on === false) return
  const p = parts.find((q) => q.i && take.goal > q.i - 1 && take.goal < q.i + 1 && missed.has(filmOf(q)) && parts[q.i + 1]?.id === 'year'), n = p && parts[p.i + 1]; if (!n || !stands(p) || stands(n)) return
  const mine = soonYear = { i: n.i, at: performance.now(), done: false }; let list = []
  try { list = n.def.pictures() } catch (e) { console.error('[year]', e) }      // fetching ahead may fail, the page may not
  if (import.meta.env.VITE_DAY) performance.mark('open year asked')
  Promise.allSettled(list.map((u) => file(u, { now: true }))).then(() => { mine.done = true; if (import.meta.env.VITE_DAY) performance.mark('open year here'); onwards() })
  yields(() => !yearFirst())
}
const after = (f) => f.name === FIRST && !f.alone && f.sets() && lane(true)
/** For the held opening: the move into hour p, or null. */
export const filmInto = (p) => filmOf(p)
export const moves = (p) => !!filmOf(p)

/* ---------- which files, in which order: what lies nearest to the scroll, first in the direction in which somebody goes */
let line = 0, held = []
/** s367. The film goes back as soon as the camera stands at the hour and another move is next, but its end frame may still be seen over the photograph for a while: it fades by the scroll or by the clock. Without its picture the canvas kept
 *  its last drawing, and that no longer grew with the photograph under it (1 % apart in Rain and Volume from below, 26 December). last: what the canvas shows now. left: the one picture that stays of a film given back, until it is not seen any more. ?try=froze: as it was, for comparing. */
let last = null, left = null
const FROZE = tried('froze'), endOf = (q) => (q < 1e-6 ? 0 : q > 1 - 1e-6 ? 1 : -1), leaves = () => { if (!left) return; if (left.note) left.note.to = performance.now(); drop(left.pic); if (last?.pic === left.pic) last = null; left = null }
const giveBack = (x) => {
  if (FROZE || last?.f !== x || last.end < 0 || take.film !== x || !canvas?.hasAttribute('data-live')) return x.close()
  if (left?.pic !== last.pic) { leaves(); left = last; if (import.meta.env.VITE_DAY) (window.__kept ??= []).push(left.note = { way: left.way, from: performance.now(), to: null }) }            // for the check: how long it stays
  x.close(left.pic)
}
/** On a computer two moves lie on the card: the next one whole, the other one with every second frame if both are too large together (300 MB). On a phone one: the old one is given back before the
 *  next is loaded, because an iPhone closes a page that takes too much. */
const room = () => (env.phone || (globalThis.navigator?.deviceMemory ?? 8) <= 2 ? 1 : 2), ROOM = (FLY === 'old' ? 300 : 320) * 2 ** 20
/** Does the card hold only one move at a time? */
export const single = () => room() < 2
/** list: [film, the end from which it is entered], the next one first. What goes is given back before anything new comes. */
const hold = (list) => {
  list = list.slice(0, room())
  while (list.length > 1 && list[0][0].whole + list[1][0].least > ROOM) list.pop()
  for (const x of held) if (!list.some(([f]) => f === x)) giveBack(x)
  held = list.map(([f]) => f)
  if (list[1]) list[1][0].thin(list[0][0].whole + list[1][0].whole > ROOM)
  list[0]?.[0].thin(false)
  for (const [f, end] of list) f.open(end)
}
/** s400, only with ?try=givesback. The edge stands on the way of a film that was given up: it leaves the card, or it would go on filling it, and the next one in the direction of the hand begins. */
const GIVEN = CUTS && tried('givesback')
const givesBack = () => {
  const f = filmOf(parts[pin]); if (!f || !missed.has(f) || !held.includes(f)) return
  const on = Math.abs(take.goal - take.g) > 1e-6 ? take.goal > take.g : going >= 0, p = parts[on ? pin + 1 : pin - 1], n = p?.i ? filmOf(p) : null, end = on ? 0 : 1
  hold([...(n && !missed.has(n) ? [[n, end]] : []), ...held.filter((x) => x !== f && x !== n).map((x) => [x, end])])
  if (import.meta.env.VITE_DAY) (window.__given ??= []).push({ at: Math.round(performance.now()), way: pin, on, next: n?.name ?? null })
}
const openOnly = (p, end) => { const f = filmOf(p); if (f) hold([[f, end], ...held.filter((x) => x !== f).map((x) => [x, end])]) }
/**
 * i: the hour at which somebody stands. way: 1 down, -1 up. far: more than half of the hour is behind them. most: 0 the coarse frames of the first move, 1 all of it, 2 also the next one (somebody has
 * used the page). The second move on the card is the one behind, so that turning round costs nothing; in the second half of an hour it is the one after the next, because some hours are short.
 */
export const teach = () => { const e = parts.map((p) => p.def.film).filter((n) => n && has(n, env.o)).map((n) => entry(n)).find((x) => x.way); if (e && canvas && !broken()) learn(e) }
// leapt: somebody has jumped to this hour and has not gone on yet, so nobody knows in which direction it goes on
export async function fetchFilms(i, way, most, far = false, leapt = false) {
  const my = ++line, [next, behind, then] = way > 0 ? [i + 1, i, i + 2] : [i, i + 1, i - 1]
  const near = (!leapt && (far || (FLY === 'all' && !calm.yes())) ? [next, then, behind] : [next, behind, then]).filter((k, j, l) => l.indexOf(k) === j).map((k) => parts[k]).filter((p) => p?.i && filmOf(p))
  if (!near.length) return
  const [first, ...rest] = near, f = filmOf(first), end = (p) => (p.i > i ? 0 : 1), rests = () => !late && take.goal % 1 === 0
  if (rests()) openOnly(first, end(first))
  wants = most > 1 && way > 0 && i < 2 && !leapt
  const steps = !OLDLINE && wants && !i && rest.length ? [[first, 0], [first, 1], [rest[0], 0], [rest[0], 1, true], [first, 1], ...rest.slice(1).map((p) => [p, 0]), ...rest.map((p) => [p, 1])] : leapt && most > 1 && rest.length ? [[first, 0], [rest[0], 0], [first, 1, true], [rest[0], 1, true], [first, 1], [rest[0], 1], ...rest.slice(1).flatMap((p) => [[p, 0], [p, 1]])] : tried('order') && most > 1 && rest.length ? [[first, 0], [rest[0], 0], [first, 1], ...rest.slice(1).map((p) => [p, 0]), ...rest.map((p) => [p, 1])] : [[first, 0], ...(most > 0 ? [[first, 1]] : []), ...(most > 1 ? [...rest.map((p) => [p, 0]), ...rest.map((p) => [p, 1])] : [])]
  ;(async () => {
    // when the next one is complete, the other one
    const q = rest[0]
    if (!q || most < 2 || room() < 2) return
    for (let n = 0; n < (FLY === 'old' ? 60 : 200) && my === line && !(FLY === 'old' ? f.full : fits(f)); n++) await new Promise((r) => setTimeout(r, 100))
    if (my === line && (FLY === 'old' ? f.full : fits(f)) && serving?.x !== f && (rests() || (FLY === 'all' && take.film === f))) hold([[f, end(first)], [filmOf(q), end(q)]])
  })()
  // the pictures between two frames: what they need is loaded before the frames of the first move that uses them, and the card is tried once, early, while the page rests (reel.js, middle)
  const e = most > 0 ? parts.map((p) => p.def.film).filter((n) => n && has(n, env.o)).map((n) => entry(n)).find((x) => x.way) : null; let taught = !e
  for (const x of films.values()) if (x) x.alone = false
  const left = [...steps]
  for (let k = 0; left.length; k++) {
    if (my !== line) return
    const free = left.findIndex(([p]) => !filmOf(p)?.passed()), [[p, part, half_]] = left.splice(STUCK ? 0 : Math.max(0, free), 1)
    if (!taught && (k > 1 || filmOf(p)?.way)) { taught = true; learn(e); await mesh().catch(() => {}); if (my !== line) return }
    if (lightens(p, filmOf(p)) && !filmOf(p).come() && slowNow()) lighten(p)
    const x = filmOf(p), job = x?.fetch(part, half_).catch(() => {}); if (!job) continue
    if (STUCK) { await job; continue }
    if (free < 0) x.alone = true                  // only stopped ones are left: this one may go
    let over = false; job.then(() => { over = true })
    while (!over && my === line) {
      if (heavy(p, x)) { lighten(p); left.unshift([p, 0], [p, 1]); break }
      if (!x.alone && x.passed()) { if (!OLDLINE && left.length) x.halt(); if (left.length) { left.push([p, part, half_]); break } x.alone = true }       // stopped on the way: the others first
      await Promise.race([job, new Promise((r) => setTimeout(r, 60))])
    }
  }
  if (!taught && my === line) learn(e)
  if (LIGHT !== 'slow' || env.saveData || my !== line) return
  // a slow line: the light frames of all moves that are still ahead come next, before any finer one. Also while somebody only looks at the opening: the time that takes is what the camera needs later
  if (most < 2) { if (!slowNow()) return; await new Promise((r) => setTimeout(r, 1200)); if (my !== line) return }
  const ahead = parts.filter((p) => p.i && filmOf(p) && (way > 0 ? p.i > i : p.i <= i)).sort((a, b) => (a.i - b.i) * way)
  for (const p of ahead) for (const part of [0, 1]) {
    if (my !== line || !(near.some((q) => filmOf(q)?.light) || slowNow())) break
    if (lightens(p, filmOf(p)) && slowNow()) lighten(p)
    const x = filmOf(p); let over = false; const job = x.fetch(part).catch(() => {}).then(() => { over = true }); while (!over && my === line) await Promise.race([job, new Promise((r) => setTimeout(r, 100))])
  }
  for (const p of new Set([...near, ...ahead])) { if (my !== line) return; await betters(p, my) }
}

/* ---------- where the take stands */
/**
 * i: the hour whose way is being scrolled, or the hour at rest. s: screens of scroll into the way, or -1 at rest. exact: a jump, nothing is caught up. Gives how everything stands now:
 * low: the hour behind the canvas, or the only one. up, light: a second hour that comes in over it, and how far. alpha: how much of the canvas is seen. film, q: the move and its place.
 */
export function stand(i, s, exact) {
  const c = cut(); if (c) { take.goal = goalOf(i, s); return { low: c.to.i, up: -1, light: 1, alpha: 0, q: 1, way: 0, late: true, say: 0, cut: c } }
  const p = parts[i], W = wayOf(p.def), run = runOf(p.def), f = s >= 0 ? flies(p) : null
  // def.beyond: on low windows the camera goes on behind the last frame, on the photograph, in the same movement. u: 1 at the last frame
  const e = f && !env.reduced ? p.def.beyond?.(size.w, size.h) ?? 0 : 0, long = (W - lead(p) - LAND) * (1 + e)
  // f.even: the scroll is spread by what the eye sees, so the camera needs less of a run-up (RAMP: 0.16 and 0.4 instead of 0.24 and 0.22)
  const den = e ? Math.min(long, W - lead(p) - SAY[0]) : long, t = clamp(0, 1, (s - lead(p)) / den), u = s < 0 ? 1 : f?.even ? f.even(run ? (1 + (e ? e / (f.even(2) - 1) + 1e-9 : 0)) * runs(t, run[0] / den, run[1] / den) : (1 + e) * glide(t, 0.16, 0.4)) : f ? (1 + e) * glide(t) : soft((s - OUT) / (W - OUT - SAY[0])), q = Math.min(1, u)
  const goal = i ? i - 1 + q : 0
  take.goal = goal
  if (exact || env.reduced) { late = null; stop(); take.g = goal }
  if (PAUSE) turns(goal)
  if (exact) serving = null; else serves()
  if (EARLYBACKS && !exact && take.g > 1.5) backdrops()      // also while the camera is behind the scroll: that is when it counts
  foresees()
  if (!exact) { asksNext(); foretells(); if (goal === take.g) choice = null; else if (take.g % 1 === 0) chooses(goal > take.g ? take.g + 1 : take.g, goal > take.g) }
  if (!late) {
    let there = true
    if (take.g >= 1) begun = true
    if (missed.size && s < 0 && goal === take.g) returns()
    if ((LED || missed.size) && !exact && goal !== take.g) {
      const now = performance.now(), most = (PASS * clamp(8, 34, now - gAt)) / 1000, on = goal - take.g; gAt = now
      for (let k = Math.floor(Math.min(take.g, goal)) + 1; k <= Math.ceil(Math.max(take.g, goal)); k++) if (splits(parts[k]) && (Math.abs(clamp(0, 1, goal - (k - 1)) - clamp(0, 1, take.g - (k - 1))) > most || !paired(parts[k], on))) there = false
    }
    for (let k = Math.floor(Math.min(take.g, goal)) + 1; k <= Math.ceil(Math.max(take.g, goal)); k++) { const x = flies(parts[k]); if (x && !x.ready) there = false; else if (x && half(x) && hasty() && goal !== take.g) { const on = goal > take.g, to = x.run(clamp(0, 1, take.g - (k - 1)), on ? 1 : -1), at = clamp(0, 1, goal - (k - 1)); if (on ? to < at : to > at) there = false } }
    if (import.meta.env.VITE_DAY && there && !exact && goal % 1 && take.g % 1 === 0) { const k = Math.ceil(goal), f = filmOf(parts[k]); if (f && !f.ready) (window.__off ??= []).push([+goal.toFixed(5), take.g, k, missed.has(f), pin, !!canvas]) }
    if (there || exact) take.g = goal
    else { const now = performance.now(); late = { since: now, came0: now, fade: 0, say: parts[Math.round(take.g)]?.said ?? 0 }; trail = []; lag = 0; if (half(filmOf(parts[Math.ceil(take.g)])) && Math.abs(take.g - Math.round(take.g)) > 1e-6) late.off = now - 1000; leave ??= join(follow) }
  }
  const st = late ? behind() : Object.assign(place(i, s, q, f, exact || env.reduced), { more: e ? clamp(0, 1, (u - 1) / e) : 1, wide: e > 0 && u > 1 })
  if (st.split === undefined) pin = 0
  else if (GIVEN && pin) givesBack()
  return soften(even(st, exact || env.reduced), exact || env.reduced)
}
/**
 * A move and the still behind it are never exchanged at once. With the scroll the last frame clears over the last part of the way (sun, place) and the first one comes in over the first part (alpha). Where the scroll
 * does not lead, because the camera has caught up by itself, the still came late or somebody has scrolled over the end of the way in one go, the frame at that end clears by the clock, and the words come with the still.
 * def.clears: seconds. The still has another light than the last frame (Rain: 22.9 of 255 between them), so it comes by the clock alone, softly at both ends, from the moment the camera stands, and the words begin when half of
 * it is done, so that the eye does not get both at once. Only over the first 0.12 screens the scroll leads as well, so that on the way back the frame is whole again before the camera starts.
 * rest: the frame that is still seen, how much of it (v), and since when.
 */
const COMES = (import.meta.env.VITE_DAY && /[?&]come=(no|volume)/.exec(globalThis.location?.search ?? '')?.[1]) || 'all'
const CLEAR = 0.25, COME = 0.15       // COME: the first frame of a move comes in no faster than this, by the clock (dt, at most 34 ms at once), as long as the camera stands. A brisk hand is through the 0.05 screens in one picture (25 December: steps of 44 to 80 of 100 in the knurl)
let rest = null, clearing = null
// s406. The light in front of a move (def.dusk) has 0.35 screens of scroll. A hand that passes them in less than 0.17 s left the clock (COME) behind, and the rest of it, a third, came in one picture as the camera set off (Move 4, 26 December). What is missing is spread over the way that is left. x: the share of that way that is through. ?try=cutfade: as it was
const SPREADS = !env.phone && !tried('cutfade')
const soften = (st, exact) => {
  const now = performance.now(), was = rest, end = st.film ? (st.q > 1 - 1e-6 ? 1 : st.q < 1e-6 ? 0 : -1) : was?.way === st.low ? 1 : was?.way === st.low + 1 ? 0 : -2
  // at an end on which the camera goes on over the photograph (def.beyond) the frame is not the picture that lies there
  if (exact || st.up >= 0 || st.wide || end === -2 || (end === 1 && !st.film && parts[was.way].def.beyond?.(size.w, size.h) > 0)) { rest = null; return st }
  const to = end < 0 ? 1 : !st.film ? 0 : end ? 1 - (st.sun ?? 0) : st.alpha, way = st.film ? st.way : was.way, film = st.film ?? was.film
  const long = end === 1 && parts[way].def.clears
  // the hand is already so far inside the hour that the frame would not cover the window at the photograph's place. Also when the camera came late by itself (main, 26 December, 03:45): no two framings, then rather no frame
  if (!OLD2 && !st.film && was && film?.geo) { const p = parts[end ? way : way - 1]; if (rimmed(p, end ? film.geo.end : film.geo.start, end === 1, (take.y ?? 0) - p.from)) { rest = null; return st } }
  // since the last picture; after a rest one picture. slow: on the way back the camera leaves the end so slowly (under half a pixel to q 0.99) that it hides nothing: there the film goes on coming in, at its own place
  const gone = was ? now - was.at : 99, dt = gone > 60 ? 0.016 : Math.min(0.034, gone / 1000), v0 = was?.way === way ? was.v : 0, comes = COMES === 'all' || (COMES === 'volume' && (parts[way].id === 'volume' || (parts[way - 1]?.id === 'volume' && (end === 0 || st.q < 0.5)))), slow = comes && end < 0 && st.film && st.q > 0.985 && !parts[way].def.beyond
  const x0 = was?.way === way ? was.x ?? 0 : 0, even_ = SPREADS && end === 0 && st.x > x0 && lead(parts[way]) > OUT ? v0 + (1 - v0) * Math.min(1, (st.x - x0) / Math.max(1e-6, 1 - x0)) : 0
  const v = v0 > to ? Math.max(to, v0 - dt / (long || CLEAR)) : !comes || (end < 0 && !slow) ? to : Math.min(to, Math.max(v0 + dt / (end && !slow ? CLEAR : COME), even_))
  rest = v > 0 ? { way, film, v, x: st.x, at: now, more: v !== to } : null
  if (v !== to) clearing ??= join(() => { redraw(); if (rest?.more) return true; clearing?.(); clearing = null; return null })
  if (v === to && (!long || !v)) return st
  if (slow) return { ...st, sun: 1 - v, more: 1, clear: 1 - v }
  if (long) return { ...st, film, way, q: 1, alpha: 1, sun: soft(1 - v), more: 1, clear: clamp(0, 1, (env.phone && parts[way].def.says ? 1.6 : 1) - 2 * v) }
  return { ...st, film, way, q: end, alpha: end ? 1 : v, sun: end ? 1 - v : 0, more: 1, clear: 1 - v }
}
/** While the next photograph is on the line the last hour stays with its words, and those that were on their way out come back: a picture without them would have a header that nobody can read. */
let linger = null, lingering = null
const says = (i) => {
  const now = performance.now()
  if (linger?.i !== i || now - linger.at > 400) linger = { i, v: parts[i].said ?? 0, at: now }
  linger.v = Math.min(1, linger.v + Math.min(0.05, (now - linger.at) / 1000) / 0.3); linger.at = now
  if (linger.v < 1) lingering ??= join(() => { redraw(); if (linger?.v < 1 && performance.now() - linger.at < 100) return true; lingering?.(); lingering = null; return null })
  return soft(linger.v)
}
/**
 * No hour is shown before its photograph is there, whatever way the scroll took: until then the last one stays, with its words. Between two hours of one camera the new light then comes up by the clock, with its words.
 * base: the hour that stood last, with nothing over it.
 */
let base = null, rises = null
const even = (st, exact) => {
  const from = base, i = st.low
  if (exact || st.film || st.up >= 0) { base = exact && !st.film && st.up < 0 ? i : null; rises = null; return st }
  if (from !== null && from !== i) {
    if (holds(i)) return { low: from, up: -1, light: 0, alpha: 0, q: 1, way: 0, late: true, say: says(from) }
    const hi = Math.max(from, i)
    rises = Math.abs(from - i) === 1 && parts[hi].def.by === 'light' ? { i, from, hi } : null
    if (rises) swap = { i: hi, to: +(i !== hi), k: +(i !== hi) }
  }
  base = i
  if (!rises) return st
  const k = change(rises.hi, +(i === rises.hi))
  if (k === +(i === rises.hi)) { rises = null; return st }
  return { ...st, low: Math.min(rises.from, i), up: rises.hi, light: k, gone: rises.from, going: i === rises.hi ? k : 1 - k }
}
/** Two photographs are exchanged where no camera can lead: half way, in 0.4 s. By the clock and not by the scroll, so that nobody can stop between them. */
let swap = { i: -1, to: 0, k: 0 }, swapping = null
const change = (i, to) => {
  if (swap.i !== i) swap = { i, to, k: to }
  else if (swap.to !== to) {
    swap.to = to
    swapping ??= join((_, dt) => { const d = swap.to - swap.k; swap.k = Math.abs(d) <= dt / 0.4 ? swap.to : swap.k + (Math.sign(d) * dt) / 0.4; redraw(); if (swap.k !== swap.to) return true; swapping?.(); swapping = null; return null })
  }
  return soft(swap.k)
}
/** Is the photograph of this hour there? On a slow line the camera may arrive before it; then the last frame of the move stays, which shows the same. */
export const stands = (p) => {
  if (p.live?.there) return p.live.there()              // an hour that draws its own picture says itself when it can
  if (p.there) return true
  const im = p.view.querySelector('.still img,.plate img'), quick = im?.sizes === '100px'      // quick: only the smallest size, it stands in for something finer
  if (quick || !im) return im ? !!p.live : (p.there = true)
  // loaded is not enough: until it is unpacked the browser paints the blurred preview below it
  if (im.complete && !p.unpacks) p.unpacks = im.decode().catch(() => {}).then(() => { p.unpacks = null; p.there = true; redraw() })
  return false
}
/** Where no frames lead to the hour, the last sharp picture stays until the next one is there, at most as long as anybody has patience; never a blurred one in between. */
let bare = null, held0 = -1
const holds = (i) => {
  if (stands(parts[i])) return false
  urge(parts[i])
  if (bare?.i !== i) { bare = { i, since: performance.now() }; const look = () => { if (bare?.i !== i) return; if (stands(parts[i]) || performance.now() - bare.since > PATIENCE) { redraw(); bare = { ...bare, done: true } } else setTimeout(look, 100) }; setTimeout(look, 100) }
  return performance.now() - bare.since < PATIENCE
}
/** A light that had to wait for its picture comes up in a third of a second and then follows the scroll again. */
const lit = (i, q) => {
  if (holds(i)) { held0 = i; swap = { i, to: 0, k: 0 }; return 0 }
  if (held0 !== i) return q
  change(i, q); if (swap.k === q) held0 = -1
  return swap.k
}
/** The photograph of this hour is not there yet: the end of a move that shows the same. It stands for it, and the photograph is fetched before anything else. */
const edge = (i) => { const e = stands(parts[i]) ? null : [[i, 1], [i + 1, 0]].map(([k, q]) => ({ k, q, x: filmOf(parts[k]) })).find(({ x }) => x?.ready); if (e) urge(parts[i]); return e }
let urged = -1
const urge = (p) => {
  if (stands(p)) { if (urged === p.i) urged = -1; return }
  take.ask(p); if (urged === p.i) return
  const i = urged = p.i; yields(() => urged !== i || stands(p))
}
const place = (i, s, q, f, exact) => {
  if (s < 0) {
    const was = take.st?.low
    if (!exact && was !== undefined && was !== i && !filmOf(parts[i])?.ready && !filmOf(parts[i + 1])?.ready && holds(i)) return { low: was, up: -1, light: 0, alpha: 0, q: 1, way: 0, late: true, say: says(was) }
    const e = edge(i)
    return e ? { low: i, up: -1, light: 0, alpha: 1, sun: 0, q: e.q, film: e.x, way: e.k } : { low: i, up: -1, light: 0, alpha: 0, q: 1, way: 0 }
  }
  const W = wayOf(parts[i].def)
  if (!f && splits(parts[i])) return q > 0 && q < 1 ? split(i, q) : { low: q < 1 ? i - 1 : i, up: -1, light: 0, alpha: 0, q, way: i }
  if (!f) {
    // the light changes. In the calm page, or where no frames may be fetched: a short fade, by the clock. In the calm page also between two hours of one camera, because the still of Details stands nearer. A move that is not rendered yet is a hard change, so that it cannot be overlooked (scripts/build.mjs names it)
    const over = +(s / W >= 0.5), k = env.reduced ? change(i, over) : exact ? (parts[i].def.by === 'light' ? q : over) : parts[i].def.by === 'light' ? lit(i, q) : env.saveData || !canvas || broken() ? change(i, +(over && !holds(i))) : +(over && !holds(i))
    return { low: k >= 1 ? i : i - 1, up: k > 0 && k < 1 ? i : -1, light: k, alpha: 0, q: k, way: i }
  }
  const bare = q >= 0.5 && !stands(parts[i]), alpha = s >= W - SAY[0] && !bare ? 0 : soft((s - SEEM) / (lead(parts[i]) - SEEM)), sun = bare ? 0 : clamp(0, 1, (s - (W - LAND)) / (parts[i].def.clears ? 0.12 : LAND - SAY[0]))
  return { low: q < 0.5 ? i - 1 : i, up: -1, light: 0, alpha, x: clamp(0, 1, (s - SEEM) / (lead(parts[i]) - SEEM)), sun, q, film: f, way: i }
}

/** The same, while the picture is behind the scroll. */
const behind = () => {
  if (late.fade) return { low: late.from, up: late.to, light: soft(late.fade), alpha: 0, q: 1, way: 0, late: true }
  const i = Math.ceil(take.g - 1e-6), q = take.g - (i - 1), f = i > 0 && q < 1 - 1e-6 ? flies(parts[i]) : null
  if (f) return { low: q < 0.5 ? i - 1 : i, up: -1, light: 0, alpha: 1, q, film: f, way: i, late: true }
  if (q > 1e-6 && q < 1 - 1e-6 && splits(parts[i])) return { ...split(i, q), late: true }
  const e = edge(Math.round(take.g))
  return e ? { low: Math.round(take.g), up: -1, light: 0, alpha: 1, sun: 0, q: e.q, film: e.x, way: e.k, late: true } : { low: Math.round(take.g), up: -1, light: 0, alpha: 0, q: 1, way: 0, late: true, say: soft(late.say) }
}
const stop = () => { leave?.(); leave = null }
const done = () => { take.g = take.goal; late = null; if (KEEPS) for (const f of held) f.keen = false }
/** Where the scroll stands, without moving the camera. */
const goalOf = (i, s) => { const p = parts[i]; if (!i) return 0; if (s < 0) return i; const W = wayOf(p.def), t = clamp(0, 1, (s - lead(p)) / (W - lead(p) - LAND)); return i - 1 + (filmOf(p) ? glide(t) : t) }
/** The new hour comes in behind the straight edge. Answers false where that is not wanted: then as before. done: after it, with the camera at the hour that is seen now. */
export const parting = (from, to, done = () => {}, mute = false) => {
  if (!(EDGE || LED) || env.reduced || !from || from === to) return false
  const live = canvas?.hasAttribute('data-live')
  divide(from, to, { gives: GIVES, stage: live ? take.el : from.view, done: (at) => {
    const now = performance.now()
    take.g = at.i; if (Math.abs(take.goal - at.i) > 0.002) { late = { since: now, came0: now, fade: 0, say: 0 }; trail = []; lag = 0; leave ??= join(follow) } else { late = null; stop() }
    done(at)
  } })
  late = null; stop(); if (!mute) redraw(); return true
}
/** Where no frames lead: the two photographs cross once, as after a link, and not before the second one is there. */
const cross = (from, to, now) => { if (!stands(parts[to]) && now - (late.asked ??= now) < 3 * PATIENCE) take.ask(parts[to]); else if (parting(parts[from], parts[to], (at) => take.parted(at))) return; else Object.assign(late, { from, to, fade: 0.001, asked: null }) }
const HURRY = FLY === 'all' && !(import.meta.env.VITE_DAY && /[?&]patient=yes/.test(globalThis.location?.search ?? ''))
/** 1, or less when the frames ahead are still going to the card: the camera then comes up to the last one softly instead of over a gap. If nothing has come for 0.3 s it goes on all the same. */
const KEEPS = tried('keeps')
const clear = (f, k, d, dt, now) => {
  // the hand has waited long for this film, so it set off with the first frames on the card. Faster than the others get there it would only leave a frame standing and leap at the end (Moves 4 and 5 upwards, 26 December: 450 ms). If none has come for 0.3 s it goes on
  if (KEEPS && half(f)) {
    f.keen = true
    const way = d > 0 ? 1 : -1, q = take.g - (k - 1), to = f.run(q, way), most = Math.max(0.5, (late.v ?? 0) * 1.45, Math.abs(d) * 1.5) * dt
    if (to === (way > 0 ? 1 : 0)) { late.hurry = null; return 1 }
    if (late.to_ !== to) { late.to_ = to; late.toAt = now }
    return now - late.toAt > 300 ? 1 : Math.min(1, (Math.abs(to - q) * (1 - Math.exp(-dt / 0.08))) / most)
  }
  if (late.hurry !== f && !(half(f) && hasty())) return 1
  const way = d > 0 ? 1 : -1, q = take.g - (k - 1), to = f.run(q, way), most = Math.max(FAST, Math.abs(d) * 1.5) * dt
  if (to === (way > 0 ? 1 : 0)) { late.hurry = null; return 1 }
  if (late.to_ !== to) { late.to_ = to; late.toAt = now }
  if (half(f) && hasty()) return lag > (f.sparse ? 600 : wild() ? 480 : LAG) ? 1 : Math.min(1, (Math.abs(to - q) * (1 - Math.exp(-dt / 0.08))) / most)
  return now - late.toAt > 300 || (cap(f) && lag > LAG) ? 1 : Math.min(1, (Math.abs(to - q) * (1 - Math.exp(-dt / 0.08))) / most)
}
/** lag: how long ago, in ms, the scroll asked for the place where the camera is now. After LAG nobody waits any longer, however many small stops there were. Gives how fast the hand goes, moves a second. */
const CAP = HURRY && !(import.meta.env.VITE_DAY && /[?&]wait=long/.test(globalThis.location?.search ?? '')), LAG = 150, HALF = CAP && !(import.meta.env.VITE_DAY && /[?&]need=all/.test(globalThis.location?.search ?? ''))
/** Both leave Move 1 as it was (film.js, FIRST). */
const cap = (f) => CAP && f?.name !== FIRST, half = (f) => HALF && f?.name !== FIRST
let trail = [], lag = 0
const trails = (now, d) => {
  trail.push([now, take.goal]); let j = trail.length - 1; while (j > 0 && (d > 0 ? trail[j][1] > take.g : trail[j][1] < take.g)) j--
  if (j > 0) trail = trail.slice(j)
  lag = now - trail[0][0]; let k = trail.length - 1; while (k > 0 && now - trail[k][0] < 100) k--
  return Math.abs(take.goal - trail[k][1]) / Math.max(0.05, (now - trail[k][0]) / 1000)
}
/** s411. The camera waits before the first frame with a backdrop until the card can draw it, .3 s at most: better a short stop than a row of whole frames. Twice in vain: nobody waits any more. g: where it would go now. */
const BACKWAIT = !env.phone && tried('backwait'); let vain = 0
const within = (f, k, d, now, g) => {
  if (!BACKWAIT || vain > 1 || late.backed) return g
  const way = d > 0 ? 1 : -1, to = k - 1 + f.bare(take.g - (k - 1), way), over = (g - to) * way > 0, ends = (say) => { late.backed = true; if (import.meta.env.VITE_DAY) performance.mark(`camera waited ${Math.round(now - late.backAt)}${say}`) }
  if (!over) { if (late.backAt) ends(''); return g }
  backdrops(); late.backAt ??= now
  if (now - late.backAt > 300) { vain++; ends(' in vain'); return g }
  late.off = now; return way > 0 ? Math.max(take.g, to) : Math.min(take.g, to)
}
const follow = (_, dt) => {
  if (!late) { stop(); return null }
  // s385: the first px of the scroll into Move 2 had already taken the camera out of the hour, so it stood there without its words (turn 316)
  if ((LED || CUTS || (!OLDHOLD && Math.ceil(take.g) === 2)) && take.g % 1 && Math.abs(take.g - Math.round(take.g)) < 0.01 && !pin && flies(parts[Math.ceil(take.g)])?.ready === false) take.g = Math.round(take.g)
  const now = performance.now(), d = take.goal - take.g
  if (CAP) late.v = Math.max(trails(now, d), (late.v ?? 0) * Math.exp(-dt / 0.6))
  if (late.fade) {
    late.fade = Math.min(1, late.fade + dt / 0.32)
    if (late.fade === 1) { take.g = late.to; late = { since: now, came0: now, fade: 0, say: 0 } }
  } else if (Math.abs(d) < 0.002 && !late.hurry) done()
  else {
    const rest = Math.abs(take.g - Math.round(take.g)) < 1e-6, here = Math.round(take.g), k = rest ? here + (d > 0 ? 1 : 0) : Math.ceil(take.g), next = flies(parts[k]), waited = now - late.since > PATIENCE, led = !next && splits(parts[k])
    if (led && !(rest && Math.abs(d) > 2.6) && paired(parts[k], d)) {
      if (rest && late.say > 0) late.say = Math.max(0, late.say - dt / 0.16)
      else {
        // after a wait it sets off softly, as a hand would, and comes softly to where the scroll stands; under a hand that is only too fast it stays as close as it may
        late.goes = Math.min(PASS * 0.6, (late.goes ?? 0) + 14 * dt); const most = late.waits ? Math.max(0.3 * dt, Math.min(late.goes * dt, Math.abs(d) * (1 - Math.exp(-dt / 0.07)))) : PASS * dt, g = take.g + clamp(-most, most, d)
        take.g = d > 0 ? Math.min(k, g) : Math.max(k - 1, g); late.hurry = null; late.since = late.came0 = now; if (Math.abs(take.goal - take.g) < 1e-9) done()
      }
    } else if (!next && rest && !led) { const to = d > 0 ? k : k - 1; if (Math.abs(d) < 1 && Math.abs(take.goal - to) > 0.5) done(); else cross(here, to, now) }
    else if (Math.abs(d) > 2.6 && rest) cross(here, Math.round(take.goal), now)        // a leap over several hours (End, the scroll bar): not through everything that was passed
    else if (next?.ready && rest && late.say > 0) late.say = Math.max(0, late.say - dt / 0.16)      // the words go first, then the camera
    else if (next?.ready && rest && d < 0 && parts[k].live?.away?.()) { /* the photograph goes back to the last frame first (Colours, def.beyond) */ }
    else if (next?.ready) {
      const off = FLY === 'old' ? 1 : soft(clamp(0.08, 1, (now - (late.off ??= now)) / (late.ramp ??= cap(next) && lag > 100 ? 150 : 300))), most = (late.calm ? Math.max(0.5, late.v * 1.5, late.hand ?? 0) : Math.max(cap(next) ? Math.max(0.5, late.v * 1.45) : FAST, Math.abs(d) * 1.5)) * dt * off * clear(next, k, d, dt, now), g = take.g + clamp(-most, most, d * (1 - Math.exp(-dt / TAU)) * off)      // the further behind, the faster: nobody waits for the camera
      take.g = within(next, k, d, now, d > 0 ? Math.min(k, g) : Math.max(k - 1, g)); late.since = late.came0 = now
    } else {
      late.off = late.ramp = undefined; late.waits = true
      // the camera stands before a move of which nothing has come yet, and the line is slow: the light frames
      if (next && rest && lightens(parts[k], next) && ((!next.come() && slowNow()) || heavy(parts[k], next))) { lighten(parts[k]); redraw(); return true }
      if (LED && next && rest && now - late.came0 + (here || begun ? 0 : window.opening?.heldFor ?? 0) > WAIT) missed.add(next)
      if (CUTS && next && rest) { chooses(k, d > 0); if (now - late.came0 > TOO && !next.ready && parts[k].def.by !== 'light' && !(k === 1 && d > 0) && !missed.has(next)) { missed.add(next); if (import.meta.env.VITE_DAY) (window.__cuts ??= []).push({ at: Math.round(now), way: k, on: d > 0, by: 'edge, after waiting' }) } }
      // a stop is a stop at an hour, with its words, and not a picture that hangs. A wait too short to read them does not bring them back; when most of the frames are still on the line it will not be short
      if (rest) late.say = now - late.came0 > (next && next.part() < 0.6 ? 60 : 280) ? Math.min(1, late.say + dt / 0.3) : Math.max(0, late.say - dt / 0.16)
      if (!OLDHOLD && next && k === 2 && d > 0 && rest) { late.hand = Math.max(late.hand ?? 0, late.v ?? 0); next.eta = 1000 / Math.max(0.5, (late.v ?? 0) * 1.5, late.hand); late.calm = true }
      if (next) { openOnly(parts[k], d > 0 ? 0 : 1); if (HURRY && (hasty() || (cap(next) && lag > 60))) { next.hurry(); late.hurry = next } if (cap(next) && lag > LAG) next.force(); next.fetch(1).catch(() => {}); if (late.came !== next.came()) { late.came = next.came(); late.since = now } }
      if (waited && Math.round(take.goal) !== here) cross(here, Math.round(take.goal), now)     // it does not come
    }
  }
  redraw()
  if (!late) { stop(); return null }
  return true
}

/* ---------- the drift: a resting picture comes a little nearer, towards the place to which the next move goes */
/** How much larger the picture of hour p stands after y px of its rest, also in the first px of the way after it. It gathers speed, so the camera seems to have started already. def.drift: [from which share of the rest, how much] */
export const drift = (p, y) => { if (p.def.grows) return env.reduced ? 1 : openLaw({ W: size.w, H: size.s, cut: 1, way: p.dwell, lead: lead(parts[p.i + 1]) * size.s }).grow(y); const [from, much] = p.def.drift ?? [0, 0]; return env.reduced ? 1 : 1 + much * clamp(0, 1, (y - from * p.dwell) / (p.dwell * (1 - from) + lead(parts[p.i + 1]) * size.s)) ** 1.7 }
/** The point of the window that stands still while the picture grows. */
export const fixed = (p, at = 0) => { const b = p.live?.box?.(at) ?? [0, 0, size.w, size.h], [x, y] = p.def.towards?.[env.o] ?? [0.5, 0.5]; return [b[0] + x * b[2], b[1] + y * b[3]] }
const boxOf = (p, at, z = 1) => { const b = p.live?.box?.(at) ?? [0, 0, size.w, size.h], [x, y] = fixed(p, at); return [x + (b[0] - x) * z, y + (b[1] - y) * z, b[2] * z, b[3] * z] }

/* ---------- drawing */
const part = (b, [x, y, w, h]) => [b[0] + x * b[2], b[1] + y * b[3], w * b[2], h * b[3]]
/**
 * Pictures between two frames are for movement only. When the scroll stops inside a move the camera goes on to the nearest real frame, at most half a step in 0.3 s, and stands there; when the scroll goes on, that
 * little bit is given back on the way. Where that frame is farther than NEAR px of the window away (the fast middle of Move 4, where only every second frame exists), the camera stays where the hand stopped: a picture
 * that goes on by 180 px afterwards feels like a slip, and the calculated one is good enough to stand (main, 24 December). way, q: where the scroll wants the camera. d: how far from there it stands, on its way from `from` to `to` (t: 0 to 1).
 */
const STOPS = 90, GLIDE = 0.3, NEAR = 40
let poise = null, gliding = null, timing = false, broad = 0             // broad: how wide the frame lies in the window
/** A move with every second frame on a card that cannot draw between them: while it runs faster than 120 frames of the film in a second (two for each picture of a screen of 60), the two neighbours lie softly over each other, as a camera would blur it. Slower, and at rest, whole frames. */
let run = { way: -1, q: 0, at: 0, yes: false }
const fast = (f, way, q) => {
  if (!f.sparse) return false
  const now = performance.now(), d = Math.abs(q - run.q), near = run.way === way && now - run.at < 60
  if (near && (d < 1e-9 || now - run.at < 4)) return run.yes
  run = { way, q, at: now, yes: near && (d * (f.n - 1) * 1000) / (now - run.at) > 120 }
  if (run.yes) requestAnimationFrame(() => setTimeout(redraw, 70))          // whoever stops there sees a whole frame
  return run.yes
}
/** s386. Which place of the film the scroll has at y, on the way of hour p. The course is that of stand(), word for word. */
const reach = (p, y) => {
  if (y <= p.at) return 0; if (y >= p.from) return 1
  const s = (y - p.at) / size.s, W = wayOf(p.def), run = runOf(p.def), f = flies(p)
  const e = f && !env.reduced ? p.def.beyond?.(size.w, size.h) ?? 0 : 0, long = (W - lead(p) - LAND) * (1 + e)
  // f.even: the scroll is spread by what the eye sees, so the camera needs less of a run-up (RAMP: 0.16 and 0.4 instead of 0.24 and 0.22)
  const den = e ? Math.min(long, W - lead(p) - SAY[0]) : long, t = clamp(0, 1, (s - lead(p)) / den), u = s < 0 ? 1 : f?.even ? f.even(run ? (1 + (e ? e / (f.even(2) - 1) + 1e-9 : 0)) * runs(t, run[0] / den, run[1] / den) : (1 + e) * glide(t, 0.16, 0.4)) : f ? (1 + e) * glide(t) : soft((s - OUT) / (W - OUT - SAY[0]))
  return clamp(0, 1, u)
}
/** The page will end between two frames that lie far apart: the last stretch leads to the nearer one instead. Never more than MEET faster or slower than the hand; when the hand goes on it is given back in the same way. Answers whether it leads p.d in this picture. */
const ANYREST = !tried('meets'), MEET = 0.45, FAR = 64
const meets = (f, way, q, p, dq) => {
  const y = ANYREST || late ? null : take.ends?.() ?? null; let want = 0, left = 0
  if (y !== null) { const z = reach(parts[way], y); if (z > 0 && z < 1) { const to = f.pos[f.at(z)] - z; if (Math.abs(z - q) < 2.4 * Math.abs(to) && f.apart(z, z + to) * broad > NEAR) { want = to; left = Math.abs(z - q) } } }
  if (!want && !p.led) return false
  // there: evenly over what the hand still has to go, so that both end together. back: quick at first, then less and less
  const go = Math.abs(dq), off = want - p.d; if (want) p.gave = 0; else p.gave ||= Math.abs(p.d)
  const most = go * Math.min(MEET, want ? Math.abs(off) / Math.max(1e-9, left + go) : Math.abs(off) / (2 * p.gave || 1)); p.led = true; p.d += clamp(-most, most, off); p.from = p.d; p.to = 0; p.t = 1
  if (!want && Math.abs(p.d) < 2e-5) { p.d = 0; p.led = false; p.gave = 0 }
  return true
}
const poised = (f, way, q) => {
  const now = performance.now(), p = poise
  if (!p || p.way !== way || p.f !== f) { poise = { f, way, q, since: now, d: 0, from: 0, to: 0, t: 1 }; gliding ??= join(settle); return q }
  if (Math.abs(q - p.q) > 1e-9) {
    const ms = now - p.since, k = p.q - q
    if (p.s && Math.abs(k) < 0.01) { p.q = q; p.d += k; p.from += k; p.to += k }      // it brakes (s382), and the browser has only rounded the place where the scroll stands, or a finger's fling still gave a few px
    else { if (ms > 3 && ms < 100) { p.v ??= []; p.v.push([now, -k / ms]); if (p.v.length > 5) p.v.shift() } p.s = 0; const led = meets(f, way, q, p, -k); p.q = q; p.since = now; if (!led && p.to) { p.from = p.d; p.to = 0; p.t = 0 } }
  }
  gliding ??= join(settle)
  return clamp(0, 1, q + p.d)
}
const settle = (_, dt) => {
  const p = poise
  if (!p || take.film !== p.f) { poise = null; gliding?.(); gliding = null; return null }
  if (p.s) return true
  if (!p.to && p.t >= 1 && performance.now() - p.since > (take.stops ?? STOPS)) { const near = p.f.pos[p.f.at(p.q)], to = near - p.q; const far = p.f.apart(ANYREST ? p.q : p.q + p.d, near) * broad; if (Math.abs(to) < 1e-6 || far > (ANYREST ? NEAR : FAR)) { gliding?.(); gliding = null; return null } p.long = far > NEAR ? 0.4 : GLIDE; p.from = p.d; p.to = to; p.t = 0 }
  if (p.t < 1) { p.t = Math.min(1, p.t + dt / ((p.long ?? GLIDE) * (take.slower ?? 1))); p.d = mix(p.from, p.to, soft(p.t)); redraw(); return true }
  if (p.to) { gliding?.(); gliding = null; return null }
  return true
}
/** s382. The scroll has been stopped at once, by a press on Menu: the camera goes on to one of the next two real frames in its direction, from the pace it had, and slower with every picture. In pictures of its own, because the menu stops the
 *  loop of the page. Asked before the scroll is stopped, because the last little step to a whole pixel would look like a pace of nearly nothing (turn 307: the camera stood at once); what it answers sets off once the scroll stands.
 *  v: moves a ms, the middle one of the last pictures, s: how many seconds it takes. Where the page was slow anyway the usual settling does it. */
const HARDSTOP = !tried('softstop')
export const brake = () => {
  // v: the mean pace of the last 50 ms, the last two pictures at least. s384, ?try=hardstop: the camera stands at once
  const p = poise, now = performance.now(), l = HARDSTOP ? [] : p?.v?.filter((e, i, a) => now - e[0] < 50 || (i > a.length - 3 && now - e[0] < 90)) ?? [], v = l.length ? l.reduce((s, e) => s + e[1], 0) / l.length : 0, since = p?.v?.at(-1)?.[0] ?? now; if (p) p.v = []
  return () => {
  if (!v || late || poise !== p || take.film !== p.f) return
  const f = p.f, on = Math.sign(v), at = p.q + p.d; let n = f.at(at)
  if ((f.pos[n] - at) * on < 0.5 * Math.abs(f.pos[n] - (f.pos[n - on] ?? at))) n += on
  let z = f.pos[n], s = (2 * Math.abs(z - at)) / Math.abs(v) / 1000
  if (z === undefined || f.at(z) !== n || !(s >= 0.06 && s <= 0.13)) { s = 0.1; z = clamp(0, 1, at + v * 50) }      // half of the way it would have gone in 0.1 s: evenly slower
  p.from = p.d; p.to = z - p.q; p.t = 0; p.s = s; let last = since
  const go = (t) => {
    if (poise !== p || !p.s) return
    if (take.film !== f) { p.s = 0; return }
    p.t = Math.min(1, p.t + Math.min(34, Math.max(0, t - last)) / 1000 / p.s); last = t; p.d = mix(p.from, p.to, 1 - (1 - p.t) ** 2); if (p.t === 1) { p.s = 0; if (Math.abs(f.pos[f.at(z)] - z) > 1e-6) { p.from = p.d; p.to = 0; p.since = performance.now() } }      // between two frames: it settles as after every hand, once the page goes on
    redraw(); if (p.s) requestAnimationFrame(go)
  }
  requestAnimationFrame(go)
  }
}
/** The inks and the shade of this picture (head.js). q: the place that is really shown. Gives how much darker its very top is. */
let settled = 0
/**
 * Whoever stops inside a move can read the header after a moment: when the picture has stood for 0.3 s the shade goes to where every word reaches 4.5 (head.js, stand), in 0.4 s, and when the camera goes on it leaves in 0.25 s.
 * Gives how much is added to the shade of the curve, and how much of the one in the corner there is.
 */
const WAITS = 300; let still = { f: null, q: -1, since: 0, ink: null, timer: 0 }, veil = { from: [0, 0], to: [0, 0], t: 1, at: 0, ms: 1 }
const veiled = () => { const k = soft(veil.t); return veil.from.map((v, i) => v + (veil.to[i] - v) * k) }
const aim = (to, ms) => { if (to.every((v, i) => Math.abs(v - veil.to[i]) < 1e-3)) return; veil = { from: veiled(), to, t: 0, at: performance.now(), ms } }
const rested = (f, q, dark) => {
  const s = still, now = performance.now(), wait = take.rests ?? WAITS
  if (s.f !== f || Math.abs(q - s.q) > 1e-9) {
    clearTimeout(s.timer); still = { f, q, since: now, ink: null, timer: setTimeout(() => redraw(), wait + 20) }; take.shade = null
    if (s.f !== f) veil = { from: [0, 0], to: [0, 0], t: 1, at: now, ms: 1 }; else aim([0, 0], 250)
  } else if (!s.ink && now - s.since >= wait) {
    const r = legible(f.plan, f.num(q))
    // no shade is enough here: on to the nearest real frame where one is, as when the scroll stops between two (NEAR)
    if (r.weak && poise?.f === f && mixes() && !s.gone) {
      s.gone = true; const near = [...f.pos.keys()].filter((k) => f.apart(q, f.pos[k]) * broad <= NEAR && !legible(f.plan, k).weak).sort((a, b) => Math.abs(f.pos[a] - q) - Math.abs(f.pos[b] - q))[0]
      if (near !== undefined) { poise.from = poise.d; poise.to = f.pos[near] - poise.q; poise.t = 0; gliding ??= join(settle) }
    }
    s.ink = r.ink; aim([r.shade - dark, r.nook], 400); take.shade = r
  }
  if (veil.t < 1) { veil.t = Math.min(1, veil.t + (now - veil.at) / veil.ms); veil.at = now; if (!booked || MANY) { booked = true; requestAnimationFrame(() => { booked = false; redraw() }) } }
  return veiled()
}
let corner = 0
const header = (f, i, q) => {
  corner = 0; if (!f.top) return 0
  const a = parts[i - 1], b = parts[i]; chart(f, i)
  // with its words an hour has its own ink again, and nothing of this is left when its photograph takes over
  const [ink, dark, back, dip] = read(f.plan, f.num(q)), off = q > 1 - 1e-6 ? 1 - b.said : 1
  // somebody has just turned round at a change of ink: as soon as the picture stands for a moment, the letters take the ink that is right there
  clearTimeout(settled); if (back) settled = setTimeout((p) => { letGo(p); redraw() }, 130, f.plan)
  if ((q > 1 - 1e-6 && b.said >= 0.35) || (q < 1e-6 && a.said >= 0.35)) return dark * off
  const [more, nook] = head.on ? rested(f, q, dark) : [0, 0]; corner = nook * off
  take.head = still.ink ? { ink: still.ink, dip: [false, false, false] } : { ink, dip }
  return clamp(0, 1, dark + more) * off
}
/** The plan of the header for the way to hour i in this window, made once. It takes some ms, so it is made while the page rests (charted), and in a move only when somebody was faster. */
const chart = (f, i) => {
  const a = parts[i - 1], b = parts[i]
  const inkOf = (p) => String(p.ink ?? p.def.bare ?? (Array.isArray(p.def.ink) ? p.def.ink[+env.phone] : p.def.ink)).split(' ')[0], { w, h } = size, key = [w, h, inkOf(a), inkOf(b), take.spots.n].join()
  if (f.plan?.key !== key) { const box = frameBox(i, f, false), [mark, buy, menu] = take.spots(); f.plan = Object.assign(plan(f.top, f.n, (i) => { const j = i / f.rows, k = Math.floor(j); return box(j > k ? (f.pos[k] + f.pos[k + 1]) / 2 : f.pos[k]) }, () => [[mark], [buy, menu]], h, inkOf(a), inkOf(b), undefined, f.rows), { key, nook: b.def.nook }) }
}
export const charted = (i) => { const f = i > 0 && parts[i] && filmOf(parts[i]); if (f?.top && canvas) chart(f, i) }
/**
 * Where the first (into: false) or the last frame of a move lies: on the photograph of its hour. now: where that photograph is in this picture. While the scroll is in the way that is the edge of the hour, as ever; but a brisk hand is
 * already inside the hour while the frame still clears, and there the hour goes nearer or draws back by itself. At its old place the frame was a second speaker of another size over the first one (main, 26 December, Inside).
 * Where the photograph has drawn back so far that the frame would show its rim, the old place counts; a hand that was so fast sees no frame at all (soften). ?two=old: as it was, for comparing.
 */
const OLD2 = !!import.meta.env.VITE_DAY && /[?&]two=old/.test(globalThis.location?.search ?? '')
const lies = (p, geo, into, y) => part(boxOf(p, clamp(0, p.dwell, y), drift(p, into ? Math.max(0, y) : y)), geo ?? [0, 0, 1, 1])
const rim = (at) => Math.max(at[0], at[1], size.w - at[0] - at[2], size.h - at[1] - at[3])
const inside = (p, into, y) => (into ? y > 0 : y < p.dwell)
const rimmed = (p, geo, into, y) => inside(p, into, y) && rim(lies(p, geo, into, y)) > Math.max(0.5, rim(lies(p, geo, into, into ? 0 : p.dwell))) + 1
const joint = (p, geo, into, now) => {
  const y = (take.y ?? 0) - p.from
  if (now && !OLD2 && inside(p, into, y) && !rimmed(p, geo, into, y)) return lies(p, geo, into, y)
  return part(into ? boxOf(p, 0) : boxOf(p, p.dwell, drift(p, p.far)), geo ?? [0, 0, 1, 1])
}
/** Where the frame at place q of the way to hour i lies in the window. now: for this picture, not for the plan of the header. wide: the picture around it is larger than the frame, so its edges may be seen. */
const frameBox = (i, f, wide, now = false) => {
  const { w, h } = size, a = parts[i - 1], b = parts[i], z_ = (at) => (wide ? 1 : Math.max(1, w / at[2], h / at[3])), A = joint(a, f.geo.start, false, now), B = joint(b, f.geo.end, true, now)
  return (q) => {
    let at = A.map((v, j) => mix(v, B[j], q))
    const z = z_(at)                                     // a frame that would not reach the edges of the window comes that much closer; beyond the move the photograph lies round it
    if (z > 1) at = [at[0] - (at[2] * (z - 1)) / 2, at[1] - (at[3] * (z - 1)) / 2, at[2] * z, at[3] * z]
    if (!wide) { at[0] = clamp(w - at[2], 0, at[0]); at[1] = clamp(h - at[3], 0, at[1]) }
    return at
  }
}
/** s402. A whole frame that stands alone lay where the camera was by then: in a move whose picture gets narrower in the window the speaker shrank between two leaps, backwards for the eye (369, 366, 356, 354 px in Move 4, 26 December). At its own place it stands still. ?try=creeps: as it was */
const OWN = !env.phone && !tried('creeps')
/** s408. On a slow line the photograph of All round is asked for together with that of Volume, once: Move 2 will not come in time, and the edge needs both. ?try=ringlate: as it was */
const WITH = CUTS && !env.phone && !tried('ringlate'); let withs = false
const second = () => {
  const two = filmOf(parts[2]), a = parts[1], b = parts[2]; if (!two || two.ready || stands(b)) { withs = true; return }
  rate_ = lineOf() || rate_; const now = performance.now(), y = take.y ?? 0, v = went.length ? (y - went[0][1]) / Math.max(16, now - went[0][0]) : 0; if (!rate_ || v < 0.2) return      // nobody knows the line or the hand yet: asked again in the next picture
  withs = true; const ms = two.short(Math.max(0, a.from + a.dwell - y) / v, RUN, false, rate_); if (ms <= 500) return
  take.ask(b); if (import.meta.env.VITE_DAY) performance.mark(`All round asked with Volume ${Math.round(ms)}`)
}
export function draw(st) {
  if (st.cut) return                             // what stands stays as it is until the edge has passed
  take.head = null
  if (!canvas || broken()) { take.film = null; return }
  const ran = take.film; take.film = st.film ?? null
  if (left && (left.f !== st.film || !st.alpha || left.end !== endOf(st.q))) leaves()
  if (ran && !st.film) for (const f of held) f.more()
  if (!st.film || !st.alpha) { if (canvas.hasAttribute('data-live')) { canvas.removeAttribute('data-live'); drawn = '' } return }
  const f = st.film, q = mixes() && f.cam ? poised(f, st.way, st.q) : st.q, i = f.at(q); f.aim(i)
  if (FLY === 'all' && st.q !== ranQ) for (const x of held) x.more()
  if (f.ready) urge(parts[st.late && take.goal < take.g || st.q < 0.1 ? st.way - 1 : st.way])         // the still at the end of this way
  if (WITH && !withs && st.way === 1 && st.q >= 0.1 && f.ready && !env.reduced && !(st.late && take.goal < take.g)) second()
  if (st.q !== ranQ) { ranQ = st.q; ranAt = performance.now(); if (!f.full || f.lacks()) { clearTimeout(again); again = setTimeout(() => f.more(), 280) } }
  // def.carry: over the first frames the still that stood there goes with the camera, less and less. It has twice their points, and without it one sees the picture get softer as the camera starts
  const way = parts[st.way].def, carried = way.carry && f.dusk && f.cam && mixes() ? 1 - Math.min(1, q / way.carry[0]) ** 1.25 : 0
  const dusk = st.alpha < 1 && way.dusk && f.dusk, two = !dusk && mixes() && f.cam ? f.pair(q, carried > 0, broad, cap(f) && (!!late || hasty())) : null, over = !dusk && !two && fast(f, st.way, q) ? f.pair(q) : null, m = f.best(), stays = !dusk && !two && left && m !== i ? left.pic : null, n = dusk ? 'dusk' : stays ? 'left' : m, pic = dusk || stays || f.shot(n), { w, h } = size
  const seen = [performance.now(), i, n, st.way, st.q, two ? q : f.pos[n] ?? -1, 0, st.alpha]; window.__film?.push(seen)           // only a check asks for this (steps.mjs): where the picture should stand, and where it stands
  const alpha = st.alpha.toFixed(3); if (canvas.style.opacity !== alpha) canvas.style.opacity = alpha
  if (!pic) return
  if (left && !stays) leaves()
  if (!stays) { const end = endOf(st.q), still = !!dusk || carried > 0.999 || (!end && !!way.dusk && !!f.dusk); last = { f, way: st.way, pic: still ? f.dusk : pic, end, still } }        // still: the picture with the light of the hour itself, which fades here anyway
  const b = parts[st.way], box = frameBox(st.way, f, st.wide, true)
  let at = box(OWN && !two && !over && !dusk && !stays && n >= 0 ? f.pos[n] : q); const lid = header(f, st.way, two ? q : f.pos[n] ?? q)
  seen[6] = broad = at[2]
  const sun = st.sun ?? 0, id = [f.name, two || over ? q.toFixed(7) : n, ...at.map((v) => v.toFixed(2)), w, h, sun.toFixed(3), lid.toFixed(3), corner.toFixed(3), carried.toFixed(3)].join()
  if (id !== drawn) {
    shade(lid, corner)
    const s = env.phone ? Math.min(3, devicePixelRatio) : dots(w, h)
    sharpen(dusk || (stays && left.still) ? [0.5, 0] : reading((at[2] * s) / f.w, q), carried ? { id: `${f.name}0`, shot: f.dusk, cam: f.cam(0), much: carried } : null)
    // sun: the big picture has the light of a little later, so the frame clears softly from the side of the sun
    const how = (k) => [at, w, h, Math.round(w * s * k), Math.round(h * s * k), sun, b.def.sun ?? [1, 0], st.wide ? 0.1 * Math.min(1, st.more * 3) : 0]
    const mixed = two && blend(two.a, two.b, f.cam(q), two.f, [f.w, f.h], f.grow, ...how(mixes()))
    if (OWN && two && !mixed && m >= 0) at = box(f.pos[m])
    if (mixed || (over ? show(over.a.shot, ...how(MOVING), over.b.shot, over.f) : show(pic, ...how(MOVING)))) drawn = id
    if (mixed && !timing) { timing = true; const t = performance.now(); requestAnimationFrame((n) => { timing = false; pace(n - t) }) }      // did the next picture come in time?
  }
  if (drawn === id && !canvas.hasAttribute('data-live')) canvas.setAttribute('data-live', '')      // never without its picture
}

/** The words of hour p: 1 readable, 0 gone. s: screens into the way to p (or -1), o: screens into the way after it (or -1). */
export const words = (p, st, s, o) => {
  if (!env.reduced) return moving(p, st, s, o)
  // no camera has to be waited for: the words stay as long as their picture does. When it changes half way, the old words go in the first half of that change and the new ones come in the second
  const share = (q, y) => (swap.i === q.i ? swap.k : +(y / wayOf(q.def) >= 0.5))
  if (s >= 0 && p.i) return soft(2 * share(p, s) - 1)
  return o >= 0 ? soft(1 - 2 * share(parts[p.i + 1], o)) : 1
}
const early = (p) => (env.phone && p.def.says) || SAY
const moving = (p, st, s, o) => (st.late ? (st.say ?? 0) : st.gone === p.i ? (linger?.i === p.i ? linger.v : 0) * Math.max(0, 1 - 3 * (st.going ?? 1)) : Math.min(st.clear ?? 1, s < 0 || !p.i ? 1 : soft((s - (wayOf(p.def) - early(p)[0])) / (early(p)[0] - early(p)[1])), o < 0 ? 1 : soft(1 - o / (OUT * 0.85))))
/** How far the sea may move: it comes to rest before a move, because the frames carry a sea that stands still, and wakes after it. */
export const tide = (p, y) => {
  const next = parts[p.i + 1], h = size.s
  return Math.min(p.i && moves(p) ? soft(y / (0.35 * h)) : 1, next && moves(next) ? soft((p.dwell - y) / (0.4 * h)) : 1)
}
