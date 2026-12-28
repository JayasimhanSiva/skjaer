// One WebGL2 context for the whole page. It draws into a hidden canvas; the result is copied into the canvas of the
// scene that asked. So eight scenes cost one context, one set of programs and one set of textures.
import { env, tried } from './env.js'
import { bitmap } from './pictures.js'

let gl, sheet, vao, lost = false, made = false, warm = null, ready = false
const programs = new Map(), textures = new Map()
/** Does a shader being built hold up the pictures on their way to the card? */
const CARD = (import.meta.env.VITE_DAY && /[?&]card=(both|turns|picture)/.exec(location.search)?.[1]) || 'both'
let linking = 0, wanting = 0, sends = 0, urged = 0, turnOf = 'shader'
const shaderMay = async () => {
  if (CARD === 'picture') { const until = performance.now() + 3000; while (performance.now() < until && [...textures.values()].some((t) => !t.tex && !t.bad)) await nextFrame() }
  if (CARD !== 'turns') return
  wanting++; while (sends || (urged && turnOf === 'picture')) await nextFrame(); wanting--
}
const pictureMay = async (q) => {
  if (CARD !== 'turns' || sends) return                    // sends: one picture goes in between the parts of another, and no shader has begun meanwhile
  const now = q.t.now ? 1 : 0; urged += now
  while (linking || (wanting && !(now && turnOf === 'picture'))) await nextFrame()
  urged -= now
}

/**
 * The first context of a visit makes the browser start its graphics process, and whoever asks waits for it: 150 to 350 ms.
 * A small worker asks first, so the page does not stand still. Hours are loaded only after this.
 */
const CARDS = (import.meta.env.VITE_DAY && /[?&]cards=(rest|earlyrest|early)/.exec(location.search)?.[1]) || ''
export const told = (n) => { if (import.meta.env.VITE_DAY) performance.mark(`open card ${n}`) }
/** Set by day.js: answers when the hand has rested, or when the camera is needed soon. */
export const spare = { now: async () => {} }
export const rested = async () => { if (CARDS === 'rest' || CARDS === 'earlyrest') { told('2 waits'); await spare.now() } }
export const wake = () => warm ??= new Promise((ok) => {
  const done = () => { ready = true; ok() }
  if (window.cards?.[0]) { done(); context(); return }
  try {
    const w = new Worker(URL.createObjectURL(new Blob(["let g=null;try{g=new OffscreenCanvas(1,1).getContext('webgl2',{powerPreference:'low-power'});g&&g.getParameter(g.VERSION)}catch(e){}postMessage(1);onmessage=()=>close()"], { type: 'text/javascript' })))
    const t = setTimeout(done, 2500)
    w.onerror = () => { clearTimeout(t); done() }
    w.onmessage = () => { clearTimeout(t); done(); setTimeout(() => { context(); w.postMessage(0) }, 0) }
  } catch { done() }
})

function context() {
  if (made) return gl
  if (!ready) return null
  made = true
  sheet = window.cards?.[0] ?? document.createElement('canvas'); told('1 begins')
  gl = sheet.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, powerPreference: 'low-power' }); told('1 made')
  if (!gl) return null
  triangle()
  // without a context every scene shows its photograph again
  sheet.addEventListener('webglcontextlost', (e) => { e.preventDefault(); lost = true; for (const c of document.querySelectorAll('canvas[data-live]')) if (!c.closest('.take')) c.removeAttribute('data-live'); for (const f of again) f() })
  // nothing of what lay on the card has survived, so every hour begins anew (core/day.js): once without it, and again when it is back
  sheet.addEventListener('webglcontextrestored', () => { lost = false; programs.clear(); textures.clear(); triangle(); for (const f of again) f() })
  return gl
}
const triangle = () => {
  vao = gl.createVertexArray()
  gl.bindVertexArray(vao)
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)
  gl.bindVertexArray(null)
}
const again = new Set()
/** Called when the graphics card has been taken away and again when it has come back. */
export const revived = (f) => again.add(f)
export const alive = () => !!context() && !lost

