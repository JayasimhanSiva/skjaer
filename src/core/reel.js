// The projector of the camera moves. Every frame of the next move lies on the graphics card before the move begins, so that during the move nothing is unpacked, uploaded or compiled:
// a frame costs one triangle. A frame of 1920 x 1120 would take 8.6 MB there as it is; kept like a film keeps it, brightness in full and colour in half size, it takes 3.2 and looks the same.
// It has a context of its own, because it draws straight into the page; the shared one (gl.js) draws elsewhere and is copied.
import { between, firsts } from './between.js'
import { FINE, MOVING } from './fine.js'
import { filmed, rested, told, wake } from './gl.js'
import { env, tried } from './env.js'

/** all: the pictures between two frames are prepared under a moving hand, too, and what a running move lacks goes on. ?fly=old, ?fly=rest: for comparing. */
export const FLY = (import.meta.env?.VITE_DAY && /[?&]fly=(old|rest)/.exec(globalThis.location?.search ?? '')?.[1]) || 'all'

const VS = `#version 300 es
layout(location=0) in vec2 p;out vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0,1);}`
const HEAD = '#version 300 es\nprecision highp float;in vec2 v;'
const LUMA = `${HEAD}uniform sampler2D t;out float o;void main(){o=dot(texture(t,v).rgb,vec3(.2126,.7152,.0722));}`
const TINT = `${HEAD}uniform sampler2D t;out vec2 o;void main(){vec3 c=texture(t,v).rgb;float y=dot(c,vec3(.2126,.7152,.0722));o=vec2((c.b-y)/1.8556,(c.r-y)/1.5748)+128./255.;}`
// A backdrop (above) and its mask (below) become one picture: brightness, two of colour, and how much of the point is the speaker
const BACK = `${HEAD}uniform sampler2D t;out vec4 o;void main(){vec3 c=texture(t,v*vec2(1,.5)).rgb;float y=dot(c,vec3(.2126,.7152,.0722)),m=texture(t,v*vec2(1,.5)+vec2(0,.5)).g;o=vec4(y,vec2((c.b-y)/1.8556,(c.r-y)/1.5748)+128./255.,clamp((m-.012)/.976,0.,1.));}`
// The end of the drawing, the same for a whole frame and for one between two (between.js): r is the colour, u the place in the frame, q the place in the window
// lid: how much darker the very top of the window is, like the falling off of a lens, gone at 22 % of the height (core/head.js, DEEP)
// nook: a second one in the upper right corner alone (head.js, NOOK)
const TAIL = `r*=(1.-lid*(1.-s(q.y/.22)))*(1.-nook*(1.-s(length(vec2(1.-q.x,q.y))*4.)));float a=1.;if(k>0.){vec2 d=side*px;float f=.5-dot((q-.5)*px,side)/max(1.,abs(d.x)+abs(d.y));a=1.-s(k*2.-f);}
if(edge>0.){vec2 b=min(u,1.-u);a*=s(min(b.x,b.y)/edge);}          // round the frame lies the photograph of the same place
o=vec4(clamp(r,0.,1.)*a,a);}`
// at: where the frame lies in the window, in shares. k: how far it has cleared from the side of the sun (0 no, 1 gone), in a slope as wide as the window, so that no edge is ever seen
// m: so much of a second frame (y2, c2) lies over it, only while a move runs fast (take.js, `soft`)
const SHOW = `${HEAD}uniform sampler2D y,c,y2,c2;uniform vec4 at;uniform vec2 side,px;uniform float whole,k,edge,m,lid,nook;uniform vec2 read;out vec4 o;
${FINE}
float s(float x){x=clamp(x,0.,1.);return x*x*(3.-2.*x);}
void main(){vec2 q=vec2(v.x,1.-v.y),u=(q-at.xy)/at.zw;vec3 r;
if(whole>.5)r=texture(y,u).rgb;else{vec3 h=vec3(grain(y,u,read),texture(c,u).rg);if(m>0.)h=mix(h,vec3(texture(y2,u).r,texture(c2,u).rg),m);h.yz-=128./255.;r=vec3(h.x+1.5748*h.z,h.x-.187324*h.y-.468124*h.z,h.x+1.8556*h.y);}
${TAIL}`

