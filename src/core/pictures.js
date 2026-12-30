// Every picture of the page comes from one table (scripts/pictures/table.mjs). This file only chooses a size and fetches it.
import manifest from '../pictures.json'
import { whole } from './again.js'
import { env, tried } from './env.js'

const BASE = '/pic/'
/** The entry for a name in the orientation that is in use: { w, h, geo, tiny, files: [[width, file], ...] }. */
export const entry = (name, o = env.o) => {
  const m = manifest[name]
  if (!m) throw Error(`No picture "${name}" in the table`)
  return m[o] ?? m.l ?? m.p
}
/** Is there such a picture yet? The moves are rendered one after the other. o: it must be there for this orientation; a wide film is no film for an upright window. */
export const has = (name, o) => !!(o ? manifest[name]?.[o] : manifest[name])
/** Facts about a picture, all as shares of the frame: horizon, shoreline, top and base of the speaker, crown, lamp ... */
export const geo = (name, o) => entry(name, o).geo ?? {}

export const srcset = (name, o) => entry(name, o).files.map(([w, f]) => `${BASE}${f} ${w}w`).join(', ')
export const smallest = (name, o) => BASE + entry(name, o).files[0][1]

/** How many pixels of a file one CSS pixel gets. An ordinary screen gets all it has: with 13 % less, as it was until 25 December, the fine holes of the speaker lost 28 % of their definition at 1536 px, and the
 *  picture jumped when the camera started. A dense laptop up to 1500 px gets the same, a larger one
 *  a little less, so that it never asks for the largest size; a phone 1.4, more it cannot show in motion. [media condition, share of the screen's pixels], first match counts.
 *  The page (sizes) and the scenes (pick) use the same list, so both ask for the same file. */
export const SHARP = { l: [['(min-resolution: 1.9dppx) and (min-width: 1501px) and (max-width: 1800px)', 0.81], ['', 1]], p: tried('sharp') ? [['(min-resolution: 2.5dppx)', 0.92], ['', 1]] : [['(min-resolution: 2.5dppx)', 0.46], ['(min-resolution: 1.7dppx)', 0.7], ['', 0.87]], open: [['(min-resolution: 2.5dppx)', 0.92], ['', 1]] }
if (tried('sharp') && env.phone) for (const e of document.querySelectorAll('source[media][sizes]')) if (!e.closest('#dawn')) e.sizes = e.sizes.replace(/^\(min-resolution: 2\.5dppx\) max\((\d+)vw, (\d+)vh\)/, (_, a, b) => `(min-resolution: 2.5dppx) max(${a * 2}vw, ${b * 2}vh)`).replace(/\(min-resolution: 1\.7dppx\) max\((\d+)vw, (\d+)vh\)/, (_, a, b) => `(min-resolution: 1.7dppx) max(${Math.round(a / 0.7)}vw, ${Math.round(b / 0.7)}vh)`).replace('* .43)', '* .92)').replace('* .64)', '* 1)').replace('* .8)', '* 1)')
/** The opening stands still for as long as somebody looks at it: on a phone it gets twice as much as the hours that pass (main, 25 December). */
const OPEN = ['day0', 'dawn', 'dawn0', 'dawn_sea']
/** A very slow line (core/take.js, lighten) gets smaller photographs, too, of everything that has not been asked for yet: 0.62 of the points of the screen. The flight between them needs the line more. */
let thrift = 1
export const spare = () => {
  if (thrift < 1) return; thrift = 0.62
  for (const im of document.querySelectorAll('main .hour:not(#dawn) picture img')) if (!im.currentSrc && im.sizes !== '100px') for (const e of im.closest('picture').querySelectorAll('source[sizes],img')) e.sizes = e.sizes.replace(/([\d.]+)(vw|vh)/g, (_, n, u) => (n * thrift).toFixed(1) + u)
}
/** The size a picture needs to cover a box. */
export function pick(name, boxW = innerWidth, boxH = env.high, o = env.o) {
  const e = entry(name, o), f = SHARP[env.phone ? (OPEN.includes(name) ? 'open' : 'p') : 'l'].find(([m]) => !m || matchMedia(m).matches)[1]
  const need = Math.max(boxW, (boxH * e.w) / e.h) * Math.min(devicePixelRatio, 3) * f * (e.geo?.near ?? 1)
  const of = (n) => BASE + (e.files.find(([w]) => w >= n * 0.985) ?? e.files.at(-1))[1], full = of(need)
  return thrift < 1 && !blobs.has(full) ? of(need * thrift) : full
}

// Two at a time in the background, so what the visitor asks for is never behind them in the line.
const blobs = new Map(), waiting = []
let busy = 0, lanes = 2
/** s383. shut: the line belongs to the first moves (core/take.js, lane); it is asked again as long as something waits. */
export const yard = { shut: () => false, again: 0, first: () => false, due: false }      // s389. first: the files of The Year have the line alone (core/take.js, yearFirst). due: somebody wanted to hurry meanwhile
const next = () => {
  if (waiting.length && ((lanes < 3 && yard.shut()) || yard.first())) { yard.again ||= setTimeout(() => { yard.again = 0; if (yard.due && !yard.first()) { yard.due = false; lanes = 6 } next() }, 100); return }
  while (busy < lanes && waiting.length) {
    const job = waiting.shift()
    busy++
    job().finally(() => { busy--; if (!waiting.length) lanes = 2; next() })
  }
}
/** Somebody is on the way to an hour whose files still stand in the line: what waits there now goes six at a time, until the line is empty. */
export const hurry = () => { if (waiting.length) { if (yard.first()) yard.due = true; else lanes = 6; next() } }
const grab = (url, priority) => whole(url, { priority }, (r) => r.blob())
/** The file, fetched once and kept in memory (small: it stays compressed). `now` jumps the line. */
export function file(url, { now = false } = {}) {
  const known = blobs.get(url)
  if (known && (known.started || !now)) return known.done
  if (known) { known.start(); return known.done }
  const job = {}
  job.done = new Promise((ok, no) => {
    job.start = () => { if (job.started) return Promise.resolve(); job.started = true; return grab(url, now || lanes > 2 ? 'high' : 'low').then(ok, (e) => { blobs.delete(url); no(e) }) }
  })
  blobs.set(url, job)
  if (now) job.start()
  else { waiting.push(job.start); next() }
  return job.done
}
/** Unpacked away from the main thread. Close it when it has been drawn or uploaded. */
export const bitmap = async (url, opts) => createImageBitmap(await file(url, opts))
