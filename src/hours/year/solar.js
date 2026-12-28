// Noon sun at 62 degrees north, on the 21st of each month, and the shadow a 182 mm speaker throws.
const LAT = 62
const DAY = [21, 52, 80, 111, 141, 172, 202, 233, 264, 294, 325, 355]
export const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const high = (d) => 90 - LAT + 23.44 * Math.sin(((284 + d) / 365) * 2 * Math.PI)
export const noonEl = (m) => high(nth(m)) // m may be fractional
/** The same for the day that dayOf(m) names: one date never has two numbers. */
export const dayEl = (m) => high(Math.round(nth(m)))
/** The day of the year for month m; 12 and more is the next year. */
const at = (i) => DAY[i % 12] + 365 * Math.floor(i / 12), nth = (m) => { const i = Math.floor(m); return at(i) + (at(i + 1) - at(i)) * (m - i) }
export const dayOf = (m) => { const t = new Date(2026, 0, Math.round(nth(m))); return `${t.getDate()} ${MONTHS[t.getMonth()]}` }
export const shadowMm = (el) => 182 / Math.tan((el * Math.PI) / 180)
export const say = (mm) => (mm >= 995 ? { n: (mm / 1000).toFixed(1), u: 'm' } : { n: String(Math.round(mm / 10)), u: 'cm' })