let gl = null, canvas = null, dead = false, started = null, frame = null, vao = null, raw = null, gone = () => {}, back = () => {}
const programs = {}
const next = () => new Promise((r) => { let done = false; const f = () => { if (!done) { done = true; r() } }; requestAnimationFrame(f); setTimeout(f, 60) })

export const broken = () => dead
/** lost: the graphics card was taken away (iPhones do that to a page in the background). again: it is there again, and everything has to be loaded anew. */
export const place = (c, lost, again) => { canvas = c; gone = lost; back = again }
export const context = () => gl
/** The context and its three programs, once, in small steps while nothing moves. */
const early = new Map(), say = (n) => { if (import.meta.env.VITE_DAY) performance.mark(`reel ${n}`) }
export const start = () => started ??= (async () => {
  await wake(); say('woken'); await next(); await rested()
  const first = !gl; told('2 begins')
  gl ??= canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, powerPreference: 'low-power' })
  told('2 made'); if (!gl) { dead = true; gone(); return false }
  if (first) {
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); dead = true; gone() })
    canvas.addEventListener('webglcontextrestored', () => { dead = false; decided = false; whole = false; started = raw = mid = making = null; early.clear(); for (const n in programs) delete programs[n]; back() })
  }
  say('canvas')
  for (const [n, vs, fs] of firsts(TAIL)) early.set(`between ${n}`, build(`between ${n}`, vs, fs))
  vao = gl.createVertexArray(); gl.bindVertexArray(vao)
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)
  gl.disable(gl.DITHER)
  frame = gl.createFramebuffer()
  const three = [['luma', LUMA], ['tint', TINT], ['show', SHOW]], asked = FLY === 'old' ? null : three.map(([n, fs]) => build(n, VS, fs))
  for (const [k, [n, fs]] of three.entries()) {
    programs[n] = await (asked ? asked[k] : build(n, VS, fs))
    if (!programs[n]) { if (!dead) { dead = true; gone() } return false }
  }
  say('three')
  return !dead
})()
/** One program, compiled beside the page where the browser can do that, and never two between two frames. */
const build = async (n, vs, fs) => {
  const par = gl.getExtension('KHR_parallel_shader_compile'), p = gl.createProgram(), s = [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].map(([t, x]) => { const h = gl.createShader(t); gl.shaderSource(h, x); gl.compileShader(h); gl.attachShader(p, h); return h })
  gl.linkProgram(p); const asked = performance.now()
  if (par) while (!dead && !gl.getProgramParameter(p, par.COMPLETION_STATUS_KHR)) await new Promise((r) => setTimeout(r, 24))
  if (dead) return null
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { console.error(`reel ${n}`, s.map((h) => gl.getShaderInfoLog(h)).join('')); return null }
  if (import.meta.env.VITE_DAY) performance.mark(`program ${n} ${Math.round(performance.now() - asked)} ms`)
  const at = new Map(); await next()
  return { p, at: (u) => { if (!at.has(u)) at.set(u, gl.getUniformLocation(p, u)); return at.get(u) } }
}
/** What stands between two frames (between.js). mesh(): the rough shape of the world, fetched when the first move with cameras comes. mid is null until it can draw, and for good where the card cannot do it. */
let mid = null, making = null
/** ms between two pictures of this screen: 16.7 at 60, 8.3 at 120. Measured at rest (count.beat); pace() needs it, so that a screen of 30 is not taken for a slow card. */
let beat = 16.7
const listen = async () => { const l = []; for (let i = 0, a = 0; i < 12; i++) { const b = await new Promise((r) => { requestAnimationFrame(r); setTimeout(() => r(0), 120) }); if (a && b) l.push(b - a); a = b } l.sort((a, b) => a - b); if (l.length > 5) beat = Math.min(FLY === 'old' ? 16.7 : 34, Math.max(4, l[l.length >> 1])); heard_ = performance.now(); count.beat = beat }
/** The beat of the screen changes under the page: battery saver. Asked for at rest only, when nothing is drawn that could be late. */
let heard_ = -1e9, hearing = false
const hearken = async () => { if (hearing || performance.now() - heard_ < 20000) return; hearing = true; await calm.now(); await listen(); hearing = false }
/** Longer than this for one picture, script and card together, and the page keeps to whole frames: a move that stumbles is worse than one that goes in steps. */
const SLOW = import.meta.env.VITE_DAY && /[?&]slowcard/.test(globalThis.location?.search ?? '') ? 0 : 11              // ?slowcard: for the checks, a card that is too slow
/** size: of the frames of this format. mesh(): gives the shape of the world, with the two cameras it is tried with. at: [w, h, s], the window and the pixels for each of its px. Early, in the first quiet moment, long before a move with cameras. */
export const middle = (size, mesh, [ww, wh, s]) => making ??= (async () => {
  const mark = (n) => { if (import.meta.env.VITE_DAY) performance.mark(`between ${n}`) }; mark('asked for')
  const m = await mesh().catch(() => null); mark('mesh here')
  if (!m || !(await start())) { making = null; return false }
  mark('context there')
  // one piece a picture. Until 25 December each of them waited for 0.4 s without a scroll, and whoever never rested saw whole frames only, all the way down
  const rest = async () => { await (FLY === 'old' ? calm.now() : calm.open()); await next() }
  await rest(); const backs = programs.back ? null : build('back', VS, BACK); if (FLY === 'old') await backs; if (dead) { making = null; return false }
  await rest(); told('3 begins'); const b = await between(gl, { ...size, build: (n, vs, fs) => { const e = early.get(n); early.delete(n); return e ?? build(n, vs, fs) }, tail: TAIL, mesh: m, once: FLY !== 'old' }).catch((x) => { console.error('between', x); return null })
  told('3 made'); if (dead) { making = null; return false }
  if (backs) programs.back = await backs; if (dead) { making = null; return false }
  if (!b) { decided = true; return false }
  mark('programs built')
  if (FLY === 'old') { await rest(); await listen(); count.beat = beat; if (dead) { making = null; return false } }
  // two empty frames are enough: how long a picture takes depends on the shape of the world and not on what is painted on it
  await rest(); if (dead) { making = null; return false }
  const { w, h } = size, one = (id, cam) => ({ id, cam, room: h > w ? [0.1, 0.1, 0.1, 0.1] : undefined, back: h > w ? tile(gl.RGBA8, w >> 1, h >> 1) : tile(gl.RGBA8, 960, 560), shore: 40, soft: 4, y: tile(gl.R8, w, h), c: tile(gl.RG8, w >> 1, h >> 1) }), [ca, cb, cam] = m.cams, A = one('try a', ca), z = Math.max(ww / w, wh / h)
  await rest(); if (dead) { making = null; return false }
  const B = one('try b', cb), seen = () => canvas.hasAttribute('data-live')
  let ms = -1, part = 0
  const how = (k) => ({ size: [w, h], a: A, b: B, cam, f: 0.5, at: [0, 0, w * z, h * z], w: ww, h: wh, W: Math.round(ww * s * k), H: Math.round(wh * s * k), sun: 0, side: [1, 0], edge: 0 }), away = () => { drop(A); drop(B); gl.deleteTexture(A.back); gl.deleteTexture(B.back) }
  if (FLY !== 'old') {
    // every program draws once, one part a picture; from then on the camera moves. How long a picture takes is measured later, when the hand rests, because that reads back from the card and holds the page; until then pace() watches
    const k = MOVING, o = how(k), O = o; if (!seen() && (canvas.width < O.W || canvas.height < O.H)) { canvas.width = O.W; canvas.height = O.H }
    if (!(await b.meet(o, rest))) { away(); b.free(); decided = true; count.part = 0; return false }
    if (dead) { making = null; return false }
    mid = b; share = k; decided = true; top = k; mark('ready'); count.part = k; count.at = Math.round(performance.now()); wakes(); hearken()
    ;(async () => {
      if (import.meta.env.VITE_DAY && /[?&]trial=held/.test(location.search)) await new Promise((r) => { window.__trial = (now) => { needed ||= !!now; r() } })
      while (!needed && !calm.yes()) { await new Promise((r) => setTimeout(r, 60)); if (dead || mid !== b) return }
      const easy = async () => { while (!needed && !calm.yes()) { await new Promise((r) => setTimeout(r, 60)); if (dead) return } await next() }
      mark('backdrops asked for'); const all = (await b.more()) && !dead && mid === b && (await b.meet(o, tried('easy') ? easy : rest, true)); if (dead || mid !== b) return
      if (all) { whole = true; mark('ready with backdrops'); wakes() } else { away(); return }      // Moves 4 and 5 then show whole frames, the others go on
      if (!(import.meta.env.VITE_DAY && /[?&]price=(read|fence)/.test(location.search))) return away()
      for (const q of [1, 0.67]) { ms = await b.price(how(q), async () => { await calm.now(); await next() }); if (dead || mid !== b) return; count.tries = [...(count.tries ?? []), +ms.toFixed(1)]; if (ms >= 0 && ms <= SLOW) { part = q; break } }
      away(); count.ms = ms; count.part = part; if (part) share = part; else { mid = null; b.free() }
      await calm.now(); await listen(); count.beat = beat
    })()
    return true
  }
  // a card that is too slow for all pixels may do it with two thirds of them: only while the picture moves, so nobody sees it
  for (const k of [1, 0.67]) {
    const W = Math.round(ww * s * k), H = Math.round(wh * s * k); if (!seen() && (canvas.width < W || canvas.height < H)) { canvas.width = W; canvas.height = H }
    ms = await b.price({ size: [w, h], a: A, b: B, cam, f: 0.5, at: [0, 0, w * z, h * z], w: ww, h: wh, W, H, sun: 0, side: [1, 0], edge: 0 }, rest)
    if (dead) { making = null; return false }
    count.tries = [...(count.tries ?? []), +ms.toFixed(1)]; if (ms >= 0 && ms <= SLOW) { part = k; break }
  }
  drop(A); drop(B); gl.deleteTexture(A.back); gl.deleteTexture(B.back); count.ms = ms; count.part = part; if (!part) { b.free(); return false }
  mid = b; share = part; whole = true; return true
})()
let share = 1, top = 1
/** Can pictures be drawn between two frames, or is that not known yet? Then the frames come in the order that needs. */
let decided = false, wakes = () => {}, needed = false
/** A move with backdrops lies ahead: its program is asked for now, and no longer in the first rest. */
export const backdrops = () => { needed = true }
export const able = () => FLY !== 'old' && !dead && ((!!mid && share > 0) || !decided), known = () => decided || dead, awakes = (f) => { wakes = f }
/** ... and of frames with a backdrop, too? */
let whole = false
export const splits = () => whole && !dead && share > 0
/** 0: no pictures between two frames. Otherwise so much of the pixels is drawn for them. */
export const mixes = () => (mid && !dead ? share : 0)
const flat = (x) => ({ id: x.id, cam: x.cam, sun: x.sun, soft: x.soft, shore: x.shore, back: x.back, room: x.room, y: x.shot.y, c: x.shot.c })
/** Late pictures for about half a second while it draws: fewer pixels, then whole frames. dt: ms until the next picture. Late is what takes clearly longer than the screen's own beat, and all of it is counted in ms, so the answer is the
 *  same at 30, 60 and 120 pictures a second. At the next rest at an hour, behind its photograph, it gets everything back: one bad second must not spoil the visit. A card that falls again and again waits for 2, 4, 8 rests. */
