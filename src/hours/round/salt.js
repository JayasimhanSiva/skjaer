// Salt on the rock, seen from above. Every grain has a place of its own; sound slides it to the nearest quiet ring and lets it go again.
import { program, paint, glContext, oneAPicture } from '../../core/gl.js'
import { env } from '../../core/env.js'
import { R } from '../year/framing.js'

const N = 24, R0 = 0.2, LAM = 0.066          // rings of air from the speaker outwards, each follows the one inside it; radius of the speaker; distance of the rings
export const UNIT = R / R0                   // millimetres per unit
const VS = `#version 300 es
layout(location=0) in vec4 g;uniform vec2 res,c,strap;uniform float unit,pass,t,dpr,grain,words;uniform vec4 keep[8];uniform vec4 k[${N / 2}];out float tone,cut;
const float R0=${R0.toFixed(3)},lam=${LAM.toFixed(3)};
vec2 at(int i){vec4 q=k[i>>1];return (i&1)==0?q.xy:q.zw;}
void main(){float r=g.x,a=g.y;float q=clamp((r-R0)/(1.-R0),0.,.999)*float(${N});int i=int(q);vec2 lv=mix(at(i),at(min(i+1,${N - 1})),fract(q));
 vec2 way=vec2(sin(a),cos(a));float ahead=smoothstep(-.12,.62,-dot(way,strap));float amp=mix(lv.y,lv.x,ahead);   // 1 in front of the speaker, 0 behind it: the strap is at the back
 float edge=R0+lam*.62,n=floor((r-edge)/lam+.5),node=edge+n*lam,d=r-node,hold=.94-.10*g.w,pull=amp*hold;  // a few grains stay behind: salt, not paint
 float rr=r-d*pull;rr+=lam*.028*sin(t*31.+g.z*60.)*amp*(1.-amp*.6);
 vec2 p=vec2(sin(a),cos(a))*rr*unit;vec2 mm=vec2(dot(p,strap),dot(p,vec2(-strap.y,strap.x)))/unit*${UNIT.toFixed(1)};float on=step(0.,mm.x)*step(mm.x,82.)*step(abs(mm.y),9.5);  // none on the strap
 vec2 off=pass<.5?vec2(.35,.9)*dpr*grain:vec2(0.);float bare=1.;for(int j=0;j<8;j++){vec2 b=abs(c+p-keep[j].xy)-keep[j].zw;float free=keep[j].z>0.?smoothstep(2.*dpr,34.*dpr,length(max(b,0.))+min(max(b.x,b.y),0.)):1.;bare*=j<6?mix(1.,free,words):free;}  // none among the words, as soon as there are words. The last two are the header's: they are there from the beginning
 vec2 z=(c+p+off)/res*2.-1.;gl_Position=vec4(z.x,-z.y,0,1);
 float far=smoothstep(1.7,.6,r),thin=mix(1.,smoothstep(.0,.5,1.-abs(d)/lam*2.+.35),amp);
 gl_PointSize=(1.05+g.w*g.w*1.75)*dpr*grain*mix(.9,1.18,amp);tone=.70+.30*fract(g.z*7.3);cut=(.26+.74*thin)*mix(.45,1.,far)*(1.-on)*bare;}`
const FS = `#version 300 es
precision highp float;uniform float pass,show;in float tone,cut;out vec4 o;
void main(){vec2 c=gl_PointCoord-.5;float m=smoothstep(.5,.28,max(abs(c.x*.92+c.y*.36),abs(c.y*.92-c.x*.36)))*show;
 if(pass<.5)o=vec4(0.,0.,0.,.66*m*cut);else{float a=min(1.,m*cut*1.05);o=vec4(min(vec3(1.),vec3(.99,1.,1.02)*tone)*a,a);}}`

/** Every grain has its place for the whole visit. They are strewn once, in pieces of 4 ms, beside the opening. */
let strewn = null
const strew = (count) => strewn ??= (async () => {
  const g = new Float32Array(count * 4)
  let q = 7, i = 0
  const rnd = () => { q = (q * 16807) % 2147483647; return q / 2147483647 }
  while (i < count) await oneAPicture(() => { for (const t0 = performance.now(); i < count && (i % 200 || performance.now() - t0 < 4);) {
    const r = R0 * 1.06 + rnd() ** 0.72 * (1.75 - R0), a = rnd() * 6.2831853, patch = 0.5 + 0.5 * Math.sin(r * 9 + Math.sin(a * 3) * 2.2) * Math.sin(a * 5 + r * 4)
    if (rnd() > 0.42 + 0.58 * patch) continue
    g.set([r, a, rnd(), rnd()], i++ * 4)
  } })
  return g
})()
const COUNT = () => (env.phone ? 56000 : 110000)
/** Gives back what is still to be done when every shader has been met. */
export const warm = async () => { await program('salt', FS, VS); return () => strew(COUNT()) }

