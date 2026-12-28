// The nine stops of the day, read by the menu and the tab icon.
import { HOURS } from '../hours/index.js'
export const STOPS = HOURS.map((h) => ({ id: h.id, at: h.at, name: h.name }))