const VS = `#version 300 es
layout(location=0) in vec2 p;out vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0,1);}`
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
/** Work that may cost some ms of a picture (first uses, All round's grains) stands in one line, one piece a picture, never two in the same. ?firstuse=rest: as until 25 December, each waits for a hand that rests, up to 2.5 s. */
let turn = Promise.resolve()
const RESTS = !!import.meta.env.VITE_DAY && /[?&]firstuse=rest/.test(location.search)
export const oneAPicture = (f) => { const r = turn.then(async () => { await nextFrame(); return f() }); turn = r.catch(() => {}); return r }
/** Answers when nobody has scrolled for a moment (day.js sets it). */
export const restful = { now: async () => {} }

/**
 * A program, compiled in the background and kept. `fs` gets `in vec2 v` (0..1, origin bottom left).
 * Give `vs` only for your own geometry; attribute locations are then yours to name with layout(location=n).
 */
export function program(key, fs, vs = VS) {
  if (programs.has(key)) return programs.get(key)
  const job = (async () => {
    if (!alive()) return null
    const par = gl.getExtension('KHR_parallel_shader_compile')
    await shaderMay(); if (!alive()) return null
    linking++
    const make = (t, s) => { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); return h }
    const a = make(gl.VERTEX_SHADER, vs), b = make(gl.FRAGMENT_SHADER, fs), p = gl.createProgram()
    gl.attachShader(p, a); gl.attachShader(p, b); gl.linkProgram(p)
    if (par) while (!gl.isContextLost() && !gl.getProgramParameter(p, par.COMPLETION_STATUS_KHR)) await wait(24)
    linking--; turnOf = 'picture'
    if (gl.isContextLost()) return null
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(`${key}: ${gl.getShaderInfoLog(a) || gl.getShaderInfoLog(b) || gl.getProgramInfoLog(p)}`)
    // the first real use makes the driver build it again for the card, in the middle of a frame: so it is used once here, on one point. day.js asks for all of them while the first picture stands
    if (RESTS) await Promise.race([restful.now(), wait(2500)])
    await oneAPicture(() => { if (!alive()) return; gl.viewport(0, 0, 1, 1); gl.enable(gl.SCISSOR_TEST); gl.scissor(0, 0, 1, 1); gl.useProgram(p); gl.bindVertexArray(vao); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindVertexArray(null); gl.useProgram(null); gl.flush() })
    if (!alive()) return null
    await nextFrame()
    const at = new Map()
    return { p, at: (n) => { if (!at.has(n)) at.set(n, gl.getUniformLocation(p, n)); return at.get(n) } }
  })()
  programs.set(key, job)
  return job
}

