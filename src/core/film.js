// A rendered move of the camera, frame by frame with the scroll. The files stay compressed until the move is one of the two nearest (open). Then all its frames go to the graphics card while the
// picture rests (reel.js): first every eighth (every: every fourth of a move that was rendered with every second step), so that nothing is ever further off than four, then every fourth, every second and the rest, so that at every moment they lie evenly. While the camera
// moves nothing is sent: it takes the frames it has, at least every fourth.
import { clamp, env, tried, wide } from './env.js'
import { whole } from './again.js'
import { bitmap, entry, has, pick } from './pictures.js'
import { apart, way } from './between.js'
import { dots } from './fine.js'
import { FLY, able, backdrops, calm, hasty, drop, keep, known, middle, mixes, splits, start } from './reel.js'
import world from '../world.json'

/** The rough shape of the world, for the pictures between two frames (between.js): points and corners in 16 bit, one file for all moves. */
let shape = null
export const mesh = () => shape ??= (async () => {
  if (!world.file) throw Error('no mesh yet')
  const all = await whole(`/pic/${world.file}`, { priority: 'low' }, (r) => new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer())
  const eye = way(new Float32Array(world.try)), q0 = world.try[0], q1 = world.try[11]
  return { spot: world.spot, cams: [eye(q0), eye(q1), eye((q0 + q1) / 2)], parts: world.parts, points: new Uint16Array(all, 0, world.points * 4), corners: new Uint16Array(all, world.points * 8) }
})().catch((x) => { shape = null; throw x })
/** Gives frames back a few in each picture: 128 at once, under a hand, is a task of its own. */
const away = async (l) => { for (let i = 0; i < l.length; i += 6) { for (const t of l.slice(i, i + 6)) drop(t); await new Promise((r) => setTimeout(r, 12)) } }
const MOST = (env.phone ? 110 : 250) * 2 ** 20       // bytes on the card for one move; a longer one leaves frames out, evenly

/** s381. When the last frames went to the card, and how large they were. */
const went = [], flow = []
/** Bytes a millisecond that the films have got from the line in the last second, 0: not known. Measured up to now, so a line that has stopped gets slower and slower. */
export const lineOf = () => { const now = performance.now(), l = flow.filter((e) => now - e[0] < 1000); return l.length < 4 || now - l[0][0] < 150 ? 0 : l.slice(1).reduce((s, e) => s + e[1], 0) / (now - l[0][0]) }
/** The same, but counted only from the first to the last piece of one answer: a pause between two films does not make the line look slow. */
let seen = null
export const lineSeen = () => (seen && performance.now() - seen[0] < 6000 ? seen[1] : 0)
/** Before any film has come: what the files of the page itself got, counted over the time in which at least one of them arrived. 0: not known, also when everything lay in the cache. */
export const lineAtStart = () => {
  let sum = 0, time = 0, end = 0
  for (const e of performance.getEntriesByType('resource').filter((e) => e.transferSize > 2000 && e.responseEnd > e.responseStart).sort((a, b) => a.responseStart - b.responseStart)) { sum += e.transferSize; time += Math.max(0, e.responseEnd - Math.max(end, e.responseStart)); end = Math.max(end, e.responseEnd) }
  return sum > 150000 && time > 20 ? sum / time : 0
}
/** ms that one more frame of w by h will take, from at least four that have just gone one after the other; 0: not known. */
export const paceOf = ({ w, h }) => { let i = went.length - 1, px = 0; if (i < 4 || performance.now() - went[i][0] > 3000) return 0; const end = i; while (i > 0 && end - i < 10 && went[i][0] - went[i - 1][0] < 250) px += went[i--][1]; return end - i < 4 ? 0 : ((went[end][0] - went[i][0]) / px) * w * h }
/** The card learns to draw between two frames, once for all moves and long before the first one that has cameras (fetchFilms in take.js asks when Dawn is at rest). The mesh is on the line only until it is there. */
export const learn = (e) => { const w = wide(), h = innerHeight; return middle({ w: e.w, h: e.h }, mesh, [w, h, env.phone ? Math.min(3, devicePixelRatio) : dots(w, h)]) }