let heavy = 0, falls = 0, rising = false
const rise = async () => {
  if (rising) return; rising = true
  for (let n = 2 ** Math.max(0, falls - 2); n > 0; n--) { await calm.now(); if (n > 1) while (calm.yes()) await new Promise((r) => setTimeout(r, 200)) }
  // only while a photograph stands there and the canvas is not seen: nobody sees the film get sharper in one step (main, 25 December)
  while (canvas.hasAttribute('data-live') || !calm.yes()) await new Promise((r) => setTimeout(r, 100))
  rising = false; if (dead || !mid) return
  share = top; heavy = 0; count.part = share; (count.went ??= []).push([Math.round(performance.now()), share]); wakes()
}
export const pace = (dt) => {
  if (tried('twins')) return                 // reading back makes every picture late, that says nothing about the card
  const late = Math.max(25, 1.6 * beat), d = Math.min(60, dt); hearken()
  heavy = Math.max(0, heavy + (dt > 1.6 * late ? 1.2 * d : dt > late ? d : -0.6 * d)); if (heavy <= 480 || !mid || !share) return
  heavy = 0; falls++; share = share === 1 ? 0.67 : env.phone && share > 0.5 ? 0.34 : 0; rise()      // the last step before whole frames: two thirds of the pixels
  count.part = share; (count.went ??= []).push([Math.round(performance.now()), count.part])      // for the checks: a pass with fewer pixels is not a pass
}

