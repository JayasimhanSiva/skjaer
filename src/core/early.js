// What somebody presses before the page is awake is not lost: the line in index.html keeps the last one, and here it is done as soon as there is somebody to answer.
// Links need no help, the browser follows them (day.js then takes the place inside the hour from data-at). Asked twice: by the header and by the hour that is open first.
let left = 2
export function answer(root) {
  const e = window.early
  if (!e || !left) return
  const b = e.at
  if (b && root.contains(b)) { e.at = null; if (b.matches('button')) b.click() }
  if (!--left) { removeEventListener('click', e, true); window.early = null }
}