export function salt(ctx, canvas) {
  const count = COUNT(), k = new Float32Array(N * 2), s = { level: 0, round: true, show: 1, words: 1, ready: false, keep: new Float32Array(32) }
  let prog, vao, buf, gone = false
  s.load = async () => {
    const [p, g] = await Promise.all([program('salt', FS, VS), strew(count)]); prog = p
    if (!prog || gone) return false
    const gl = glContext()
    if (gone || !gl || gl.isContextLost()) return false
    vao = gl.createVertexArray(); buf = gl.createBuffer()
    gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, g, gl.STATIC_DRAW)
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0); gl.bindVertexArray(null)
    return s.ready = true
  }
  /** Sound starts at the speaker: each ring of air takes its level from the one inside it. Returns the largest change. */
  s.step = (dt = 1 / 60) => {
    const a = s.level <= 0 ? 0 : 0.34 + 0.66 * Math.sqrt(s.level), goal = [a, s.round ? a : 0]
    // 0.27 of the rest at 60 pictures a second, as it was judged by eye; the same pace on every screen
    const share = env.reduced ? 1 : Math.min(0.9, 16.2 * dt); let move = 0
    for (let j = 0; j < 2; j++) { let from = goal[j]; for (let i = 0; i < N; i++) { const q = i * 2 + j, v = k[q] + (from - k[q]) * share; move = Math.max(move, Math.abs(v - k[q]) * 0.27 / share); from = k[q]; k[q] = v } }
    return move
  }
  /** f: { x, y, s } the speaker in the window and px per mm. */
  s.draw = (f, t = 0) => {
    if (!s.ready) return
    paint(canvas, (gl, { w, h, dpr, use }) => {
      if (s.show <= 0) return
      use(prog, { res: [w, h], c: [f.x * dpr, f.y * dpr], strap: [1, 0], unit: UNIT * f.s * dpr, t, dpr, grain: 1.22 * Math.max(1, f.s / 2.25), show: s.show, words: s.words, k, keep: s.keep.map((v) => v * dpr) })
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.bindVertexArray(vao)
      for (const p of [0, 1]) { gl.uniform1f(prog.at('pass'), p); gl.drawArrays(gl.POINTS, 0, count) }
      gl.bindVertexArray(null); gl.disable(gl.BLEND)
    }, { max: 1.6 })
  }
  /** Without the graphics card the same salt lies at rest: drawn once for a size and a choice, in small parts. */
  let turn = 0
  s.still = async (f) => {
    const my = ++turn, dpr = Math.min(1.5, devicePixelRatio || 1), W = Math.round(ctx.width * dpr), H = Math.round(ctx.height * dpr), unit = UNIT * f.s * dpr, o = document.createElement('canvas').getContext('2d'), a0 = s.level <= 0 ? 0 : 0.34 + 0.66 * Math.sqrt(s.level)
    const span = (v, a, b) => { const x = Math.min(1, Math.max(0, (v - a) / (b - a))); return x * x * (3 - 2 * x) }, edge = R0 + LAM * 0.62, bins = 6, [sx, sy] = [1, 0]
    let q = 7; const rnd = () => { q = (q * 16807) % 2147483647; return q / 2147483647 }
    o.canvas.width = W; o.canvas.height = H
    for (let done = 0; done < count; done += 4000) {
      const lots = Array.from({ length: bins }, () => new Path2D()), dark = new Path2D()
      for (let i = 0; i < 4000; i++) {
        let r = R0 * 1.06 + rnd() ** 0.72 * (1.75 - R0); const a = rnd() * 6.2831853, w = rnd(), lot = Math.floor(rnd() * bins), wx = Math.sin(a), wy = Math.cos(a), amp = a0 * (s.round ? 1 : span(-(wx * sx + wy * sy), -0.12, 0.62)) * (1 - span(r, 0.75, 1.75) * 0.4)
        r -= (r - (edge + Math.round((r - edge) / LAM) * LAM)) * amp * (0.94 - 0.1 * w)
        const x = wx * r * unit, y = wy * r * unit, u = ((x * sx + y * sy) / unit) * UNIT, v = ((y * sx - x * sy) / unit) * UNIT
        if (u > 0 && u < 82 && Math.abs(v) < 9.5) continue
        const px = f.x * dpr + x, py = f.y * dpr + y, z = (1.05 + w * w * 1.75) * dpr * Math.max(1, f.s / 2.25)         // grains grow with the rock
        if (px < 0 || py < 0 || px > W || py > H) continue
        if ([0, 4, 8, 12, 16, 20, 24, 28].some((j) => s.keep[j + 2] && Math.abs(px / dpr - s.keep[j]) < s.keep[j + 2] + 14 && Math.abs(py / dpr - s.keep[j + 1]) < s.keep[j + 3] + 14)) continue
        lots[lot].rect(px, py, z, z); dark.rect(px + 0.35 * dpr, py + 0.9 * dpr, z, z)
      }
      o.fillStyle = 'rgb(0 0 0/.5)'; o.fill(dark)
      lots.forEach((l, i) => { o.fillStyle = `rgb(237 242 247/${0.6 + i * 0.08})`; o.fill(l) })
      await ctx.breathe(); if (my !== turn || gone) return
    }
    canvas.width = W; canvas.height = H; canvas.getContext('2d').drawImage(o.canvas, 0, 0); canvas.setAttribute('data-live', '')
  }
  s.free = () => { gone = true; s.ready = false; const gl = glContext(); if (gl && vao) { gl.deleteVertexArray(vao); gl.deleteBuffer(buf) } }
  return s
}
