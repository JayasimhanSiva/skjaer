// The dark pictures in the chosen finish. They are used as soon as all of them are in the table (scripts/pictures/table.mjs):
//   night_granite, night_granite_off, and the same for lichen, salt, kelp        dusk_granite, dusk_lichen, dusk_salt, dusk_kelp
// Until then every finish shows the one picture there is, and no sentence says which finish it is.
// Where the speaker stands in them comes from geo in the table. The page lays every one of them under the same drawing (details/Outline.jsx).
import manifest from '../../pictures.json'
import { FINISHES } from '../../core/store.js'

const all = (names) => Object.keys(FINISHES).every((f) => names(f).every((n) => n in manifest))
export const NIGHTS = all((f) => [`night_${f}`, `night_${f}_off`]), DUSKS = all((f) => [`dusk_${f}`])
/** The speaker that stands there at night: the one in the bag, or else the one that is chosen. */
export const standing = (s) => s.bag?.finish ?? s.finish
export const night = (s) => (NIGHTS ? `night_${standing(s)}${s.lamp ? '' : '_off'}` : 'night')
export const dusk = (s) => (DUSKS ? `dusk_${standing(s)}` : 'dusk')
/** Where the water is: the final pictures have the frame of the evening, the present ones the one before it. */
export const WATER = { night: NIGHTS ? 'evening_sea' : 'night_sea', dusk: DUSKS ? 'evening_sea' : 'night_sea' }
/** Without the graphics card the picture in the page is changed itself. */
export const swap = (img, url) => { img.closest('picture').querySelectorAll('source').forEach((q) => q.remove()); img.srcset = ''; img.src = url }