const tile = (format, w, h) => {
  const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, format, w, h)
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v)
  return t
}
const into = (program, t, w, h) => {
  gl.bindFramebuffer(gl.FRAMEBUFFER, frame); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0)
  gl.viewport(0, 0, w, h); gl.useProgram(program.p); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, raw.t); gl.uniform1i(program.at('t'), 0)
  gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindFramebuffer(gl.FRAMEBUFFER, null)
}
let line = Promise.resolve(), free = 0
/** Is the page at rest? Then two small frames go to the card at once, otherwise one (day.js sets it). */
export const calm = { yes: () => false, now: async () => {}, open: async () => {} }
/** px that went to the card in one ms, measured; the shortest time between two pictures seen so far; and when the last picture was. */
let speed = 6e5, shortest = 16.7, before_ = 0, stamp_ = 0
const SHARE = 0.22                  // so much of the time of a picture may a piece of a frame take
/** Does the page run faster than 12 notches of a wheel in a second? In px a second, over the last 0.3 s or so. */
export const where = { y: () => scrollY }
let pageAt = 0, pageY = 0, runs = 0
const clocked = (t) => { const d = t - pageAt, y = where.y(); if (d > 400) runs = 0; else if (d > 4) runs += ((Math.abs(y - pageY) / d) * 1000 - runs) * Math.min(1, d / 150); if (d > 4) { pageAt = t; pageY = y } }
export const hasty = () => FLY === 'all' && runs > 1200 && performance.now() - pageAt < 400
/** More than 26 notches a second: a wheel that is let run. */
export const wild = () => hasty() && runs > 2600
const beats = () => new Promise((r) => { let done = false; const f = (t) => { if (done) return; done = true; before_ = performance.now(); if (!t) return r(99); clocked(t); const d = t - stamp_; stamp_ = t; if (d > 5 && d < shortest) shortest = d; r(d) }; requestAnimationFrame(f); setTimeout(() => f(0), 60) })      // t is the beat of the screen itself. By the clock two callbacks may lie 6 ms apart on a screen of 60, and then every picture seemed late: 9 pieces a second went to the card instead of 60 (25 December)
/** Waits for a picture that came in time: a card that is busy gets nothing on top. After six pictures the piece goes all the same, or a slow card would never get a frame. */
let row = Promise.resolve()
const roomFor = () => (hasty() ? (row = row.then(space)) : space())
const space = async () => { if (performance.now() - before_ > shortest) await beats(); for (let i = 0; i < 6; i++) { if ((await beats()) < shortest * 1.4) return } }
const slot = async (small) => { if (small && performance.now() < free) { free = 0; return } await next(); free = small && calm.yes() ? performance.now() + 7 : 0 }
/** For the checks: how many frames have gone to the card so far. */
export const count = { n: 0 }
/** Puts an unpacked picture on the card, a large one in two frames. whole: as it is, without halving the colour; 'back': a backdrop and its mask. Answers null when it is not wanted any more. */
export const keep = (b, wanted, whole = false) => {
  const job = line.then(async () => {
    const { width: w, height: h } = b, rows = w * h > 1.6e6 ? Math.ceil(h / 2) : h, back = whole === 'back'
    const moving = FLY === 'all' && !calm.yes(); if (moving) await roomFor(); else await slot(rows === h)
    if (dead || !wanted()) return null
    if (whole && !back) raw && (gl.deleteTexture(raw.t), raw = null)
    if (!raw || raw.w !== w || raw.h !== h) { if (raw) gl.deleteTexture(raw.t); raw = { t: tile(gl.RGBA8, w, h), w, h } }
    for (let y = 0, some = rows; y < h; y += some) {
      if (y) { await (moving ? roomFor() : next()); if (dead || !wanted()) return null }
      some = moving ? Math.min(h, Math.max(Math.ceil(h / 10), Math.min(hasty() ? h : rows, Math.floor((shortest * SHARE * speed) / w)))) : rows; const t0 = performance.now()
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, raw.t); gl.pixelStorei(gl.UNPACK_SKIP_ROWS, y)
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, y, w, Math.min(some, h - y), gl.RGBA, gl.UNSIGNED_BYTE, b); gl.pixelStorei(gl.UNPACK_SKIP_ROWS, 0)
      if (moving) { filmed(); const px = w * Math.min(some, h - y), ms = Math.max(0.2, performance.now() - t0); speed = Math.min(4e6, Math.max(1e5, speed * 0.8 + (px / ms) * 0.2)); (count.under ??= []).push([Math.round(t0), Math.round(px / 1000), +ms.toFixed(1)]) }
    }
    count.n++
    if (whole && !back) { const t = raw.t; raw = null; return { y: t } }
    if (back) { if (!programs.back) return null; const t = tile(gl.RGBA8, w, h >> 1); into(programs.back, t, w, h >> 1); return { y: t } }
    const cw = w >> 1, ch = h >> 1, y = tile(gl.R8, w, h), c = tile(gl.RG8, cw, ch)
    into(programs.luma, y, w, h); into(programs.tint, c, cw, ch)
    return { y, c }
  })
  line = job.catch(() => {})
  return job
}
export const drop = (s) => { if (!s || !gl || dead) return; gl.deleteTexture(s.y); if (s.c) gl.deleteTexture(s.c) }

