import { SHARP, entry, srcset, smallest } from '../core/pictures.js'
import { PHONE } from '../core/env.js'
import { part } from '../core/again.js'

/** An hour of the day. What it loads later (warm, live) is asked for again when it does not come. */
export const defineHour = (def) => ({ length: 1.5, way: 1.2, by: 'move', pictures: [], ink: 'dark', under: 0.5, ...def, ...(def.warm ? { warm: part(def.warm) } : {}), ...(def.live ? { live: part(def.live) } : {}) })

/** The width a picture has on screen when it covers the window: never smaller than the height asks for, times what SHARP allows. */
export const cover = (e, zoom = 1, o = 'l') => SHARP[o].map(([m, f]) => `${m} max(${Math.round(100 * f * zoom)}vw, ${Math.round((100 * f * zoom * e.w) / e.h)}vh)`.trim()).join(', ')

/**
 * A photograph from the table, with its upright version for phones and a tiny blurred copy that is already in the HTML.
 * The copy stands there until the file has arrived, so no hour is ever black or empty.
 */
export function Still({ name, alt = '', first = false, zoom, className = '', ...rest }) {
  const l = entry(name, 'l'), p = entry(name, 'p')
  return (
    <picture className={`still ${className}`} style={l.tiny ? { '--tiny-l': `url(${l.tiny})`, '--tiny-p': `url(${p.tiny})` } : undefined} {...rest}>
      {p !== l && <source media={PHONE} srcSet={srcset(name, 'p')} sizes={cover(p, zoom ?? p.geo?.near, 'p')} />}
      <img src={smallest(name, 'l')} srcSet={srcset(name, 'l')} sizes={cover(l, zoom ?? l.geo?.near)} width={l.w} height={l.h} alt={alt}
        loading={first ? 'eager' : 'lazy'} fetchPriority={first ? 'high' : undefined} decoding="async" data-pic={name} />
    </picture>
  )
}

export function Hour({ def, first, last, next }) {
  const { View } = def
  return (
    <section className={`hour${first ? ' is-first' : ''}${last ? ' is-last' : ''}`} id={def.id} aria-label={def.name} style={{ '--len': `var(--l-${def.id})`, '--way': `var(--w-${def.id})`, '--next': next ? `var(--w-${next.id})` : 0, ...def.vars }}>
      <div className={`view${first ? '' : ' shut'}`} data-tone={def.tone}><View first={first} /></div>
    </section>
  )
}
