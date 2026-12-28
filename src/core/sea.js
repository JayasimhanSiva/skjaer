// A photograph whose sea moves, and which can change into the same frame in another light or finish. Every scene with the fixed camera uses this one shader.
import { program, texture, release, paint, alive } from './gl.js'
import { join } from './clock.js'
import { geo } from './pictures.js'
import { env } from './env.js'

/**
 * The movement of the water, for every shader that has a sea. The waves of the photograph itself travel towards the shore, slowly far out and faster near: two copies of the
 * picture, half a period apart, each one shown while it is in the middle of its way and changed over unseen. On top a small sideways stir, and a little light that runs over the slopes.
 * a: how much this point may move. The mask says 1 on open water and falls softly to 0 at rock and speaker, over more than the sea ever moves (scripts/pictures/compose.py, seas),
 * so moving and still never meet at an edge, and nothing that stands still is drawn into the water.
 * Gives the two places to look at (p, q), the share of the first (e), and the light (l).
 */
export const WATER = `void water(vec2 u,float a,float r,float t,float hor,float shore,float side,out vec2 p,out vec2 q,out float e,out float l){
 float d=clamp((u.y-hor)/(shore-hor),0.,1.),z=1./(d+.045),x=(u.x-.5)*z*r,k=smoothstep(.02,.9,d)*(.35+d);
 float w=sin(z*5.+t*1.1+sin(x*1.3+t*.35)*1.4)+.6*sin(z*9.3+x*2.1+t*1.7)+.45*sin(z*14.-x*3.7+t*2.2);
 float s=sin(x*4.1+z*3.+t*.9)+.5*sin(x*9.+z*6.-t*1.5);
 float n=fract(t*.21+.5+.5*sin(x*1.7+sin(z*2.3)*1.3)*sin(z*3.1+x*.9)),m=fract(n+.5),g=.08*(shore-hor)*pow(d+.045,1.6);
 side*=smoothstep(0.,.01,min(u.x,1.-u.x));
 vec2 f=vec2(s*.0011*side,w*.005*(shore-hor))*k,h=vec2(.25*side,-1.)*g;
 p=u+(f+h*(n-.5))*a;q=u+(f+h*(m-.5))*a;e=1.-abs(2.*n-1.);l=1.+.04*w*smoothstep(.05,.45,d)*a;}`

// dx, dy: the sharpness of the picture itself, not that of the moved one
const FS = `#version 300 es
precision highp float;in vec2 v;out vec4 o;
uniform sampler2D A,B,M;uniform vec2 res,img;uniform float t,mixed,hor,shore,fx,fy,amp,over;uniform vec3 near;
vec2 cover(vec2 u){float r=res.x/res.y,i=img.x/img.y;vec2 s=(r>i?vec2(1.,i/r):vec2(r/i,1.))/over;return (vec2(u.x,1.-u.y)-near.xy)/near.z*s+(1.-s)*vec2(fx,fy);}
vec3 lin(vec3 c){return pow(c,vec3(2.2));}
${WATER}
vec2 dx,dy;
vec3 at(vec2 q){vec3 a=lin(textureGrad(A,q,dx,dy).rgb);return mixed<1.?mix(lin(textureGrad(B,q,dx,dy).rgb),a,mixed):a;}
void main(){vec2 u=cover(v),p,q;float a=texture(M,u).r*amp,e,l;dx=dFdx(u);dy=dFdy(u);
 vec3 c;
 if(a>0.){water(u,a,img.x/img.y,t,hor,shore,1.,p,q,e,l);c=mix(at(q),at(p),e)*l;}else c=at(u);
 o=vec4(pow(c,vec3(1./2.2))+(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/255.,1);}`

/** The program alone, long before its first picture (day.js, rouse). Only after wake(). */
export const warm = () => program('sea', FS)
/**
 * a: the picture. mask: how much the water may move at each point. where: name in the table whose geometry is used.
 */
export function sea(ctx, canvas, { a, mask, where }) {
  const g = { hor: 0.3, shore: 0.7, ...geo(where) }, held = new Map()
  // seen: optional, () => false while something lies over the whole picture; then nothing is drawn
  // near: [x, y, zoom], how the picture is moved and enlarged in shares of the window
  // over: how much larger the picture lies than it would only to cover the window (Inside in a short phone window, place.js). Without it the sea was drawn smaller than the cut speaker over it, and the edge of the rock jumped beside it (26 December, 390x664)
  const s = { near: [0, 0, 1], over: 1, mixed: 1, busy: false, ready: false, showing: a }
  let prog, A, B, M, leave, fx = 0.5, fy = 0.62, last = 0, run = null
  const get = async (url, opts) => { held.set(url, (held.get(url) ?? 0) + 1); return texture(url, opts) }
  const give = (url) => { const n = held.get(url); if (!n) return; n > 1 ? held.set(url, n - 1) : held.delete(url); release(url) }

  s.size = () => { const cs = getComputedStyle(ctx.view); fx = +cs.getPropertyValue('--fx') || 0.5; fy = +cs.getPropertyValue('--fy') || 0 }
  s.load = async (opts) => {
    if (!alive()) return false
    s.size()
    ;[prog, A, M] = await Promise.all([warm(), get(a, opts), get(mask, opts)])
    B = A
    s.ready = !!(prog && A && B && M)
    return s.ready
  }
  s.draw = (t = last) => {
    if (!s.ready) return
    last = t
    paint(canvas, (gl, { w, h, use, quad }) => {
      use(prog, { A, B, M, res: [w, h], img: [A.w, A.h], t, near: s.near, mixed: s.mixed, amp: env.reduced ? 0 : ctx.tide, hor: g.hor, shore: g.shore, fx, fy, over: s.over })
      quad()
    })
  }
  s.show = () => { if (env.reduced || !s.ready) return s.draw(0); leave ??= join((t) => { if (!ctx.active || s.seen?.() === false) return null; s.draw(t); return s.busy }, { sea: true }); ctx.kick() }
  s.hide = () => { leave?.(); leave = null }
  /** The same frame in another light or finish. A dissolve that is still running is finished first, quickly; the last wish wins. */
  s.to = async (url, seconds = 0.32) => {
    s.want = url
    if (!s.ready || s.showing === url) return
    const next = await get(url, { now: true })
    if (run) { run.timeScale(4); await run }
    if (s.want !== url || !next || !s.ready || s.showing === url) return give(url)
    const old = s.showing
    B = A; A = next; s.mixed = 0; s.busy = true; ctx.kick()
    if (env.reduced) { s.mixed = 1; s.draw(0) } else { run = ctx.gsap.to(s, { mixed: 1, duration: seconds, ease: 'sine.inOut' }); await run; run = null }
    s.busy = false; s.showing = url; B = A; give(old)
    ctx.kick()
  }
  s.free = () => { s.hide(); run?.kill(); s.ready = false; for (const [u, n] of held) for (let i = 0; i < n; i++) release(u); held.clear() }
  return s
}
