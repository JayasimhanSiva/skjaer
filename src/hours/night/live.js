import { on, get } from '../../core/store.js'
import { pulse } from '../../ui/feel.js'
import { scene } from '../colours/standing.js'

export default function live(ctx) {
  const s = scene(ctx, { name: 'night2', off: 'night2_off', lit: () => get('lamp') }), place = ctx.$('[data-lamp]')
  const stop = on('lamp', (lit) => {
    ctx.view.dataset.dark = lit ? '' : 'yes'
    if (lit) return
    // the last wave of the day leaves the speaker as its light goes out: under the crown, in shares of the drawing
    const r = place.getBoundingClientRect()
    pulse(r.left + r.width * 0.604, r.top + r.height * 0.459, 0.7)
  })
  return { load: s.load, size: s.size, box: s.box, show: s.show, hide: s.hide, progress: (p) => s.at(p.y), free() { stop(); s.free() } }
}