/** The still at the end of a move comes before any frame that is not needed yet: on a slow line both would share it, and the camera would arrive before the photograph. done(): it is there. At most four seconds. */
const running = new Set(); let gate = null
export const yields = (done) => {
  const from = performance.now(), mine = gate = new Promise((ok) => { const look = () => { if (done() || performance.now() - from > 4000) { if (gate === mine) gate = null; ok() } else setTimeout(look, 60) }; setTimeout(look, 60) })
  for (const c of running) { c.gone = true; c.abort() }
}

const HALF = FLY === 'all' && !(import.meta.env.VITE_DAY && /[?&](need=all|wait=long)/.test(globalThis.location?.search ?? ''))
const START = +((import.meta.env.VITE_DAY && /[?&]start=(\d+)/.exec(globalThis.location?.search ?? '')?.[1]) || (tried('all6') ? 6 : 0))
const SIX = tried('six')
/** The move that somebody sees in the first second: it loads and follows as before, every frame in its old order (25 December: with half of them first, 4 to 26 of 100 pictures lay between frames). */
export const FIRST = 'rise'

/** The place of the move after a share t of its scroll, out of 65 places (scripts/pictures/even.mjs): a cubic that never turns back, so the pace has no kink. slope: how fast it goes at its end. */
const along = (l) => {
  const n = l.length - 1, D = l.slice(1).map((v, i) => v - l[i]), m = l.map((_, i) => (i === 0 ? D[0] : i === n ? D[n - 1] : D[i - 1] * D[i] > 0 ? (2 * D[i - 1] * D[i]) / (D[i - 1] + D[i]) : 0))
  const at = (t) => { if (t > 1) return 1 + (t - 1) * D[n - 1] * n; const x = Math.max(0, t) * n, i = Math.min(n - 1, Math.floor(x)), f = x - i, g = 1 - f; return l[i] * (1 + 2 * f) * g * g + m[i] * f * g * g + l[i + 1] * f * f * (3 - 2 * f) - m[i + 1] * f * f * g }
  return at
}

/** dusk: name of a picture with the camera of the first frame, whose light it already has; it stands before the camera starts, or goes with it over the first frames (def.dusk, def.carry). waits(f): another move is running, so this one is quiet.
 *  light: the small frames, for a slow line (take.js, lighten). The camera, its way and its pace are the same, only the files are a quarter as large. A move of every eighth frame has every second one of them. */
