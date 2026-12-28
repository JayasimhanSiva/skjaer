// The rock from above, lit by a sun of any height between June and December. Two hands draw the same picture:
// the graphics card, and a plain 2D canvas where there is none.
import { program, texture, release, paint, alive } from '../../core/gl.js'
import { bitmap } from '../../core/pictures.js'
import { env, clamp, soft, tried } from '../../core/env.js'
import { framing, R, HEIGHT, TURN } from './framing.js'
import { plate, mm, sharp } from './files.js'
import sides from './light.json'
import { BAR, CURVE, SELF, rockValue } from './season.js'

const KEYS = Object.keys(sides.l.months), months = () => sides[env.o].months, EL = [51.4, 28, 4.6]
export const shadow = (el) => HEIGHT / Math.tan((el * Math.PI) / 180)
/** The way the shadow falls, clockwise from the right, as measured in the pictures. In upright windows the sun stands elsewhere: it comes from the lower edge, so the shadow has the height to grow into. */
export const axis = () => (sides[env.o].angle * Math.PI) / 180
/** How much of each rendered month is in the light at sun height `el`. */
const share = (el) => { const i = el > EL[1] ? 0 : 1, t = clamp(0, 1, (EL[i] - el) / (EL[i] - EL[i + 1])), w = [0, 0, 0]; w[i] = 1 - t; w[i + 1] = t; return w }
/** The light on the speaker is rendered at more dates than that on the rock: the strap throws a shadow on the body, and it has to move. [height of the sun, name], from June down. */
const DATES = { l: [[44.6, 'aug06'], [39.1, 'aug23'], [34.6, 'sep04'], [31.0, 'sep13']], p: [[44.6, 'aug06'], [39.1, 'aug23'], [34.6, 'sep04'], [31.0, 'sep13']] }
// 7, 20 and 31 October, wide pictures only. Off until ?try=october asks for them
if (tried('october')) DATES.l.push([21.5, 'oct07'], [16.6, 'oct20'], [12.9, 'oct31'])
/** The renders stay as they are. Only the shade of the low winter sun is a little deeper than rendered, so that small words can be read on the lightest lichen in it. */
const DEEP = [1, 1, 0.87]
/** What All round's rock becomes where the speaker keeps the sun off it, for each colour: gain * value ^ curve, as measured in the renders. `flat` is the same for a hand that can only multiply. */
const MID = 0.47, shade = (w) => [0, 1, 2].map((c) => {
  let curve = 0, v = 0
  KEYS.forEach((k, i) => { const m = months()[k], q = m.curve?.[c] ?? 1; curve += w[i] * q; v += w[i] * DEEP[i] * m.gain[c] * MID ** (q - 1) })
  return { curve, flat: v, gain: v * MID ** (1 - curve) }
})
/** How soft the edge of the shadow is, for each mm it is thrown: across it, and how much more along it. The sun is a disc of half a degree. */
const edge = (el) => { const a = (el * Math.PI) / 180; return [0.0058 / Math.cos(a), 1 / Math.tan(a) ** 2] }
/** How bright the lit rock is at a noon sun of `el`, with that much winter light on it. */
export const bright = (el, late) => rockValue(months(), share(el), late)
const ratio = (i) => [0, 1, 2].map((c) => months()[KEYS[i]].mean[c] / months()[KEYS[0]].mean[c])

/** The low sun of winter, laid on by `late` (0..1): at first all rock loses light evenly, so that words can still be read on it, then the picture is multiplied by itself (season.js, SELF), so ridges stay light and warm while hollows and the shadow go deeper and cooler, the speaker keeps
 *  its own light, one still sees rock lying in the shadow (`lift`: that share of the shade as it was), and the light falls off slowly to the upper and the lower edge (`ends`), where the words are. */
const LATE = { cool: [0.86, 0.92, 1], warm: [1.03, 1, 0.96], speaker: 0.86, lift: 0.14, middle: { l: 1.12, p: 1 }, at: 0.47, flat: 0.12, slope: 0.34 }
/** Where the words stand the rock gets more even (season.js, evenAt), softly enough to keep its grain. Under dark words what is darker than `up` comes up (on rock as bright as `at`, and the bounds go down with it), the deepest cracks, below `crack`, a little more;
 *  under light words what is lighter than `down` goes down. The shares: in the header, where it is gone at 22 of 100 of the height, and behind the headline and the months. On phones the words stand well as they are.
 *  In windows lower than 880 px the wordmark stands on the roughest place of the rock in September: there it may be `word`, only at the left. */