// Pictures go to the graphics card in strips, a few milliseconds per frame, so no frame waits for a whole photograph.
const STRIP = 3e5 // pixels
const nextFrame = () => new Promise((r) => { let done = false; const f = () => { if (!done) { done = true; r() } }; requestAnimationFrame(f); setTimeout(f, 60) })
const asIs = (k) => !!import.meta.env.VITE_DAY && location.search.includes(k), ONE = asIs('strips=one'), ORDER = asIs('line=order')
/** Strips a picture for something somebody waits for, as long as they have not taken 3 ms together. */
const MANY = 4
/** s416, a trial, off unless the address asks for it (?try=spareup): a strip waits one picture after a piece of a film, at most three in a row. The film never waits. */
const SPAREUP = tried('spareup'); let filmAt = -1e9
export const filmed = () => { filmAt = performance.now() }
const spares = async (t) => { for (let i = 0; i < 3 && performance.now() - filmAt < 12; i++) { t.gave = (t.gave ?? 0) + 1; await nextFrame() } }
/** One after the other. A picture somebody waits for goes before all others, also when another one is half way. */
const line = []; let sending = false
const run = async (q) => { await pictureMay(q); sends++; await q.f().then(q.ok, q.no); sends--; turnOf = 'shader' }
// between: strips of another picture are on their way. s430: under s427 only a picture goes in between that will not come to wait there (sparing.first), otherwise the one that has begun would stand with it
const urgent = async (between) => { for (let k; (k = line.findIndex((q) => q.t.now && (!between || !LATER || sparing.first(q.t.of[0])))) >= 0;) await run(line.splice(k, 1)[0]) }
const send = async () => { if (sending) return; sending = true; while (line.length) { if (!ORDER) await urgent(); if (line.length) await run(line.shift()) } sending = false }
/** s427, the rule on computers. ?try=stripsnow: as before. Most long pictures of a hand at once lie in the first five seconds (26 December): the pictures of Dawn's own drawing went to the card under the hand, and the film hides that drawing a second later. sparing: day.js knows the hand and the camera. OF: to which hours a picture belongs (Dawn: all others) */
export const LATER = !env.phone && !tried('stripsnow')
export const sparing = { waits: () => false, near: () => true, first: () => true }
const OF = [[1, 1, /^crown/], [3, 3, /^(year|field|round)/], [4, 4, /^inside/], [5, 5, /^rain/], [6, 8, /^(metal|scene|evening_sea)/], [7, 7, /^dusk2/], [8, 8, /^night2/]]
const whose = (url) => { const f = url.split('/').pop(); return OF.find(([, , r]) => r.test(f)) ?? [0, 0] }
/** Until this picture may go on. In the meantime those that may go first do. Answers how many pictures of the screen it waited. */
const lets = async (t) => { let n = 0; while (LATER && t.n && alive() && sparing.waits(t.of[0])) { const may = (q) => !sparing.waits(q.t.of[0]), now = line.findIndex((q) => q.t.now && may(q)), k = now >= 0 ? now : line.findIndex(may); if (k >= 0) await run(line.splice(k, 1)[0]); else { n++; await nextFrame() } } return n }
const inLine = (t, f) => new Promise((ok, no) => { line.push({ t, f, ok, no }); send() })
/** Somebody is on the way: every picture that is not on the card yet counts as waited for. */
export const haste = () => { for (const t of textures.values()) if (!t.tex) t.now = true }

/** A picture as a texture. Counted: call release(url) as often as you called texture(url). */
export function texture(url, { mip = false, now = false } = {}) {
  const known = textures.get(url)
  if (known) { known.n++; if (now) known.now = true; return known.done }
  const t = { n: 1, now, of: LATER ? whose(url) : null }
  t.done = (async () => {
    if (!alive()) return null
    const im = await bitmap(url, { now })
    return inLine(t, async () => {
      let stood = LATER ? await lets(t) : 0
      if (!alive() || !t.n) { if (import.meta.env.VITE_DAY && stood) performance.mark(`reel strips let go ${url.split('/').pop()}`); im.close(); return null }
      const { width: w, height: h } = im, tex = gl.createTexture(), rows = Math.max(1, Math.floor(STRIP / w))
      gl.bindTexture(gl.TEXTURE_2D, tex)
      gl.texStorage2D(gl.TEXTURE_2D, mip ? Math.floor(Math.log2(Math.max(w, h))) + 1 : 1, gl.RGBA8, w, h)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
      for (let y = 0, k = 0, since = performance.now(); y < h; y += rows) {
        if (LATER) { stood += await lets(t); if (!alive()) return null; if (!t.n) { if (import.meta.env.VITE_DAY) performance.mark(`reel strips let go ${url.split('/').pop()}`); gl.deleteTexture(tex); im.close(); return null } }
        if (SPAREUP) { await spares(t); if (!alive()) return null }
        const t0 = performance.now()
        gl.bindTexture(gl.TEXTURE_2D, tex)
        gl.pixelStorei(gl.UNPACK_SKIP_ROWS, y)
        gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, y, w, Math.min(rows, h - y), gl.RGBA, gl.UNSIGNED_BYTE, im)
        gl.pixelStorei(gl.UNPACK_SKIP_ROWS, 0)
        if (t.now && (!LATER || sparing.near(t.of[0], t.of[1])) && !ONE && ++k < MANY && performance.now() - since < 3 && y + rows < h) continue
        if (performance.now() - t0 > 1 || y + rows < h) await nextFrame()
        if (!t.now && !ORDER) await urgent(true)
        k = 0; since = performance.now()
        if (!alive()) return null
      }
      if (import.meta.env.VITE_DAY && stood) performance.mark(`reel strips stood ${stood} ${url.split('/').pop()}`)
      if (import.meta.env.VITE_DAY && SPAREUP) performance.mark(`strips waited ${t.gave ?? 0}`)
      im.close()
      if (mip) { gl.bindTexture(gl.TEXTURE_2D, tex); gl.generateMipmap(gl.TEXTURE_2D); await nextFrame() }
      t.tex = tex
      if (!t.n) { gl.deleteTexture(tex); return null }
      return { tex, w, h }
    })
  })()
  textures.set(url, t)
  t.done.then((x) => { t.bad = !x }, () => { t.bad = true })
  t.done.catch(() => textures.delete(url))
  return t.done
}
export function release(url) {
  const t = textures.get(url)
  if (!t || --t.n > 0) return
  textures.delete(url)
  if (t.tex && gl && !lost) gl.deleteTexture(t.tex)
}

