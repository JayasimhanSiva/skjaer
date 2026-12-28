// Which hour stands where in the opening picture: name and right edge, in shares of the frame.
// It reads as time has passed: yesterday, last night, this morning.
// compose.py reads the same file, so a moved edge is `npm run pictures -- day0`.
import table from './slices.json'
export const SLICES = table
/** Per hour: its picture, all four from the same place of the camera (the evening of Colours is taken from further back in a wide window), and the stop on the ruler it belongs to. */
export const HOUR = {
  dawn: { pic: 'dawn', stop: 'dawn' }, midday: { pic: 'midday_granite', stop: 'year' },
  evening: { pic: { l: 'dawn_evening', p: 'evening_granite' }, stop: 'colours' },
  night: { pic: 'night_wide', stop: 'night' },
}
/** An hour that is pointed at opens until it holds the whole speaker. */
export const HOLD = { l: [0.538, 0.762], p: [0.308, 0.742] }
/** How far the sun is up in the still: the sky and the crown have it, the rock does not. compose.py has the same number (REST). */
export const REST = 0.3
// The picture of the first frame, per layout. entry-server.jsx turns this into preloads.
export const FIRST = [{ name: 'day0', o: 'l' }, { name: 'day0', o: 'p' }]
