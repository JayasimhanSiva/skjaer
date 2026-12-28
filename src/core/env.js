// What kind of window this is. Safe to import while prerendering (no window there).
const has = typeof window !== 'undefined'
const mq = (q) => (has ? matchMedia(q) : { matches: false, addEventListener() {} })

export const PHONE = '(max-width: 760px) and (max-aspect-ratio: 1/1)'
const touch = mq('(pointer: coarse)'), root = has ? document.documentElement : null

/** The shape of the window, as index.html has fixed it: with the address bar of a phone, and new only when the width changes. */
const shape = has ? window.shape : null
let seen = -1, phone = false, upright = false
const look = () => { if (shape && seen !== shape.n) { seen = shape.n; phone = shape.is(PHONE); upright = shape.is('(max-aspect-ratio: 1/1)') } }

export const env = {
  get phone() { look(); return phone },             // the upright pictures and the phone layout are in use
  get upright() { look(); return upright },
  /** The low window of a phone and the high one, without its address bar. On a computer both are the window. */
  get low() { return shape?.h ?? 1 },
  get high() { return shape?.high ?? 1 },
  get reduced() { return has && root.dataset.motion !== 'full' },      // finished stills, nothing travels. index.html sets it, core/motion.js changes it: also in the middle of a visit, so ask each time
  get coarse() { return touch.matches },
  get o() { look(); return phone ? 'p' : 'l' },     // picture orientation
  get saveData() { return has && !!navigator.connection?.saveData },
}
/** The width of the page without its scroll bar, as 100% in the styles and var(--page,100vw). Never innerWidth for a place: it counts the bar, and two layers of one picture then lie apart (25 December, Inside to Rain). */
export const wide = () => shape?.wide ?? (has ? innerWidth : 1)
export const onPhoneChange = (f) => { let was = env.phone; addEventListener('resize', () => { if (env.phone !== was) { was = env.phone; f({ matches: was }) } }) }

/** Trials of the second build, for comparing: ?try=prog,crown,later,cap,order,year,place,bide,evens. Without it everything is as it was. What does not prove itself goes out again. */
const TRIES = import.meta.env?.VITE_DAY && has ? (/[?&]try=([a-z0-9,]+)/.exec(location.search)?.[1] ?? '').split(',') : []
/** What has proved itself (turns 252, 254; all6: three clean passes on the slow line, 26 December) and is on in every build. For comparing: ?try=old without all three, ?try=nocurve, nobox, noprint without one. The same rule stands in index.html and in hours/dawn/opening.js, which run before this. */
const BASE = TRIES.includes('old') ? [] : ['curve', 'box', 'print', 'menu', 'all6', 'kept', 'upload'].filter((k) => !TRIES.includes('no' + k) && !(k === 'kept' && TRIES.includes('granitebag')))      // kept: at the order and in the bag the finish stands that the words name (turns 400, 402). ?try=granitebag: Granite always, as before
export const tried = (k) => TRIES.includes(k) || BASE.includes(k)

/** Measuring builds only, ?dusk=0.7: how many windows the light takes from Rain to the evening before Move 5 sets off, 0.5 to 0.8, instead of what core/places.js says. 0: nothing asked for. */
export const DUSK = import.meta.env?.VITE_DAY && has ? ((v) => (v ? Math.min(0.8, Math.max(0.5, v)) : 0))(+(/[?&]dusk=(\d?\.?\d+)/.exec(location.search)?.[1] ?? 0)) : 0

export const clamp = (a, b, x) => Math.min(b, Math.max(a, x))
export const mix = (a, b, k) => a + (b - a) * k
export const soft = (x) => { x = clamp(0, 1, x); return x * x * (3 - 2 * x) }
/** 0 before a, 1 after b, eased between. */
export const span = (x, a, b) => soft((x - a) / (b - a))
