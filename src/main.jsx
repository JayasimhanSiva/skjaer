// The words and the first picture are already painted from the HTML. Only then does this file arrive and wake the page,
// in steps short enough that no frame waits for them.
import { startTransition } from 'react'
import { hydrateRoot } from 'react-dom/client'
import App from './App.jsx'
import { FINISHES, set } from './core/store.js'
import { part } from './core/again.js'

import { DUSK } from './core/env.js'
import { styles } from './core/places.js'
import { HOURS } from './hours/index.js'

// ?dusk= in measuring builds: the head was written with the usual ways, so it's told the other one before anything is measured
if (import.meta.env.VITE_DAY && DUSK) document.head.insertAdjacentHTML('beforeend', styles(HOURS))
const breathe =() => new Promise((r) => setTimeout(r, 0))
const motion = part(() => import('./start.js'))()
// the scenes change classes on the page, so they start only when React has taken it over
await new Promise((ok) => startTransition(() => { hydrateRoot(document.getElementById('root'), <App onReady={ok} />) }))
const ask = new URLSearchParams(location.search).get('finish')
if (ask in FINISHES) set({ finish: ask })
await breathe()
const { start } = await motion
await start(breathe)
document.documentElement.dataset.ready = ''
