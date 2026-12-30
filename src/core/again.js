// A free host answers now and then with an error, or cuts a line. Nothing of this page is given up for that: what fails is asked for again, after a quarter of a second, then later and later.
const WAITS = [250, 700, 1600, 3200]
const rest = (ms, signal) => new Promise((ok, no) => { const t = setTimeout(ok, ms); signal?.addEventListener('abort', () => { clearTimeout(t); no(signal.reason) }, { once: true }) })

/** fetch, but an error of the server or of the line is asked again. What does not exist (404) and what was stopped on purpose is not. From the second time on past the cache, where a broken answer may lie. */
export const ask = async (url, how = {}) => {
  for (let k = 0; ; k++) {
    try {
      const r = await fetch(url, k ? { ...how, cache: 'no-store' } : how)
      if (r.ok || k === WAITS.length || !(r.status >= 500 || r.status === 429 || r.status === 408)) return r
    } catch (x) { if (how.signal?.aborted || k === WAITS.length) throw x }
    await rest(WAITS[k], how.signal)
  }
}
/** The same for a file that must be there as a whole: read answers with its body, and a line that breaks in the middle of it counts as an error, too. */
export const whole = async (url, how, read) => {
  for (let k = 0; ; k++) {
    try { const r = await ask(url, k ? { ...how, cache: 'no-store' } : how); if (!r.ok) throw Object.assign(Error(`${r.status} ${url}`), { status: r.status }); return await read(r) }
    catch (x) { if (how?.signal?.aborted || x.status || k === WAITS.length) throw x }
    await rest(WAITS[k], how?.signal)
  }
}
/** A part of the page that is loaded later. The browser asks again for a module that did not come, but only when somebody imports it again. */
export const part = (load) => async () => { for (let k = 0; ; k++) try { return await load() } catch (x) { if (k === WAITS.length) throw x; await rest(WAITS[k]) } }