// The size of a box without asking for it in the middle of a frame, which would lay out the whole page first.
const known = new WeakMap()
const eye = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver((l) => { for (const e of l) known.set(e.target, [e.target.clientWidth, e.target.clientHeight]) })
export const box = (el) => {
  let b = known.get(el)
  if (!b?.[0]) { b = [el.clientWidth, el.clientHeight]; if (b[0]) { known.set(el, b); eye.observe(el) } }
  return b
}

/**
 * Draws into `canvas`. `f(gl, { w, h, dpr, use })` runs with the shared context, a cleared transparent sheet of w x h and
 * the viewport set. `use(program, uniforms)` binds a program and sets uniforms: numbers, arrays of 2 to 4, longer lists as vec4[], or { tex }.
 * `quad()` draws the full sheet. Leave no state behind except programs and textures: blend, buffers and vertex arrays
 * you change yourself you must put back.
 */
export function paint(canvas, f, { max = env.phone ? 1.6 : 2 } = {}) {
  if (!alive()) return false
  const [cw, ch] = box(canvas), dpr = Math.min(devicePixelRatio, max), w = Math.round(cw * dpr), h = Math.round(ch * dpr)
  if (!w || !h) return false
  if (sheet.width < w) sheet.width = w
  if (sheet.height < h) sheet.height = h
  if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h }
  gl.viewport(0, 0, w, h); gl.enable(gl.SCISSOR_TEST); gl.scissor(0, 0, w, h)
  gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT)
  const use = ({ p, at }, u) => {
    gl.useProgram(p)
    let unit = 0
    for (const k in u) {
      const v = u[k], l = at(k)
      if (l === null || v === undefined) continue
      if (typeof v === 'number') gl.uniform1f(l, v)
      else if (v.tex) { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, v.tex); gl.uniform1i(l, unit++) }
      else gl[`uniform${v.length > 4 ? 4 : v.length}fv`](l, v)     // longer lists are vec4[]
    }
    gl.activeTexture(gl.TEXTURE0)
  }
  const quad = () => { gl.bindVertexArray(vao); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindVertexArray(null) }
  f(gl, { w, h, dpr, use, quad })
  const c = canvas.getContext('2d')
  c.globalCompositeOperation = 'copy'
  c.drawImage(sheet, 0, sheet.height - h, w, h, 0, 0, w, h)
  if (!canvas.hasAttribute('data-live')) canvas.setAttribute('data-live', '')
  return true
}
export const glContext = context