const EVEN = { l: { dark: [0.2, 0.2], light: [0.16, 0.12], word: 0.35 }, p: { dark: [0, 0], light: [0, 0], word: 0 }, up: [0.34, 0.8], at: 0.66, crack: 0.42, down: [0.2, 0.6], head: 0.22, low: [0.7, 0.88] }
/** From a picture larger than it is shown the graphics card takes a mix with its half size: no flicker, but a third of the grain is gone. Half a step finer, it is as crisp as the render. Not on phones: they read one size alone. */
const BIAS = [-.65, -.5]      // the near pictures, which have more to spare, and the wide ones
/** The same for the speaker: near it has pixels to spare and would look harder than in All round, far back it would be soft. .6 is how many halvings lie between the two cameras. */
const FINER = (near, s) => -.3 - .3 * clamp(0, 1, Math.log2(near / s) / .6)
/** Over how many mm the shaded rock of the near picture goes over into that of the wide one, at the left: in June as short as at the other edges, because All round shows the near picture alone; as soon as the camera draws back at least 200 px. */
const SEAM = (june, s) => 8 + (clamp(150, 200, 210 / s) - 8) * (1 - june)
const itself = (late) => soft((late - SELF[0]) / (SELF[1] - SELF[0]))
/** The rock is not quite level: the speaker leans by so much, across the picture and down it, as its shadows in June and September show. A leaning ring throws a longer shadow on one side. */
const LEAN = [0.0015, -0.0132]
const list3 = (v) => `vec3(${v.map((x) => x.toFixed(3)).join()})`

