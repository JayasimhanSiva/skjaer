import { renderToString } from 'react-dom/server'
import App from './App.jsx'
import { srcset, smallest, entry } from './core/pictures.js'
import { cover } from './hours/define.jsx'
import { PHONE } from './core/env.js'
import { FIRST, SLICES } from './hours/dawn/slices.js'
import { openBuild, openLaw, openRun } from './hours/dawn/opening.js'
import { WAY } from './hours/dawn/index.jsx'
import rests from './hours/dawn/rests.json'
import { styles } from './core/places.js'
import { HOURS } from './hours/index.js'

// the opposite of PHONE, written out
const WIDE = ['(min-width: 760.02px)', '(min-aspect-ratio: 1001/1000)']

export const render = () => renderToString(<App />)
/** The first picture is asked for before the stylesheet has even arrived. */
export const head = () => FIRST.map(({ name, o }) => {
  const e = entry(name, o)
  return `<link rel="preload" as="image" type="image/avif" href="${smallest(name, o)}" imagesrcset="${srcset(name, o)}" imagesizes="${cover(e, 1, o === 'p' ? 'open' : o)}" media="${o === 'p' ? PHONE : WIDE.join(', ')}" fetchpriority="high">`
}).join('\n    ') + `\n    ${styles(HOURS)}\n    <style>${['l', 'p'].map((o) => { const v = `:root{${SLICES[o].slice(0, -1).map(([, x], i) => `--c${i + 1}:${x}`).join(';')}}`; return o === 'p' ? `@media ${PHONE}{${v}}` : v }).join('')}</style>\n    <script>{const openLaw=${openLaw};const openBuild=${openBuild};(${openRun})(openLaw,openBuild,${JSON.stringify(Object.fromEntries(['l', 'p'].map((o) => [o, { set: srcset('dawn', o), sizes: cover(entry('dawn', o), 1, o === 'p' ? 'open' : o), edge: SLICES[o].at(-2)[1], at: SLICES[o].slice(0, -1).map((x) => x[1]), eye: { l: [0.64, 0.4529], p: [0.511, 0.418] }[o], way: WAY, lead: 0.1, rest: rests[o] }])))})}</script>`
