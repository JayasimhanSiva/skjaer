// The opening picture: several hours of one frame side by side, over one sea. Where they meet can move.
import { program, texture, release, paint, alive } from '../../core/gl.js'
import { join } from '../../core/clock.js'
import { geo } from '../../core/pictures.js'
import { env } from '../../core/env.js'
import { WATER } from '../../core/sea.js'

const FS = `#version 300 es
precision highp float;in vec2 v;out vec4 o;
uniform sampler2D D,N,C,M,H1,H2,H3,H4;uniform vec2 res,img;uniform vec4 e;uniform float t,amp,dawn,grow,sun,full,hor,shore,top,base,fx,fy,ex,ey;
vec2 cover(vec2 u){float r=res.x/res.y,i=img.x/img.y;vec2 s=r>i?vec2(1.,i/r):vec2(r/i,1.);return mix(vec2(ex,ey),vec2(u.x,1.-u.y)*s+(1.-s)*vec2(fx,fy),1./grow);}
vec3 lin(vec3 c){return pow(c,vec3(2.2));}
${WATER}
vec2 dx,dy;
vec3 look(sampler2D s,vec2 q){return lin(textureGrad(s,q,dx,dy).rgb);}
vec3 at(vec2 u,vec2 q){
 if(u.x>=dawn){ // dawn: the sky has the sun first, then it moves down whatever stands there
  float y=mix(top-.1,base+.05,sun),k=1.-smoothstep(y-.03,y+.012,u.y);
  k=mix(1.,k,smoothstep(top-.06,top,u.y));k=mix(k,1.,smoothstep(.98,1.,sun));
  vec3 d=look(D,q);return k<1.?mix(look(N,q),d,k):d;}
 vec3 c=look(C,q);
 return full>0.?mix(c,u.x<e.x?look(H1,q):u.x<e.y?look(H2,q):u.x<e.z?look(H3,q):look(H4,q),full):c;}
void main(){vec2 u=cover(v),p,q;float a=texture(M,u).r*amp,s,l;dx=dFdx(u);dy=dFdy(u);
 vec3 c;
 if(a>0.){vec4 b=abs(u.x-e);float side=mix(smoothstep(0.,.014,min(min(min(b.x,b.y),min(b.z,b.w)),abs(u.x-dawn))),1.,full);
  water(u,a,img.x/img.y,t,hor,shore,side,p,q,s,l);c=mix(at(u,q),at(u,p),s)*l;}else c=at(u,u);
 o=vec4(pow(c,vec3(1./2.2))+(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/255.,1);}`

/** still: the composed picture on screen now. dawn/dark: with and without the sun. mask: the water. hours: the others, left to right. */
export function strips(ctx, canvas, { still, dawn, dark, mask, hours }) {
  const g = geo('dawn'), held = [], s = { sun: 0, edges: [], full: 0, ready: false, step: null }
  let prog, tex = {}, leave, fx = 0.5, fy = 0.62, last = 0, gone = false
  const get = async (url, opts) => { held.push(url); return texture(url, opts) }
  s.size = () => { const cs = getComputedStyle(ctx.view); fx = +cs.getPropertyValue('--fx') || 0.5; fy = +cs.getPropertyValue('--fy') || 0 }
  s.load = async (opts) => {
    if (!alive()) return false
    s.size()
    let D, N, C, M
    ;[prog, D, N, C, M] = await Promise.all([program('strips', FS), get(dawn, opts), get(dark, opts), get(still, opts), get(mask, opts)])
    tex = { D, N, C, M }
    return s.ready = !gone && !!(prog && D && N && C && M)
  }
  /** The whole pictures of the other hours, so that their edges can move. Until then dawn only covers the still. */
  s.widen = async () => {
    const all = []
    for (const u of hours) { if (gone) return; all.push(await get(u)) }
    if (gone || all.some((t) => !t)) return
    all.forEach((t, i) => { tex[`H${i + 1}`] = t })
    s.wide = true
    if (!env.phone) ctx.gsap.to(s, { full: 1, duration: 0.3, ease: 'sine.inOut', onUpdate: () => s.draw() })
  }
  s.draw = (t = last) => {
    if (!s.ready) return
    last = t
    paint(canvas, (gl, { w, h, use, quad }) => {
      use(prog, { ...tex, res: [w, h], img: s.shape ?? [tex.D.w, tex.D.h], e: [...s.edges.slice(0, -1), 9, 9, 9, 9].slice(0, 4), dawn: s.edges.at(-1), grow: s.grow ?? 1, t, amp: ctx.tide * (s.wake ?? 1), sun: s.sun, full: s.full, ...g, fx, fy, ex: s.eye?.[0] ?? .5, ey: s.eye?.[1] ?? .5 })
      quad()
    }, { max: env.phone ? 3 : 2 })
  }
  s.show = () => { if (s.ready) leave ??= join((t, dt) => { if (!ctx.active) return null; const busy = s.step?.(dt); s.draw(t); return busy }, { sea: true }); ctx.kick() }
  s.hide = () => { leave?.(); leave = null }
  s.free = () => { gone = true; s.hide(); ctx.gsap.killTweensOf(s); s.ready = false; held.forEach(release); held.length = 0 }
  return s
}
