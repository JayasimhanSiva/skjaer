import { env, clamp, mix, span } from '../../../core/env.js'
import { program, texture, release, paint } from '../../../core/gl.js'
import { entry, file } from '../../../core/pictures.js'

const FROM = 0.42, TO = 0.68                                              // where, in the hour, the list becomes the evening
const FS = `#version 300 es
precision highp float;in vec2 v;out vec4 o;uniform vec2 size,at,box;uniform vec4 y,hot;uniform float x,r,pick,grow,edge,soft,px;uniform sampler2D sun,shade;
void main(){vec2 q=vec2(v.x,1.-v.y)*size,u=(q-at)/box;vec3 a=texture(sun,u).rgb,b=texture(shade,u).rgb;
 float d=1e5,disc=0.,h=0.;for(int i=0;i<4;i++){vec2 c=vec2(x,y[i]);float s=length(q-vec2(min(q.x,c.x),c.y))-r;d=min(d,s);disc=max(disc,1.-smoothstep(-px,px,length(q-c)-r));
  h+=hot[i]*(1.-smoothstep(-r*.9,0.,s))*smoothstep(-r*1.2,-r*6.,q.x-c.x);}
 float g=length(q-vec2(min(q.x,x),pick))-r,e=px+grow*.12,m=(1.-smoothstep(-e,e,g-grow+e))*step(.001,grow)*max(disc,smoothstep(-px*9.,-px*3.,d));     // the chosen shadow widens; what lies in shadow already keeps its own drawing
 float w=smoothstep(-soft,soft,q.y-edge);                                    // when the shadow has the rock, the evening comes down behind one level edge, in its own colours
 o=vec4(mix(a,b,m)*(1.-.42*h)*w,w);}`

/** onE(e) is told how far the list has become the evening, 0..1. */
export default function four(ctx, onE = () => {}) {
  const root = ctx.$('.four'), $ = (s) => root.querySelector(s), canvas = $('canvas'), rock = $('.four__rock'), lies = [...root.querySelectorAll('.lie')]
  const urls = [], hot = [0, 0, 0, 0], play = { e: 0, on: false }, o = { signal: ctx.signal }
  let lens = null, come = 0, prog = null, sun = null, shade = null, gone = false, e = -1, k = 0, shown = false

  const draw = () => {
    if (!sun || e >= 1) return
    const g = entry('four'), ar = g.w / g.h, W = ctx.width, H = ctx.height, h = Math.max(H, W / ar), w = h * ar, [fx, fy] = lens ??= ((cs) => [+cs.getPropertyValue('--fx'), +cs.getPropertyValue('--fy')])(getComputedStyle(root)), x0 = (W - w) * fx, y0 = (H - h) * fy
    const spots = Object.values(g.geo.spots), t = clamp(0, 1, e / .92)
    const x = x0 + spots[0][0] * w, r = (g.geo.d * w) / 2, pick = y0 + g.geo.spots[ctx.store.get('finish')][1] * h, blur = H * .07
    // how far the shadow has to go to the last corner. It closes over the whole width first, then the evening follows from above
    const all = Math.hypot(W - x, Math.max(pick, H - pick)) - r
    paint(canvas, (gl, { w: cw, h: ch, dpr, use, quad }) => {
      use(prog, { size: [cw, ch], at: [x0 * dpr, y0 * dpr], box: [w * dpr, h * dpr], x: x * dpr, y: spots.map(([, y]) => (y0 + y * h) * dpr), r: r * dpr, pick: pick * dpr, grow: all * 1.25 * Math.min(1, t / .5) ** 1.25 * dpr, edge: mix(-blur * 1.1, H + blur * 1.1, clamp(0, 1, (t - .36) / .64)) * dpr, soft: blur * dpr, hot, px: 1.5 * dpr, sun, shade })
      quad()
    })
  }
  /** A name answers exactly as long as it can be read: from the moment the rain has cleared its row until its light goes, the chosen one a little longer (style.css, .lie).
   *  Before that only the pointer is kept away. The keyboard may come in from the hour before, and is then taken to where the names can be read (../live.js, focusin). */
  const lock = () => { for (const b of lies) { const off = e > (b.getAttribute('aria-pressed') === 'true' ? .165 : .08), wait = come < (+b.style.getPropertyValue('--row') || .9) + .01 ? 'none' : ''; if (b.inert !== off) b.inert = off; if (b.style.pointerEvents !== wait) b.style.pointerEvents = wait } }
  const show = (n) => {
    n = env.reduced ? Math.round(n) : n
    if (n === e) return
    e = n
    ctx.view.style.setProperty('--e', e.toFixed(4)); onE(e)
    // the edge of the shadow brings the evening. Without the graphics card the evening is uncovered from above behind a hard level edge
    root.classList.toggle('opens', e > 0 && !!sun); rock.style.clipPath = sun || !e ? '' : `inset(${(clamp(0, 1, (e - .2) / .7) * 100).toFixed(2)}% 0 0)`
    root.classList.toggle('past', e >= 1); lock()
    draw()
  }
  const now = () => (play.on ? play.e : span(k, FROM, TO))

  const near = (id) => file(ctx.pic(`evening_${id}`), { now: true }).catch(() => {})
  lies.forEach((b, i) => {
    const id = b.dataset.finish, warm = (v) => { if (sun && !env.reduced) ctx.gsap.to(hot, { [i]: v, duration: .35, ease: 'power2.out', onUpdate: draw }) }
    // the evening picture is on its way as soon as a hand comes near the name
    for (const t of ['pointerenter', 'focus', 'pointerdown']) b.addEventListener(t, () => near(id), { ...o, once: true })
    b.addEventListener('pointerenter', (x) => x.pointerType !== 'touch' && warm(1), o); b.addEventListener('pointerleave', () => warm(0), o)
    b.addEventListener('click', async () => {
      ctx.store.set({ finish: id, panel: 'choose', peek: null })
      await Promise.race([near(id), new Promise((r) => setTimeout(r, 400))])
      if (gone) return
      // the page is at the evening at once; what the eye sees goes the whole way there, in one second
      play.on = !env.reduced; play.e = Math.max(0, e)
      const add = () => ctx.view.querySelector('[data-add]')?.focus({ preventScroll: true })
      ctx.go('colours', { at: .86, focus: false, cut: true, then: () => {
        if (!play.on) { add(); return }
        ctx.gsap.to(play, { e: 1, duration: 1.2, ease: 'sine.inOut', onUpdate: () => show(play.e), onComplete: () => { play.on = false; show(now()); add() }, onInterrupt: () => { play.on = false } })
      } })
    }, o)
  })

  return {
    async load(opts = {}) {
      if (env.reduced) return
      prog = await program('four', FS)
      if (!prog || gone) return
      const get = async (n) => { const u = ctx.pic(n); urls.push(u); return texture(u, { now: opts.now }) }
      const [a, b] = await Promise.all([get('four'), get('four_shade')])
      if (gone) return
      shade = b; sun = b && a; draw()
    },
    size() { lens = null; draw() },
    show() { shown = true; draw() },
    hide() { shown = false },
    progress(p) { k = p.k; come = p.in; const was = e; show(now()); if (was === e) lock(); if (shown && was === e && !canvas.hasAttribute('data-live')) draw() },
    free() { gone = true; ctx.gsap.killTweensOf(play); ctx.gsap.killTweensOf(hot); urls.forEach(release); sun = shade = null },
  }
}
