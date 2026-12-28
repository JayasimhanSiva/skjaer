import { entry } from '../../core/pictures.js'
import { env, tried } from '../../core/env.js'

/** The photograph has other drops than the dry picture and the map beside it ("still": true in the picture table). Until its own set is there nothing jumps, so nothing asks for a press or speaks of it, and nothing of it is loaded. Wide and upright each for itself. */
export const still = (o) => !!entry('rain_wet', o)?.still
/** ?try=drops: they jump all the same, but only with a map that was made for this photograph (bits 2). */
export const stands = (o = env.o) => still(o) && !(tried('drops') && entry('rain_map', o)?.bits === 2)
