// The wheel's spring. No browser in here: a check runs it with right, wrong, missing, repeated and late times.
/**
 * A notch of the wheel gives the page a push. A share of the rest for each picture (Lenis' own way) starts at once with full speed, 800 px a second out of nothing, and the page jerks with each notch. This is a spring that
 * does not swing: the first picture goes 0.6 px, half of a notch is there after 125 ms, all of it after 0.47 s, and between the notches of a hand the speed stays nearly the same. With 18 the camera stood still whenever the
 * finger reached back for the next turn and started hard again (25 December, film of Move 1): with 14 it still has a quarter of its pace after 250 ms.
 * A touchpad (and a wheel without notches) sends many small steps that begin and end softly by themselves: there the spring is so short that it only evens out the beat between the hand and the screen, 2 / PAD s behind.
 */
export const spring = (l, { push: PUSH = 14, pad: PAD = 70, hard: HARD = false, most: MOST = 1.5, exact: EXACT = true } = {}) => {
  const a = l.animate, stop = a.stop.bind(a), LAST = 12; let idle = 0, v = 0,          // LAST: px a second. No slower than that: the last pixel would take half a second and nobody would see it move
    pad = false, last = -1e3, had = 1, pace = 0, mean = 0
  a.stop = () => { v = 0; stop() }
  // After a hitch of the page the hand is some notches ahead. Left to itself the spring catches up at twice its pace and more, which looks like a jerk of its own: so it never goes faster than MOST times the fastest of the last
  // second, or MOST times the hand itself (mean, px a second over the last quarter of a second) where that has become faster, and stays behind a little longer (275 ms: 375 instead of 250 ms). peak: that speed, px a second; lid: the limit while it holds, slow: how long the page has been clearly below it, held: how long it holds already; after 0.6 s it opens slowly, so that a page with one hitch after another does not fall behind for good
  let peak = 0, lid = Infinity, slow = 0, held = 0
  l.hitch = () => { if (MOST && !pad && lid === Infinity) { lid = MOST * Math.max(peak, mean, 600); held = 0 } slow = 0 }
  a.advance = (dt) => {
    if (!a.isRunning) return
    // it ends on a whole pixel, the only places where the browser can stand, so that nothing is left over at the end. A finger that still moves leads by parts of a pixel
    idle += dt; const to = EXACT && (!pad || idle > 0.08) ? Math.round(a.to) : a.to
    // never past the goal: where the speed is too high for that, the spring is as short as it has to be
    const d = a.value - to, w = Math.max(l.key ?? (pad ? PAD : PUSH), d * v < 0 ? Math.min(400, -v / d) : 0), b = v + w * d, q = Math.exp(-w * dt), u = v; let x = to + (d + b * dt) * q; v = (v - w * b * dt) * q
    if (Math.abs(v) > lid) { v = Math.sign(v) * lid; x = a.value + ((u + v) / 2) * dt }
    slow = Math.abs(v) < lid * 0.9 ? slow + dt : 0; held += dt; if (held > 0.6) lid *= Math.exp(dt); if (slow > 0.3 || lid > 3e4) lid = Infinity
    if (lid === Infinity) peak = Math.max(Math.abs(v), peak * Math.exp(-dt))
    if (EXACT && d * v < 0 && Math.abs(d) < 3 && Math.abs(v) < LAST && Math.abs(v) <= Math.abs(u)) { v = -Math.sign(d) * LAST; x = a.value + v * dt }
    const done = EXACT ? (x - to) * d <= 0 && Math.abs(v) <= LAST : Math.abs(to - x) < 0.25 && Math.abs(v) < 8; a.value = done ? to : x; if (done) a.stop(); a.onUpdate?.(a.value, done)
  }
  /**
   * Before Lenis takes a step of the hand: a notch or a touchpad? The old unit says 120 for a notch only where the display is not scaled, so it proves a notch, but never the opposite (25 December: at density 2 every notch was taken for
   * a touchpad). What tells them apart is how the hand moves: a notch comes as 30 px and more at once, always the same; a finger goes on every 8 to 16 ms with a few px, or each step another one.
   * So every movement begins as a notch and becomes a touchpad at the first step that shows it, one picture later; then it stays one until the hand has rested. In doubt it is a notch: a mouse on the short spring jerks, a finger on the
   * long one is only led a little softer.
   */
  return ({ deltaY, event: e }) => {
    if (!deltaY) return
    idle = 0; l.key = null                                          // the hand is back on the wheel: its own spring (keys.js has a longer one)
    const now = e.timeStamp, size = Math.abs(deltaY), since = now - last, notch = e.deltaMode === 1 || (!!e.wheelDeltaY && e.wheelDeltaY % 120 === 0)
    if (since > 250) pad = false
    else if (!notch && since < 24 && (size < 30 || Math.abs(size / had - Math.round(size / had)) > 0.02)) pad = true
    pace *= Math.exp(-since / 250); mean = pace + size / 0.5; pace += size / 0.25; if (lid < MOST * mean) lid = MOST * mean        // right after a notch pace is above the mean, right before it below
    last = now; had = size; l.hand = pad ? 'touchpad' : 'wheel'
    // the hand turns back: what was still to come is forgotten. The speed stays, and the spring itself brakes it within about 30 ms and leads it back; cut off at once, 17 px a picture become none, and that is a blow
    if ((l.targetScroll - l.animatedScroll) * deltaY < 0) { l.targetScroll = l.animatedScroll; if (HARD) v = 0 }
  }
}
