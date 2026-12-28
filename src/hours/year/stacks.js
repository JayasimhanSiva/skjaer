// Everything the number and the date of The Year can say, one over the other; only what is seen of it changes (live.js). Made once for each hour element.
import { MONTHS } from './solar.js'

const kept = new WeakMap()
const stack = (list) => { const e = document.createElement('span'); e.className = 'stack'; e.append(...list.map((t) => { const i = document.createElement('i'); i.textContent = t; return i })); let at = -1; return { e, set(n) { if (n === at) return; e.children[at]?.classList.remove('on'); e.children[at = n].classList.add('on') } } }
const form = (dot, unit) => { const e = document.createElement('span'), n = document.createElement('span'), u = document.createElement('span'), c = [0, 1].map(() => stack([...'0123456789'])); e.className = 'form'; n.className = 'noon__n'; u.className = 'noon__u'; u.textContent = unit; n.append(c[0].e, dot, c[1].e); e.append(n, ' ', u); return { e, c } }
export const stacks = (view) => {
  if (kept.has(view)) return kept.get(view)
  const forms = { cm: form('', 'cm'), m: form('.', 'm') }, days = stack(Array.from({ length: 31 }, (_, i) => i + 1)), months = stack(MONTHS), $ = (s) => view.querySelector(s)
  forms.cm.c[0].set(1); forms.cm.c[1].set(5); days.set(20); months.set(5)                    // 15 cm on 21 June, as in the finished page
  $('.noon__len').replaceChildren(forms.cm.e, forms.m.e); $('.noon__day').replaceChildren(days.e, ' ', months.e); $('.noon').classList.add('set'); forms.m.e.style.visibility = 'hidden'
  const all = { forms, days, months }; kept.set(view, all); return all
}
