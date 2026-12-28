// How a frame of a move is read when the window has more points than the frame. Two by two points, as a card does it by itself, takes a third of the fine grain away (24 December, scripts/check/crisp.py: 0.68 of the
// render at the start of Move 3, 0.87 to 0.91 like this). Four by four points with a curve that keeps edges, in five looks instead of sixteen: the card mixes two of them in one look.
// c: how much the curve keeps (0.5 to 0.75). Where the frame has as many points as the window, two by two is exact, and there this is not used.
import { clamp, env, soft } from './env.js'

export const FINE = `float fine(sampler2D y,vec2 p,float c){vec2 n=vec2(textureSize(y,0)),q=p*n-.5,i=floor(q),t=q-i,l=c*t*(t*(2.-t)-1.),r=c*t*t*(t-1.),w=1.-l-r,m=t*(c+t*(3.-2.*c+t*(c-2.))),a=(i-.5)/n,b=(i+.5+m/w)/n,e=(i+2.5)/n;
vec4 k=vec4(w.x*l.y,l.x*w.y,r.x*w.y,w.x*r.y);float s=w.x*w.y;
return (s*textureLod(y,b,0.).r+k.x*textureLod(y,vec2(b.x,a.y),0.).r+k.y*textureLod(y,vec2(a.x,b.y),0.).r+k.z*textureLod(y,vec2(e.x,b.y),0.).r+k.w*textureLod(y,vec2(b.x,e.y),0.).r)/(s+k.x+k.y+k.z+k.w);}
/** f.x: the curve, f.y: how much of it (0: two by two). */
float grain(sampler2D y,vec2 p,vec2 f){float a=textureLod(y,p,0.).r;return f.y>0.?mix(a,fine(y,p,f.x),f.y):a;}`

/** Points of the canvas for each px of the window: all that the screen has, up to 2.3 million (a dense laptop shows no more in motion). A phone keeps to what its frames have. */
export const MOVING = env.phone ? 0.67 : 1          // so much of its points in each direction a phone draws while the picture moves
export const dots = (w, h) => Math.min(Math.max(1, devicePixelRatio), Math.max(1, Math.sqrt(2.3e6 / (w * h))))
/** size: points of the window for each point of the frame, q: place of the move. A little stronger at both ends, where the camera is slow and a still stands beside it. */
export const reading = (size, q) => [0.5 + 0.25 * (1 - soft(clamp(0, 1, (Math.min(q, 1 - q) - 0.05) / 0.12))), env.phone ? 0 : soft(clamp(0, 1, (size - 1) / 0.06))]