/** Shows what the camera sees between two frames. a, b: { id, shot, cam }, size: of a frame, grow: see between.js, f: 0 at a, 1 at b, the rest as in show(). */
/** From the next picture on its top is so much darker (0 to 1). */
export const shade = (v, c = 0) => { lid = v; nook = c }
let lid = 0, nook = 0
/** How the next picture reads its frames (fine.js), and the still that goes with the camera, or null: { id, shot, cam, much }. */
export const sharpen = (how, still) => { read = how; goes = still }
let read = [0.5, 0], goes = null
export function blend(a, b, cam, f, size, grow, at, w, h, W, H, sun, side, edge = 0) {
  if (!mixes() || (import.meta.env.VITE_DAY && window.__fails)) return false
  if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H }
  return mid.draw({ size, grow, a: flat(a), b: flat(b), cam, f, at, w, h, W, H, sun, side, edge, lid, nook, read, still: goes && { ...flat(goes), much: goes.much } })
}
/** Shows a frame, with m of a second one over it. at: its box in the window in px. sun: 0 to 1, how far it has cleared. W, H: the pixels of the canvas. */
export function show(s, at, w, h, W, H, sun, side, edge = 0, second = null, m = 0) {
  if (dead || !programs.show || (import.meta.env.VITE_DAY && window.__fails)) return false
  if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H }
  const { p, at: u } = programs.show
  gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); gl.useProgram(p)      // between two steps of a trial another target may be bound
  const t = second?.c && s.c ? second : s
  for (const [i, [n, x]] of [['y2', t.y], ['c2', t.c ?? t.y], ['c', s.c ?? s.y], ['y', s.y]].entries()) { gl.activeTexture(gl.TEXTURE3 - i); gl.bindTexture(gl.TEXTURE_2D, x); gl.uniform1i(u(n), 3 - i) }
  gl.uniform1f(u('m'), t === s ? 0 : m); gl.uniform1f(u('whole'), s.c ? 0 : 1)
  gl.uniform4f(u('at'), at[0] / w, at[1] / h, at[2] / w, at[3] / h); gl.uniform2f(u('side'), ...side); gl.uniform2f(u('px'), w, h); gl.uniform1f(u('k'), sun); gl.uniform1f(u('edge'), edge); gl.uniform1f(u('lid'), lid); gl.uniform1f(u('nook'), nook); gl.uniform2f(u('read'), ...read)
  gl.drawArrays(gl.TRIANGLES, 0, 3)
  return true
}