export function film(name, dusk, changed, waits = () => false, light = false) {
  const large = entry(name), e = light ? { ...large, back: undefined, ...large.light } : large, n = e.n, blobs = Array(n), shots = new Map(), busy = new Set()
  // back: the sea and the rock without the speaker, and its mask, of the frames in which the outline is out of focus (between.js, SPLIT)
  // e.room: how far these backdrops reach past the frame, left, top, right, below, in shares of the frame
  const room = e.room ?? [0, 0, 0, 0], behind = e.back ?? [], spare = e.h > e.w && behind.length > 0, plain = spare && tried('noback'), owed = spare ? [] : behind, hind = new Map(), packs = Array(n), torn = new Set()
  const all = new Uint8Array([...e.at, ...behind].reduce((s, a) => s + a[2], 0)), jobs = [], base = Math.max(light && (e.every ?? 8) === 8 ? 2 : 1, Math.ceil((n * e.w * e.h * 1.5) / MOST)), bytes = (s) => (n / s) * e.w * e.h * 1.5 + (plain ? 0 : behind.length * (spare ? (e.w >> 1) * (1 + room[0] + room[2]) * (e.h >> 1) * (1 + room[1] + room[3]) : 960 * 560) * 4)
  const C = e.every ?? 8, rush = () => HALF && name !== FIRST && (hasty() || f.keen)      // keen: the camera is late and flies this move (take.js, clear, ?try=keeps)
  // spare: an upright film. Nothing waits for its backdrops: each lies in the file behind the frame it belongs to and goes to the card behind it, and as long as one is missing the picture between two frames is worked out without it, as before they existed. owed: those that something waits for. ?try=noback leaves them out
  let pair_ = -1, with_ = false                              // how the pair that is shown now is drawn: that stays so until the camera is past it, however much arrives meanwhile
  const thrown = new Set()                                  // frames that were on the card and were given back; only for f.why
  let dir = 1, entry_ = false, coarse = false, hurried = false, opened = 0, late = 0, step = base, want = 0, open = false, on = false, turn = 0, got = 0, k = 0, kb = 0, broke = -1e4, ended = false
  const f = { name, light, n, even: e.even ? along(e.even) : null, grow: e.grow ?? 0, rows: e.rows ?? 1, way: !!e.way, sparse: C < 8, pos: e.pos, w: e.w, h: e.h, geo: e.geo ?? {}, ready: false, half: false, full: false, dusk: null, bytes: all.length, card: bytes(base), whole: bytes(base), least: bytes(Math.max(2, base)) }
  /** passed: the camera is past this move and the next one still needs the line (take.js, gone). halt: what is on its way for it stops and goes on later where it was. */
  f.line = null; f.passed = () => false; f.halt = () => { if (f.line) { f.line.gone = true; f.line.abort() } }
  /** Another set of frames has taken its place: nothing more is fetched for this one. */
  f.end = () => { ended = true; f.halt() }
  /** How far the picture travels between two places of the way, in shares of the width of a frame. */
  f.apart = (p, q) => apart(f.cam(p), f.cam(q), e.w, e.h, world.spot)
  const stays = (i) => i % C === 0 || i === n - 1, wanted = (i) => stays(i) || i % step === 0, level = (i) => (stays(i) ? 3 : i % (C / 2) === 0 ? 2 : i % (C / 4) === 0 ? 1 : 0)
  /** Fetches the first file (every eighth frame) or the second (all others). Asked twice it answers with the same promise; after a broken line it begins again. */
  const EVERY2 = C === 8 ? 1 : 2, second = e.at.filter(([i]) => !stays(i) && level(i) >= EVERY2).at(-1)
  f.fetch = (part, most = false) => {
    if (part && most && second && !jobs[1]) return jobs.most ??= load(1, second[1] + second[2]).catch((x) => { jobs.most = undefined; broke = performance.now(); throw x })
    return jobs[part] ??= (async () => { if (part && jobs.most) await jobs.most.catch(() => {}); await load(part, 0); f.has = part + 1 })().catch((x) => { jobs[part] = undefined; broke = performance.now(); throw x })
  }
  // upto: the byte of the move at which this part ends, 0: at the end of its file
  const load = async (part, upto) => {
    if (!part && e.way && !f.cam) whole(`/pic/${e.way}`, { priority: 'high' }, (r) => r.arrayBuffer()).then((b) => { f.cam = way(new Float32Array(b)) }).catch(() => {})      // without it the page shows whole frames
    const again = 1500 - (performance.now() - broke); if (again > 0) await new Promise((r) => setTimeout(r, again))       // a broken line is asked again, but not sixty times a second
    if (!part && e.top && !f.top) whole(`/pic/${e.top}`, { priority: 'low' }, (r) => r.arrayBuffer()).then((b) => { f.top = new Uint8Array(b) }).catch(() => {})      // how bright the top of each frame is, for the header (head.js)
    if (part) await f.fetch(0)
    const from = part ? e.at.findLast(([i]) => stays(i)) : null, start = part ? from[1] + from[2] : 0
    got = Math.max(got, start); if (upto && got >= upto) return
    for (let whole = false, fails = 0; !whole;) {
      while (!ended && (gate || f.passed())) await (gate ?? new Promise((r) => setTimeout(r, 60)))
      if (ended) throw Error(`${name} is not needed any more`)
      const c = f.line = new AbortController(); running.add(c)
      try {
        // interrupted for a photograph (yields), it goes on where it was; a server that cannot do that sends all of it again
        const r = await fetch(`/pic/${e.files[part][1]}`, { priority: 'low', signal: c.signal, ...(fails ? { cache: 'no-store' } : {}), ...(got > start || upto ? { headers: { Range: `bytes=${got - start}-${upto ? upto - start - 1 : ''}` } } : {}) })
        if (r.status === 416) break                  // nothing is left of this file
        if (!r.ok) throw Error(`${r.status} ${name}`)
        let skip = r.status === 206 ? 0 : got - start
        let since = 0, sum = 0
        for (const body = r.body.getReader(); ;) {
          let { done, value } = await body.read()
          if (done) { whole = true; break }
          if (skip) { const s = Math.min(skip, value.length); skip -= s; value = value.subarray(s) }
          all.set(value, got); got += value.length; if (value.length) fails = 0; const t = performance.now(); if (since) { sum += value.length; if (t - since > 150) seen = [t, sum / (t - since)] } else since = t; flow.push([performance.now(), value.length]); if (flow.length > 600) flow.splice(0, 300)
          for (; k < e.at.length && e.at[k][1] + e.at[k][2] <= got; k++) { const [i, p, l] = e.at[k]; blobs[i] = new Blob([all.subarray(p, p + l)], { type: 'image/avif' }) }
          for (; kb < behind.length && behind[kb][1] + behind[kb][2] <= got; kb++) { const [i, p, l] = behind[kb]; packs[i] = new Blob([all.subarray(p, p + l)], { type: 'image/avif' }) }
          if (spare && part && k === e.at.length) f.has = 2          // every frame is here; the backdrops hold nobody up
          if (open) f.more()
        }
      } catch (x) {
        // broken, and not by us: it goes on where it was after a moment, past the cache. A free host refuses a request now and then
        if (!c.gone) { if (++fails > 6) throw x; await new Promise((r) => setTimeout(r, [250, 500, 1000, 2000, 3000, 4000][fails - 1])) }
      } finally { running.delete(c); if (f.line === c) f.line = null }
    }
  }
  const lights = async (mine) => {
    if (!dusk || !has(dusk, env.o)) return
    const b = await bitmap(pick(dusk)).catch(() => null), t = b && (await keep(b, () => mine === turn)); b?.close()
    if (mine !== turn) drop(t); else if (t) { f.dusk = t; changed(f) }
  }
  /** May the camera set off? The coarse frames, and (once it is known that the card can draw between frames) the first third of the way as well, at most so long after the move was opened. */
  const PATIENT = 300, AHEAD = Math.ceil(n / 3)
  // s376. Only while frames are still on the line: once all of them are here the camera follows as fast as they are unpacked, and somebody who turned round after a jump stood still for half a second more (turn 290, 26 December). ?try=six: as it was, for comparing
  // START: that many frames of the way, every second one, lie on the card. Not their backdrops: those come last in the file, and without them a whole frame is shown
  let begun = 0
  const begins = () => {
    if (!START || !f.sparse || (f.has > 1 && !SIX)) return true
    begun ||= performance.now(); if (performance.now() - begun > 1500) return true
    for (let j = 0, m = 0; j < n && m < START; j++) { const i = entry_ ? n - 1 - j : j; if (level(i) < 2 || !wanted(i)) continue; m++; if (!shots.has(i)) return false }
    return true
  }
  const ripe = () => {
    if (f.ready || !on) return
    if (hurried && mixes()) { if (!begins() || (f.eta && !f.sets() && f.short(0, f.eta) > 0)) return; const m = Math.min(3, n - 1); if (entry_ ? f.run(1, -1) <= e.pos[n - 1 - m] : f.run(0, 1) >= e.pos[m]) f.ready = true; return }
    coarse ||= !e.at.some(([j]) => level(j) > 1 && wanted(j) && !shots.has(j)); if (!coarse) return
    if (FLY !== 'old' && f.way && performance.now() - opened < PATIENT) {
      if (!known()) return
      if (able()) for (let k = 0; k <= AHEAD; k++) { const i = entry_ ? n - 1 - k : k; if (wanted(i) && level(i) && (!shots.has(i) || (!hind.has(i) && !torn.has(i) && owed.some(([x]) => x === i)))) return }
    }
    f.ready = true
  }
  const unpack = async (i, mine) => {
    const b = await createImageBitmap(blobs[i]).catch(() => null); let t = null
    // unpacked just as the camera started: it waits here until the camera stands again
    while (b && !t && mine === turn) { if (waits(f)) await new Promise((r) => setTimeout(r, 60)); else if (!(t = await keep(b, () => mine === turn && !waits(f))) && !waits(f)) break }
    b?.close()
    if (mine !== turn) return drop(t)
    busy.delete(i)
    if (t && !wanted(i)) drop(t)
    else if (t) {
      shots.set(i, t); went.push([performance.now(), e.w * e.h]); if (went.length > 40) went.splice(0, 20)
      ripe(); f.half ||= !e.at.some(([j]) => level(j) && wanted(j) && !shots.has(j)); f.full ||= !e.at.some(([j]) => wanted(j) && !shots.has(j)); changed(f)
    } else blobs[i] = undefined
    f.more()
  }
  const unpackBack = async (i, mine) => {
    const b = await createImageBitmap(packs[i]).catch(() => null); let t = null
    while (b && !t && mine === turn) { if (waits(f)) await new Promise((r) => setTimeout(r, 60)); else if (!(t = await keep(b, () => mine === turn && !waits(f), 'back')) && !waits(f)) break }
    b?.close(); if (mine !== turn) return drop(t)
    busy.delete(n + i); if (t) hind.set(i, t); else torn.add(i); ripe(); changed(f)
    f.more()
  }
  /** Backdrops that have arrived, or will, and are not on the card yet. Only for a card that draws between two frames. */
  f.enough = () => { if (!rush()) return f.half && (spare || !f.lacks()); for (let i = want; i >= 0 && i < n; i += dir) if (level(i) >= 2 && wanted(i) && (!shots.has(i) || (mixes() && !hind.has(i) && !torn.has(i) && owed.some(([k]) => k === i)))) return false; return true }
  /** s404. eased: from here onwards every second frame lies on the card. starved: something this move needs has come over the line and is not on the card yet. */
  f.eased = () => { if (!f.enough()) return false; for (let i = want; i >= 0 && i < n; i += dir) if (level(i) && wanted(i) && !shots.has(i)) return false; return true }
  f.starved = () => on && !f.enough() && (e.at.some(([i]) => level(i) >= 2 && wanted(i) && blobs[i] && !shots.has(i)) || (mixes() && owed.some(([i]) => level(i) >= 2 && wanted(i) && packs[i] && !hind.has(i) && !torn.has(i))))
  /** Up to which place of the way every second frame is on the card, and how many of these are still missing up to place q. */
  // line (s378): a frame counts as soon as it has come over the line, for a card that holds only one move at a time
  const here = (i, line) => shots.has(i) || (line && !!blobs[i])
  f.reach = (line) => { for (let i = 0; i < n; i++) if (level(i) && wanted(i) && !here(i, line)) return i ? e.pos[i - 1] : 0; return 1 }
  /** s381. How many bytes the line still has to bring until every frame that f.missing(q, true) counts is here. */
  f.due = (q) => { let end = 0; for (const [i, p, l] of e.at) if (e.pos[i] <= q && level(i) && wanted(i) && !here(i, true)) end = Math.max(end, p + l); return Math.max(0, end - got) }
  /** s383. The frames without which this move does not run: every second one. sets: are they all here from the line? short: how many ms later than the camera the last of them would come to the card, if it began the move in `from` ms and took `run` ms for it: under 0 it runs through. A third in reserve. */
  const bears = (i) => level(i) >= EVERY2 && wanted(i)
  f.sets = () => !e.at.some(([i]) => bears(i) && !blobs[i] && !shots.has(i))
  /** How many bytes the line still has to bring until then. */
  f.owes = () => { let end = 0; for (const [i, p, l] of e.at) if (bears(i) && !blobs[i] && !shots.has(i)) end = Math.max(end, p + l); return Math.max(0, end - got) }
  // s387. back: entered from its end. known: the pace of the line when it was seen last, for the moments in which no film arrives
  f.short = (from, run, back = false, known = 0) => {
    const rate = lineOf() || known, each = paceOf(e) || 12; let k = 0, most = -1e9
    for (const [i, p, l] of e.at) if (bears(i) && !shots.has(i)) { k++; const line = blobs[i] ? 0 : rate ? (p + l - got) / rate : Infinity; most = Math.max(most, (Math.max(line, k * each) + 120) * 1.33 - from - run * (back ? 1 - e.pos[i] : e.pos[i])) }
    return most
  }
  f.missing = (q, line) => { let s = 0; for (let i = 0; i < n && e.pos[i] <= q; i++) s += +(!!level(i) && wanted(i) && !here(i, line)); return s }
  f.lacks = () => (mixes() && !plain ? behind.filter(([i]) => !hind.has(i) && !torn.has(i)).length : 0)
  /** Goes on with what is missing. */
  f.more = () => {
    if (C < 8 && on && !coarse && f.has > 1 && f.way && mixes() && rush()) hurried = coarse = true
    ripe()
    while (on && (!f.full || f.lacks()) && busy.size < (calm.yes() ? 3 : hasty() ? 5 : 2) && !waits(f)) {
      let b = -1
      if (f.way && able() && coarse) {
        // the coarse frames are there: now those that the camera needs next, from where it stands onwards. Between two frames can only be drawn when they are neighbours or have one between them; a move with every second frame needs them all.
        // Frames, and backdrops with the frame they belong to, lie in one line: first what is ahead, then what is behind, and at last the frames in between
        const quick = rush(), far = (i) => { const d = (i - want) * dir; return quick ? (d >= -1 ? d + (level(i) < 2 ? 3 * n : 0) : 6 * n - d) : d >= -1 ? d : 2 * n - d }, free = (i) => !busy.has(i) && !shots.has(i) && blobs[i] && wanted(i)
        let best = 1e9, back = -1; b = -1
        for (let i = 0; i < n; i++) if (free(i)) { const v = far(i) + (level(i) ? 0 : 4 * n); if (v < best) { best = v; b = i } }
        if (mixes() && !plain) for (const [i] of behind) if (packs[i] && !hind.has(i) && !torn.has(i) && !busy.has(n + i)) { const v = far(i) + (level(i) ? 0 : 4 * n) + (spare ? (f.ready ? 0.5 : 20 * n) : 0); if (v <= best) { best = v; back = i } }
        if (back >= 0) { busy.add(n + back); unpackBack(back, turn); continue }
        if (b < 0) return
        busy.add(b); unpack(b, turn); continue
      }
      blobs.forEach((x, i) => { if (x && wanted(i) && !shots.has(i) && !busy.has(i) && (b < 0 || level(i) > level(b) || (level(i) === level(b) && Math.abs(i - want) < Math.abs(b - want)))) b = i })
      // the backdrops come after every second frame and before the rest
      if ((b < 0 || (!spare && !level(b))) && mixes() && !plain) {
        let j = -1; for (const [i] of behind) if (packs[i] && !hind.has(i) && !torn.has(i) && !busy.has(n + i) && (j < 0 || Math.abs(i - want) < Math.abs(j - want))) j = i
        if (j >= 0) { busy.add(n + j); unpackBack(j, turn); continue }
      }
      if (b < 0) return
      busy.add(b); unpack(b, turn)
    }
  }
  /** How far the way is clear from place t (d: 1 on, -1 back): up to which place every frame and backdrop that is here from the line is on the card, too. What the line still owes does not hold the camera. */
  f.run = (t, d) => {
    if (!mixes()) return d > 0 ? 1 : 0
    const due = (i) => (!shots.has(i) && blobs[i] && wanted(i)) || (!spare && splits() && packs[i] && !hind.has(i) && !torn.has(i)), q = f.num(t); let i = d > 0 ? Math.floor(q) : Math.ceil(q)
    if (rush()) {
      // the same reach as f.pair has then: from each frame that is here to the next one, at most so many further
      const most = C === 8 ? C : 2, ok = (k) => k >= 0 && k < n && !due(k); let b = 0; while (b < most && !ok(i - d * b)) b++
      if (b === most) return t
      for (i -= d * b; ;) { let k = 1; while (k <= most && !ok(i + d * k)) k++; if (k > most) break; i += d * k }
      return d > 0 ? Math.max(t, e.pos[i]) : Math.min(t, e.pos[i])
    }
    if (due(i)) return t
    for (let j = i + d; j >= 0 && j < n; j = i + d) { if (!due(j)) i = j; else if (C === 8 && j + d >= 0 && j + d < n && !due(j + d)) i = j + d; else break }
    return e.pos[i]
  }
  /** s411. How far the way goes from place t (d: 1 on, -1 back) before a frame with a backdrop comes that the card cannot draw yet; to its end when it can, or when it draws nothing between frames anyway. */
  f.bare = (t, d) => {
    if (spare || !owed.length || !mixes() || splits()) return d > 0 ? 1 : 0
    const has = new Set(owed.map(([i]) => i)), q = f.num(t); let i = d > 0 ? Math.floor(q) : Math.ceil(q); if (has.has(i)) return t
    while (i + d >= 0 && i + d < n && !has.has(i + d)) i += d
    return e.pos[i]
  }
  /** The camera is behind a fast hand and stands before this move: what it needs next comes first, and it sets off with that. */
  // not while the coarse frames are still on the line: the way would seem clear where nothing is
  f.hurry = () => { if (hurried || f.ready || !on || !f.has || !f.way || !mixes()) return; hurried = coarse = true; f.more(); if (f.ready) changed(f) }
  /** The hand has waited long enough: the camera sets off with what is on the card, if the frame at its beginning is. */
  f.force = () => { if (f.ready || !on || !f.has || !f.way || !mixes() || !shots.has(entry_ ? n - 1 : 0) || shots.size < 2 || !begins() || (f.eta && !f.sets() && f.short(0, f.eta) > 0)) return; coarse = f.ready = true; changed(f) }
  /** at: 0 or 1, the end from which the move will be entered. */
  f.open = (at = 0) => { if (open) return f.more(); open = true; begun = 0; if (owed.length) backdrops(); const mine = ++turn; want = at ? n - 1 : 0; dir = at ? -1 : 1; entry_ = !!at; opened = performance.now(); if (FLY !== 'old') late = setTimeout(() => { if (mine === turn && !f.ready) { ripe(); if (f.ready) changed(f) } }, PATIENT + 20); start().then((ok) => { if (ok && mine === turn) { on = true; lights(mine); f.more() } }) }
  // but: this one picture stays on the card, it is still seen (take.js, left)
  f.close = (but) => { f.keen = false; pair_ = -1; if (!open) return; clearTimeout(late); coarse = hurried = false; open = on = f.ready = f.half = f.full = false; turn++; busy.clear(); if (f.dusk !== but) drop(f.dusk); f.dusk = null; const old = [...shots.values(), ...hind.values()].filter((t) => t !== but); for (const i of shots.keys()) thrown.add(i); if (FLY === 'old') for (const t of old) drop(t); else away(old); shots.clear(); hind.clear() }
  /** Two whole moves may be too much for the card. The one that is not next then keeps every second frame, which is enough to run without steps, and gets the others back when it is next. */
  f.thin = (yes) => {
    const s = yes ? Math.max(2, base) : base
    if (s === step) return
    step = s; f.card = bytes(s)
    const old = []; for (const [i, t] of shots) if (!wanted(i)) { old.push(t); shots.delete(i); thrown.add(i) }
    if (env.phone || tried('oldserve')) for (const t of old) drop(t); else away(old)          // a few in each picture: this may now happen under the hand
    f.full = coarse && !e.at.some(([j]) => wanted(j) && !shots.has(j))
    f.more()
  }
  /** The frame that lies nearest to place t (0 to 1) of the move. The steps need not be even: each frame has a place of its own. */
  f.at = (t) => { let a = 0, z = n - 1; while (z - a > 1) { const m = (a + z) >> 1; e.pos[m] <= t ? (a = m) : (z = m) } return t - e.pos[a] < e.pos[z] - t ? a : z }
  /** Place t of the move in frames: 12.4 lies between the 12th and the 13th. */
  f.num = (t) => { let a = 0, z = n - 1; while (z - a > 1) { const m = (a + z) >> 1; e.pos[m] <= t ? (a = m) : (z = m) } return a + clamp(0, 1, (t - e.pos[a]) / (e.pos[z] - e.pos[a] || 1)) }
  /** The two frames on the card between which place t lies, and how far it is from the first to the second; null when they are more than two frames apart or t is a frame itself: then the whole frame is shown. */
  // also: on a frame itself, too, because something is laid over it (the still that goes with the camera)
  const REACH = FLY === 'old' ? 0 : import.meta.env.VITE_DAY ? +(/[?&]reach=(\d+)/.exec(globalThis.location?.search ?? '')?.[1] ?? 0) : 0
  // free: under a fast hand, or while the camera is behind, frames further apart are better than a picture that stands and leaps. In a move with every second frame only one further: beyond that, pieces of the speaker stand in the sky
  f.pair = (t, also = false, broad = 0, free = false) => {
    if ((t <= 0 && !also) || t >= 1) return null
    let a = 0, z = n - 1; while (z - a > 1) { const m = (a + z) >> 1; e.pos[m] <= t ? (a = m) : (z = m) }
    if (!also && (t - e.pos[a] < 1e-6 || e.pos[z] - t < 1e-6)) return null
    const wide = (REACH || free) && broad && C === 8 && f.cam
    if (wide) { while (a > 0 && !shots.has(a) && z - a < C) a--; while (z < n - 1 && !shots.has(z) && z - a < C) z++ } else { if (!shots.has(a)) a--; if (!shots.has(z)) z++ }
    // a move with every second frame is already as far apart as this drawing can go: one further, while frames are still coming, and pieces of the speaker stand in the sky (Move 5, 24 December). Then a whole frame is shown
    // the same as long as a backdrop is still on its way: never with half of what the drawing needs
    const due = (i) => !hind.has(i) && !torn.has(i) && owed.some(([k]) => k === i)
    if ((z - a > (C < 8 ? (free ? 2 : 1) : 2) && !(wide && z - a <= C && shots.has(a) && shots.has(z) && (free || f.apart(e.pos[a], e.pos[z]) * broad <= REACH))) || due(a) || due(z) || !shots.has(a) || !shots.has(z) || (!spare && !splits() && (hind.has(a) || hind.has(z)))) return null
    if (spare && pair_ !== a * n + z) { pair_ = a * n + z; with_ = splits() && hind.has(a) && hind.has(z) }
    const one = (i) => ({ id: `${name}${i}`, shot: shots.get(i), cam: f.cam?.(e.pos[i]), sun: e.sun?.[i], soft: e.soft?.[i] ?? 0, shore: e.shore?.[i] ?? 0, back: spare && !with_ ? null : hind.get(i)?.y ?? null, room: e.room })
    return { a: one(a), b: one(z), f: (t - e.pos[a]) / (e.pos[z] - e.pos[a]) }
  }
  /** The scroll stands at frame i now. */
  f.aim = (i) => { if (i !== want) dir = i > want ? 1 : -1; want = i }
  /** For the checks: why is nothing drawn between the two frames round place t? */
  if (import.meta.env.VITE_DAY) f.why = (t) => {
    if (!mixes()) return 'the card cannot draw between two frames yet'
    if (!f.cam) return 'the cameras are not here yet'
    if (owed.length && !splits()) return 'the card cannot draw frames with a backdrop yet'
    let a = 0, z = n - 1; while (z - a > 1) { const m = (a + z) >> 1; e.pos[m] <= t ? (a = m) : (z = m) }
    const one = (i) => (shots.has(i) ? (!owed.some(([k]) => k === i) || hind.has(i) || torn.has(i) ? '' : busy.has(n + i) ? 'backdrop asked for and waiting' : packs[i] ? 'backdrop never asked for' : 'backdrop not here from the line') : busy.has(i) ? 'frame asked for and waiting' : thrown.has(i) ? 'frame thrown away' : !blobs[i] ? 'frame not here from the line' : !wanted(i) ? 'frame left out to save room' : 'frame never asked for')
    return [...new Set([one(a), one(z)].filter(Boolean))].join(' + ') || 'both are here'
  }
  /** For the checks: backdrops in the file, on the card, unreadable, and whether the pair that is shown now is drawn with them. */
  if (import.meta.env.VITE_DAY) f.backs = () => [behind.length, hind.size, torn.size, spare ? with_ : splits()]
  /** The number of the nearest frame on the card, or -1 when none is near. */
  f.best = () => { let b = -1; for (const j of shots.keys()) if (b < 0 || Math.abs(j - want) < Math.abs(b - want)) b = j; return b >= 0 && Math.abs(b - want) <= C / 2 ? b : -1 }
  f.shot = (i) => shots.get(i)
  /** How much of what the camera needs to start has arrived, 0 to 1. */
  const first = e.at.findLast(([i]) => stays(i)); f.part = () => Math.min(1, got / (first[1] + first[2]))
  /** Grows as long as something still arrives, from the line or on the card. */
  f.came = () => got + shots.size
  f.come = () => got
  return f
}
