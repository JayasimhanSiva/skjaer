// The hour in screens of scroll: the speaker near, in Granite; then the camera draws back to the order.
// screens: how long the hour is. names: the four names come, are there, leave, are gone. back: the camera draws back. turn: here nothing can be chosen, and by here another scene has gone back to the evening (live.js, settle). order: the order comes
import { tried } from '../../core/env.js'
const WIDE = { screens: 1.5, names: [0.06, 0.14, 0.5, 0.58], back: [0.65, 1.05], turn: [0.65, 1.05], order: [1.06, 1.14] }
// Upright one swipe is longer than the 300 px the order stood there. It comes sooner, while the camera draws back slowly under it, and stands for one whole window (main, 26 December). ?stand=old: as it was, for comparing
const OLD = !!import.meta.env.VITE_DAY && /[?&]stand=old/.test(globalThis.location?.search ?? '')
const UPRIGHT = OLD ? WIDE : { screens: 1.88, names: WIDE.names, back: [0.62, tried('kept') ? 1.25 : 1.88], turn: [0.62, 0.78], order: [0.79, 0.87] }
export const SCREENS = WIDE.screens, TALL = 1.88
export const times = (phone, calm) => (phone && !calm ? UPRIGHT : WIDE)