const FS = `#version 300 es
precision highp float;in vec2 v;out vec4 o;
uniform vec2 size,dir,soft;uniform vec3 view,w,gain,curve,r1,r2;uniform vec4 cl,wd,sd,fb;uniform float L,sun,has1,has2,hasw,body,own,late,self,middle;uniform vec2 ends;uniform vec4 even;uniform float word,seam,step_;uniform vec3 bias;
uniform sampler2D shade,shadew,m0,m1,m2,fa,fb_;
const vec2 LEAN=vec2(${LEAN.map((v) => (v / HEIGHT).toFixed(7)).join()});
const vec2 turn[${TURN.length}]=vec2[](${TURN.map(([r, h]) => `vec2(${r.toFixed(2)},${(h / HEIGHT).toFixed(4)})`).join()});
vec2 fold(vec2 u){return 1.-abs(mod(u,2.)-1.);}
vec3 deep(vec3 c){return c*(1.-${CURVE}*late*(1.-mix(vec3(${BAR}),mix(vec3(dot(c,vec3(.2126,.7152,.0722))),c,.6),self)));}
void main(){vec2 p=(vec2(v.x,1.-v.y)*size-view.yz)/view.x;                    // mm from the speaker
 vec2 uc=(p-cl.xy)/cl.zw,uw=(p-wd.xy)/wd.zw,e=min(uc,1.-uc)*cl.zw;float in_=smoothstep(1.,9.,min(e.x,e.y));
 vec3 near0=texture(m0,fold(uc),bias.x).rgb,a=texture(m1,uw,bias.y).rgb,b=texture(m2,uw,bias.y).rgb;a=has1>.5?a:near0*r1;b=has2>.5?b:near0*r2;
 near0=mix(has1>.5?min(a/r1,vec3(1.)):near0,near0,in_);vec3 rock=near0*w.x+a*w.y+b*w.z;
 vec3 s=texture(shade,fold(uc),bias.x).rgb;if(hasw>.5)s=mix(texture(shadew,(p-sd.xy)/sd.zw,bias.y).rgb,s,min(in_,smoothstep(1.,1.+seam,uc.x*cl.z)));   // where the shadow leaves the near picture, the wide one takes over slowly
 float d=1e5,thrown=0.,al=0.;for(int i=0;i<${TURN.length};i++){float t=clamp(dot(p,dir),0.,L*turn[i].y),n,c;vec2 k=p-dir*t;n=max(length(k),.01);c=dot(k,dir)/n;float e=n-turn[i].x*(1.+L*c*dot(LEAN,k)/n);if(e<d){d=e;thrown=t;al=c;}}   // the shadow of a body turned on a lathe: its rings, each thrown as far as it stands high
 float q=max(.75/view.x,thrown*soft.x*sqrt(1.+al*al*soft.y)),lit=1.-body*(1.-smoothstep(-q,q,d+.08*q));      // the sun is a disc: the edge softens with distance
 vec3 dim=pow(max(s,vec3(.001)),curve)*gain,sh=dim*mix(vec3(1.),${list3(LATE.cool)},late),low=mix(deep(sh),dim,${LATE.lift}*late),hi=deep(rock*mix(vec3(1.),${list3(LATE.warm)},late)),c=sqrt(mix(low*low,hi*hi,lit));      // half the sun is more than half the brightness of a picture, so the light is mixed, not the numbers
 vec2 g=(p-fb.xy)/fb.zw;if(all(greaterThan(g,vec2(0.)))&&all(lessThan(g,vec2(1.)))){vec4 k=mix(texture(fa,g,bias.z),texture(fb_,g,bias.z),step_);c=c*(1.-k.a*body)+k.rgb*mix(1.,${LATE.speaker},late)*body;}
 float y=1.-v.y;c*=mix(1.,mix(middle,y<${LATE.at}?ends.x:ends.y,smoothstep(0.,1.,(abs(y-${LATE.at})-${LATE.flat})/${LATE.slope})),late);
 float l=dot(c,vec3(.2126,.7152,.0722)),k=even.x>0.?(1.-smoothstep(${EVEN.up.map((x) => x.toFixed(2)).join('*even.w,')}*even.w,l))*clamp(${EVEN.crack}*even.w/max(l,.01),1.,2.):-smoothstep(${EVEN.down.map((x) => x.toFixed(2)).join()},l);
 c*=1.+abs(even.x)*k*((1.-smoothstep(0.,${EVEN.head.toFixed(2)},y))*(even.x>0.?mix(word,even.y,smoothstep(.12,.35,v.x)):even.y)+smoothstep(${EVEN.low.map((x) => x.toFixed(2)).join()},y)*even.z);
 float far=dot(p,-dir)*.001+.035*sin(p.y*.011+p.x*.004)+.022*sin(p.x*.017-p.y*.021),z=mix(.84,-1.06,sun),m=sun>=1.?1.:smoothstep(z-.5,z+.5,far)*step(.001,sun);   // the edge of the cloud
 o=mix(vec4(c*m,m),vec4(mix(s,c,m),1.),own);}`

/** The program of this hour, built long before somebody comes: its first use waits for a rest of the hand, up to 2.5 s (core/gl.js), and that time must not be lost on the way in. Only after wake(). */
export const warm = () => program('year', FS)

