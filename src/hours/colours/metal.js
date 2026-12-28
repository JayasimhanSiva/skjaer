// Up to four pictures of one camera, mixed as light mixes: each with its share, in linear light, the whole picture at once. The water of all of them lies in the same place and moves alike.
import { program, texture, release, paint, alive } from '../../core/gl.js'
import { join } from '../../core/clock.js'
import { WATER } from '../../core/sea.js'
import { env, soft, tried } from '../../core/env.js'
import { W, H } from './frame.js'
import { EDGE, NEAR, WINDOW, gain } from './near.js'

// win: with the sharp windows. E to I: the window of each picture, nw: how much of it, nr: where it lies (near.js)
const FS = (win) => `#version 300 es
precision highp float;in vec2 v;out vec4 o;               // u.y>1: under the still, only behind the address bar of a phone (frame.js, far)
uniform sampler2D A,B,C,D,M${win ? ',E,F,G,I' : ''};uniform vec4 view,cut,wt${win ? ',nr,nw' : ''};uniform float t,amp,dim;
${WATER}
vec2 dx,dy;
vec3 g(sampler2D s,vec2 q,vec4 r){return pow(textureGrad(s,(q-r.xy)/r.zw,dx/r.zw,dy/r.zw).rgb,vec3(2.2));}
${win ? `vec3 two(sampler2D s,sampler2D n,vec2 q,float k){vec3 c=g(s,q,cut);return k>0.?mix(c,g(n,q,nr),k):c;}
vec3 at(vec2 q){vec3 c=vec3(0.);vec2 d=min(q-nr.xy,nr.xy+nr.zw-q)*vec2(${W}.,${H}.)/${EDGE}.;vec4 e=nw*smoothstep(0.,1.,min(d.x,d.y));
 if(wt.x>0.)c+=two(A,E,q,e.x)*wt.x;if(wt.y>0.)c+=two(B,F,q,e.y)*wt.y;if(wt.z>0.)c+=two(C,G,q,e.z)*wt.z;if(wt.w>0.)c+=two(D,I,q,e.w)*wt.w;return c;}`
: `vec3 at(vec2 q){vec3 c=vec3(0.);
 if(wt.x>0.)c+=g(A,q,cut)*wt.x;if(wt.y>0.)c+=g(B,q,cut)*wt.y;if(wt.z>0.)c+=g(C,q,cut)*wt.z;if(wt.w>0.)c+=g(D,q,cut)*wt.w;return c;}`}
void main(){vec2 u=view.xy+vec2(v.x,1.-v.y)*view.zw,p,q;float a=texture(M,u).r*amp,e,l;u.y=u.y>1.?2.-u.y:u.y;dx=dFdx(u)*.7;dy=dFdy(u)*.7;
 vec3 c;
 if(a>0.){water(u,a,${(W / H).toFixed(5)},t,.1865,.545,1.,p,q,e,l);c=mix(at(q),at(p),e)*l;}else c=at(u);
 c=pow(c,vec3(1./2.2));
 if(dim>0.){float k=smoothstep(.548,.645,u.y+.012*sin(u.x*23.)+.006*sin(u.x*61.+1.))*(1.-smoothstep(.35,.535,u.x+.1*(u.y-.8)))*dim;   // the near rock on the left goes into lower light under the words of the order
  c=mix(c,c*(.1+.9*(.6*c+.4*dot(c,vec3(.2126,.7152,.0722))))*vec3(1.,.98,.96)*.86,k);}
 o=vec4(c+(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/255.,1);}`
const SOFT = 0.6               // seconds a window needs that comes while somebody looks
const share = ([x, y, w, h]) => [x / W, y / H, w / W, h / H]

let windows = false            // does the shader with the windows stand?
const old = (s) => s.replace(',nr,nw;', ',nr,nw;      // E to I: '), told = (e) => (console.warn(e), null)
/** A shader that does not compile never leaves anybody without the metal: without the windows it is the one before, without that one the photograph stays (live.js, flat). */
export const warm = async () => {
  if (WINDOW) { const p = await program('metal_near', tried('nearbad') || tried('nearnone') ? old(FS(true)) : FS(true)).catch(told); if (p) { windows = true; return p } }
  return program('metal', tried('nearnone') ? 'broken' : FS(false)).catch(told)
}
/** a: the hour's own picture, cut: which piece of the still it and the others show, mask: how much the water may move. */
export function metal(ctx, canvas, { a, mask, cut }) {
  const own = [], F = [null, null, null], N = [null, null, null, null], shown = [0, 0, 0, 0], s = { ready: false, view: null, wt: [1, 0, 0, 0], dim: 0, step: null }
  let prog, A, M, leave, last = 0
  const get = (u, o) => { own.push(u); return texture(u, o) }
  s.load = async (opts) => {
    if (!alive()) return false
    // smaller copies of itself, so that the holes do not sparkle when the camera draws back
    ;[prog, A, M] = await Promise.all([warm(), get(a, { ...opts, mip: true }), get(mask, opts)])
    return (s.ready = !!(prog && A && M))
  }
  /** Another picture, number 1 to 3. While it is not there its share shows the hour's own. */
  s.add = async (i, url, opts) => { const x = await get(url, { ...opts, mip: true }); if (own.length) F[i - 1] = x; return !!x }
  /** The sharp window of picture i, 0 the hour's own. Nobody sees it come: at once when the hour is not on the screen or this picture has no share, otherwise in SOFT seconds. */
  s.near = async (i, url, opts) => { if (!windows || N[i]) return; const x = await get(url, opts); if (own.length && x) { shown[i] = leave && s.wt[i] ? 0 : 1; N[i] = x; if (import.meta.env.VITE_DAY) (window.__near ??= []).push([i, performance.now(), shown[i]]); if (leave) ctx.kick(); else s.draw() } }
  const clear = (dt) => { let busy = false; N.forEach((n, i) => { if (n && shown[i] < 1) { shown[i] = s.wt[i] ? Math.min(1, shown[i] + dt / SOFT) : 1; busy ||= shown[i] < 1 } }); return busy }
  s.draw = (t = last) => {
    if (!s.ready || !s.view) return
    last = t
    const wt = [...s.wt]; F.forEach((f, i) => { if (!f) { wt[0] += wt[i + 1]; wt[i + 1] = 0 } })
    paint(canvas, (gl, { use, quad, w }) => {
      use(prog, { A, M, B: F[0] ?? A, C: F[1] ?? A, D: F[2] ?? A, view: share(s.view), cut: share(cut), wt, t, dim: s.dim, amp: env.reduced ? 0 : ctx.tide ?? 1, ...(windows ? { E: N[0] ?? A, F: N[1] ?? A, G: N[2] ?? A, I: N[3] ?? A, nr: share(NEAR), nw: wt.map((x, i) => (N[i] && x ? gain(w / s.view[2]) * soft(shown[i]) : 0)) } : {}) })
      quad()
    })
  }
  s.show = () => { if (env.reduced || !s.ready) return s.draw(0); leave ??= join((t, dt) => { if (!ctx.active) return null; const busy = s.step?.(dt), coming = clear(dt); s.draw(t); return busy || coming }, { sea: true }); ctx.kick() }
  s.hide = () => { leave?.(); leave = null }
  s.free = () => { s.hide(); s.ready = false; F.fill(null); N.fill(null); shown.fill(0); own.forEach(release); own.length = 0 }
  return s
}
