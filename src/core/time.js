// Time for whatever moves in its own way: the spring of the wheel, the clock of the scenes, the menu.
// The only source is the time stamp of the picture that is being drawn. GSAP hands a 2 on when it is woken inside an event (gsap-core.js, wake: _tick(2)), and a spring that took the way from 2 to the next picture
// for 50 ms moved the page by 32 to 42 px in one picture at every notch of a wheel, where 6 are right (measured on a 120 Hz screen, 25 December, 01:15).
// So: a stamp that is missing, that is no time of this page or that has been there already counts nothing. The first picture after a rest counts one beat of the screen, and no picture ever counts more than two:
// after a hitch the movement goes on where it was, a little later, and never jumps. The first picture after a real hitch counts one beat again, for with two it would go twice as far as the one before it.
let beat = 1000 / 60; const heard = []
/** ms between two pictures of this screen: 16.7 at 60, 8.3 at 120. The lower quarter of the last ones, so that a few late ones do not change it. */
export const beatOf = () => beat
/** ms between two pictures from which on it is a hitch, and no longer a picture or two left out. */
export const hitchOf = () => Math.max(40, 4.5 * beat)
const learn = (d) => { if (d < 3.5 || d > 40) return; heard.push(d); if (heard.length > 24) heard.shift(); if (heard.length > 5) beat = [...heard].sort((a, b) => a - b)[heard.length >> 2] }
/** One for each thing that keeps time. step(ms): the ms this picture counts. rest(): it stands; the next picture begins anew. */
export const pace = () => {
  let was = 0
  return {
    rest() { was = 0 },
    step(ms, now = performance.now()) {
      // a stamp lies at most a little before this moment. After a long hitch it is late, but still a time of this page
      if (!(ms > 50) || ms > now + 100 || ms < now - (was ? 5000 : 1000) || (was && ms <= was)) return 0
      const d = was ? ms - was : 0; was = ms; if (!d) return beat
      learn(d); return d > hitchOf() ? beat : Math.min(d, 2 * beat)
    },
  }
}
/**
 * One step for each picture of the screen, and nothing in between. go() is what an event may do: it asks for the next picture, once, and calculates nothing. (A step inside the wheel's own event went twice in one picture and
 * not at all in the next, at every notch: 25 December, 01:21, on a 120 Hz screen.) raf, caf: only the check without a browser brings its own.
 */
export const pictures = (step, { raf = (f) => requestAnimationFrame(f), caf = (i) => cancelAnimationFrame(i), now } = {}) => {
  let id = 0, seen = 0; const time = pace(), loop = (ms) => { id = raf(loop); const dt = time.step(ms, now?.()), gap = seen ? ms - seen : 0; if (dt) { seen = ms; step(dt, ms, gap) } }
  return { go() { if (id) return; seen = 0; time.rest(); id = raf(loop) }, stop() { if (id) caf(id); id = 0 }, get on() { return !!id } }
}
