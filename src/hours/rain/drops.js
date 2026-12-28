// Drops on a loudspeaker. Every drop is a real one from the picture. When the shell moves, a drop draws itself together into a ball, leaves the metal for a moment, falls back and trembles;
// the ones near the note first, the small ones higher. Without a note the picture is exactly the photograph, so the camera can take it over.
import { program, texture, release, paint, alive } from '../../core/gl.js'
import { env } from '../../core/env.js'

/** What of the picture stays in the window. */
export const FOCUS = { l: [0.62, 0.6], p: [0.7, 0.6] }
/** How long the drops need to come to rest, in seconds. */
export const LASTS = 1.9
// v runs from the top left in here
const VS = `#version 300 es
layout(location=0) in vec2 p;out vec2 v;void main(){v=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0,1);}`
// where the drop has left the metal lies its shadow, but only where there was water: the ground it owns is a little wider, and its rim would show as a ring
// M says for every point to which drop it belongs: the way to its middle (rg) and a number of its own (b), 0 on bare metal
const FS = `#version 300 es
precision highp float;in vec2 v;out vec4 o;uniform sampler2D W,D,M;uniform vec2 res,size,foc;uniform float t,calm;uniform vec4 H0,H1,H2,H3;
vec4 own(vec2 P){return texelFetch(M,ivec2(clamp(P,vec2(0.),size-1.)),0);}
float hop(vec4 h,vec2 q,float n){float a=t-h.z-distance(q,h.xy)/size.y*.42;return a>0.&&h.w>0.?h.w*exp(-3.4*a)*abs(sin(a*(9.+5.*n))):0.;}
void main(){float r=res.x/res.y,i=size.x/size.y;vec2 k=r>i?vec2(1.,i/r):vec2(r/i,1.),P=(v*k+(1.-k)*foc)*size;
 vec3 c=textureLod(W,P/size,0.).rgb;vec4 m=own(P);
 if(calm>0.&&m.b>0.){vec2 q=P+floor(m.rg*255.+.5)-128.;float n=fract(m.b*37.),j=(hop(H0,q,n)+hop(H1,q,n)+hop(H2,q,n)+hop(H3,q,n))*calm*(.7+.5*n);
  if(j>.003){j=min(j,1.);vec2 s=q+(P-q)/vec2(1.-.40*j,1.-.30*j)+vec2(0.,j*3.);vec4 z=own(s);
   vec3 d=textureLod(D,P/size,0.).rgb,e=abs(d-c);float wet=smoothstep(.015,.09,max(e.r,max(e.g,e.b)));vec3 dry=mix(c,d,max(wet,smoothstep(0.,.35,j)))*(1.-.30*j*wet);
   c=abs(z.b-m.b)<.002?textureLod(W,s/size,0.).rgb*(1.+.22*j):dry;}}
 c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/255.;o=vec4(c,1.);}`

export const warm = () => program('rain', FS, VS)
export function drops(ctx, canvas) {
  const o = env.o, held = [], hits = [], s = { ready: false, moving: false }
  let prog, t, was = '', gone = false
  const get = (name, opts, u = ctx.pic(name)) => { held.push(u); return texture(u, opts) }
  s.load = async (opts) => {
    if (!alive()) return false
    const [p, W, D, M] = await Promise.all([warm(), get('rain_wet', opts), get('rain_dry', opts), get('rain_map', opts)])
    prog = p; t = { W, D, M }
    return s.ready = !gone && !!(p && W && D && M)
  }
  /** A note at x, y in shares of the picture. The four last ones are heard. */
  s.hit = (x, y, at, force) => { hits.unshift([x * t.M.w, y * t.M.h, at, force]); hits.length = Math.min(4, hits.length); s.moving = true }
  s.draw = (now) => {
    if (!s.ready) return
    s.moving = hits.some((h) => now - h[2] < LASTS); if (!s.moving) hits.length = 0
    const calm = s.moving ? ctx.tide : 0, key = [ctx.width, ctx.height, calm && now].join()
    if (key === was) return
    was = key
    const H = (i) => hits[i] ?? [0, 0, 0, 0]
    paint(canvas, (gl, { w, h, use, quad }) => { use(prog, { ...t, res: [w, h], size: [t.M.w, t.M.h], foc: FOCUS[o], t: now, calm, H0: H(0), H1: H(1), H2: H(2), H3: H(3) }); quad() }, { max: 1.5 })
  }
  s.free = () => { gone = true; s.ready = false; held.forEach(release); held.length = 0 }
  return s
}
