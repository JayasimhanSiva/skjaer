// Delivery date: two working days from today, skipping weekends and Norwegian public holidays
// (the speaker ships from Norway). Holidays: 1 Jan, 1 May, 17 May, 25 and 26 Dec, plus the moving
// Easter feasts (Maundy Thursday, Good Friday, Easter Monday, Ascension Day, Whit Monday).

function easterSunday(year) {
  // Anonymous Gregorian algorithm (Meeus/Jones/Butcher)
  const a = year % 19
  const b = Math.floor(year / 100)
  const c = year % 100
  const d = Math.floor(b / 4)
  const e = b % 4
  const f = Math.floor((b + 8) / 25)
  const g = Math.floor((b - f + 1) / 3)
  const h = (19 * a + b - d - g + 15) % 30
  const i = Math.floor(c / 4)
  const k = c % 4
  const l = (32 + 2 * e + 2 * i - h - k) % 7
  const m = Math.floor((a + 11 * h + 22 * l) / 451)
  const month = Math.floor((h + l - 7 * m + 114) / 31)
  const day = ((h + l - 7 * m + 114) % 31) + 1
  return new Date(year, month - 1, day)
}

const key = (d) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`

function holidays(year) {
  const e = easterSunday(year)
  const off = (n) => new Date(e.getFullYear(), e.getMonth(), e.getDate() + n)
  return new Set(
    [new Date(year, 0, 1), new Date(year, 4, 1), new Date(year, 4, 17), new Date(year, 11, 25), new Date(year, 11, 26), off(-3), off(-2), off(1), off(39), off(50)].map(key),
  )
}

export function isWorkingDay(d) {
  const day = d.getDay()
  if (day === 0 || day === 6) return false
  return !holidays(d.getFullYear()).has(key(d))
}

export function addWorkingDays(from, n) {
  const d = new Date(from.getFullYear(), from.getMonth(), from.getDate())
  let left = n
  while (left > 0) {
    d.setDate(d.getDate() + 1)
    if (isWorkingDay(d)) left--
  }
  return d
}

// written out: waking the browser's own date formatter blocks a phone for a tenth of a second
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
export const deliveryDate = (now = new Date()) => addWorkingDays(now, 2)
export const formatDelivery = (d) => `${DAYS[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]}`