export function makeLight(ctx) {
  const o = env.o, urls = {}, tex = {}, pics = {}
  let prog = null, flat = false, gone = false, full = false
  const near = () => framing(ctx.width, ctx.height, 0, ctx.bar).s, far = () => framing(ctx.width, ctx.height, 1, ctx.bar).s
  const list = [['shade', 'round', near],   // All round is this rock without the sun, so its picture is the shade
     ['m0', `year_${KEYS[0]}`, near], ['f0', `field_${KEYS[0]}`, near], ['f1', `field_${KEYS[1]}`, near], ['f2', `field_${KEYS[2]}`, near],
    ...DATES[o].map(([, n]) => ['f_' + n, `field_${n}`, near]),
    ['m2', `year_${KEYS[2]}`, far], ['m1', `year_${KEYS[1]}`, far], ...(o === 'l' ? [['shadew', 'year_shade_all', far]] : [])]
  const NEED = 5
  const days = [[EL[0], 'f0'], ...DATES[o].map(([h, n]) => [h, 'f_' + n]), [EL[1], 'f1'], [EL[2], 'f2']].sort((a, b) => b[0] - a[0])
  /** The two dates beside the sun height `el`, of those that are there, and how far it is from the first to the second. */
  const beside = (el, there) => { const d = days.filter(([, k]) => there[k]); let i = 0; while (i < d.length - 2 && el < d[i + 1][0]) i++; return [d[i][1], d[i + 1][1], clamp(0, 1, (d[i][0] - el) / (d[i][0] - d[i + 1][0]))] }

  const self = {
    get ready() { return full && !gone },
    /** The wide pictures are there: only then may the camera draw back. */
    get wide() { return flat ? !!(pics.m1 && pics.m2) : !!(tex.m1 && tex.m2 && (o === 'p' || tex.shadew)) },
    async load(now, changed) {
      flat = !alive()
      // half: with its half sizes. When the camera is far back the near pictures have twice the pixels shown, and read from one size alone their grain would flicker
      const fetch_ = async (url, half = o === 'l') => { const got = await (flat ? bitmap(url, { now }) : texture(url, { now, mip: half })); if (!gone) return got; if (flat) got.close(); else release(url); return null }      // the hour was left meanwhile: given back
      const one = async ([k, name, s]) => { const got = await fetch_(urls[k] = plate(name, s())); if (!gone) (flat ? pics : tex)[k] = got }
      // the pictures come beside the program, not after it
      await Promise.all([!flat && warm().then((p) => { prog = p }), ...list.slice(0, NEED).map(one)])
      if (gone) return
      full = flat ? !!pics.m0 : !!(prog && tex.m0)
      changed()
      for (const j of list.slice(NEED)) { if (gone) return; await one(j); changed() }   // the wide plates are wanted later, one at a time
    },
    /** sun: 0..1, how far it has come out. el: its height in degrees. body: how much of the speaker and its shadow is there. */
    draw(canvas, { sun, el, z, body = 1, own = false, late = 0, ends = [1, 1], even = 0 }) {
      if (!self.ready) return false
      const w = share(el), by = beside(el, flat ? pics : tex), L = shadow(el), g = shade(w), a = axis(), dir = [Math.cos(a), Math.sin(a)], box = [mm(`field_${KEYS[0]}`), mm('round'), mm(`year_${KEYS[1]}`), o === 'l' ? mm('year_shade_all') : [0, 0, 1, 1]]
      if (flat) return plain(canvas, { sun, z, w, by, L, g: g.map((v) => v.flat), a, dir, box, body, own, late, ends, even })
      return paint(canvas, (gl, { w: W, h: H, dpr, use, quad }) => {
        const f = framing(W / dpr, H / dpr, z, ctx.bar), t = (k) => tex[k] ?? tex.m0
        use(prog, { size: [W, H], view: [f.s * dpr, f.x * dpr, f.y * dpr], dir, w, gain: g.map((v) => v.gain), curve: g.map((v) => v.curve), soft: edge(el), r1: ratio(1), r2: ratio(2), cl: box[1], wd: box[2], sd: box[3], fb: box[0], L, sun, body, late, self: itself(late), middle: LATE.middle[o], ends, even: [even, ...EVEN[o][even > 0 ? 'dark' : 'light'], bright(el, late) / EVEN.at], seam: SEAM(w[0], f.s), bias: o === 'l' ? [...BIAS, FINER(near(), f.s)] : [0, 0, 0], word: H / dpr < 880 ? EVEN[o].word : EVEN[o].dark[0], own: +own, has1: +!!tex.m1, has2: +!!tex.m2, hasw: +!!tex.shadew,
          shade: tex.shade, shadew: t('shadew'), m0: tex.m0, m1: t('m1'), m2: t('m2'), fa: tex[by[0]], fb_: tex[by[1]], step_: by[2] })
        quad()
      }, { max: sharp() })
    },
    free() { gone = true; for (const k in tex) release(urls[k]); for (const k in pics) pics[k].close() },
  }
  let sheet = null, lit = null
  function plain(canvas, { sun, z, w, by, L, g, a, dir, box, body, own, late, ends, even }) {
    const W = ctx.width, H = ctx.height, d = Math.min(devicePixelRatio, 1.5), f = framing(W, H, z, ctx.bar), out = canvas.getContext('2d'); let c = out
    canvas.width = Math.round(W * d); canvas.height = Math.round(H * d)
    sheet ??= document.createElement('canvas'); lit ??= document.createElement('canvas'); sheet.width = canvas.width; sheet.height = canvas.height
    const put = (x, im, [x0, y0, bw, bh], alpha = 1) => { if (!im) return; x.globalAlpha = alpha; x.drawImage(im, f.x + x0 * f.s, f.y + y0 * f.s, bw * f.s, bh * f.s); x.globalAlpha = 1 }
    const s = sheet.getContext('2d'); s.setTransform(d, 0, 0, d, 0, 0); s.globalCompositeOperation = 'source-over'
    put(s, pics.shadew, box[3]); put(s, pics.shade, box[1])
    if (own) { c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.drawImage(sheet, 0, 0) }
    s.globalCompositeOperation = 'multiply'; s.fillStyle = `rgb(${g.map((v, i) => Math.round(v * 255 * (1 - late * (1 - LATE.cool[i]))))})`; s.fillRect(0, 0, W, H)
    c = lit.getContext('2d'); lit.width = canvas.width; lit.height = canvas.height
    c.setTransform(d, 0, 0, d, 0, 0); c.globalAlpha = 1
    const wide = w[0] < 1 && [pics.m1, pics.m2]
    if (wide) { put(c, pics.m1 ?? pics.m0, pics.m1 ? box[2] : box[1]); put(c, pics.m2, box[2], w[2] / Math.max(.001, w[1] + w[2])) }
    put(c, pics.m0, box[1], w[0])
    const shadowed = (alpha) => { c.save(); c.beginPath(); for (const [r, h] of TURN) { const l = L * h / HEIGHT * f.s, q = r * f.s; c.moveTo(f.x + Math.cos(a + Math.PI / 2) * q, f.y + Math.sin(a + Math.PI / 2) * q); c.arc(f.x, f.y, q, a + Math.PI / 2, a - Math.PI / 2); c.arc(f.x + dir[0] * l, f.y + dir[1] * l, q, a - Math.PI / 2, a + Math.PI / 2); c.closePath() } c.clip(); c.globalAlpha = alpha; c.drawImage(sheet, 0, 0, W, H); c.restore() }
    shadowed(body)
    if (late) { c.globalCompositeOperation = 'multiply'; const q = itself(late); c.globalAlpha = CURVE * late * q; c.drawImage(lit, 0, 0, W, H); c.globalCompositeOperation = 'source-over'; c.globalAlpha = CURVE * late * (1 - q) * (1 - BAR); c.fillStyle = '#000'; c.fillRect(0, 0, W, H); c.globalAlpha = 1; shadowed(LATE.lift * late * body) }
    put(c, pics[by[0]], box[0], body); put(c, pics[by[1]], box[0], body * by[2])
    if (late) { const fall = c.createLinearGradient(0, 0, 0, H); for (const [y, v] of [[0, 1 - ends[0]], [.16, .6 * (1 - ends[0])], [.35, 0], [.59, 0], [.76, .5 * (1 - ends[1])], [.93, 1 - ends[1]]]) fall.addColorStop(y, `rgb(0 0 0/${(v * late).toFixed(3)})`); c.fillStyle = fall; c.fillRect(0, 0, W, H) }
    const [top, foot] = EVEN[o][even > 0 ? 'dark' : 'light']
    if (even && top) { const e = c.createLinearGradient(0, 0, 0, H), n = even > 0 ? 200 : 0, h = Math.abs(even) / 2; for (const [y, v] of [[0, top], [EVEN.head, 0], [EVEN.low[0], 0], [EVEN.low[1], foot]]) e.addColorStop(y, `rgb(${n} ${n} ${n}/${(v * h).toFixed(3)})`); c.fillStyle = e; c.fillRect(0, 0, W, H) }      // this hand cannot see how light a place is: half as much, for all of it
    out.setTransform(1, 0, 0, 1, 0, 0); out.globalAlpha = sun; out.drawImage(lit, 0, 0); out.globalAlpha = 1
    canvas.setAttribute('data-live', '')
    return true
  }
  return self
}
