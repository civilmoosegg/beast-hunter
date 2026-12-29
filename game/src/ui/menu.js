// The first screen: where to go. The wild area is always open. Breaking a herd is only once there are enough beasts to bring.
import { ROSTER, WILDS } from '../rules/index.js';
import { text } from '../text/index.js';
import { icon } from './icons.js';

const $ = id => document.getElementById(id);
// who is in the picture of each one, always in the coat all wild ones share: a bit of everything, and a herd
const WHO = { roam: ['restless', 'scavenger', 'cheeky'], hunt: ['restless', 'restless', 'restless'] };

// owns: whether the player can bring a kind    roam, hunt: go there
export function createMenu({ portraits, visitor, sound, owns, roam, hunt }) {
  const mine = () => ROSTER.filter(b => owns(b.kind)).length, shut = () => mine() < WILDS.squad;
  for (const id in WHO) { $(id).innerHTML = `<span>${'<canvas></canvas>'.repeat(WHO[id].length)}</span><b></b>`; $(id).querySelectorAll('canvas').forEach((c, i) => portraits.show(c, WHO[id][i], { wild: true })); }
  function write() {
    const n = mine(), all = WILDS.squad, few = shut();
    $('roam').lastChild.innerHTML = `${icon('scan')}${text.WILDS.roam}`; $('roam').setAttribute('aria-label', text.WILDS.roam);
    $('hunt').lastChild.innerHTML = `${few ? '' : icon('hit')}${text.UI.fight}${few ? `<i class="slots">${Array.from({ length: all }, (_, i) => `<u class="${i < n ? '' : 'out'}"></u>`).join('')}</i>` : ''}`;
    $('hunt').setAttribute('aria-label', few ? `${text.UI.fight}. ${text.WILDS.need(n, all)}` : text.UI.fight); $('hunt').setAttribute('aria-disabled', few);
  }
  $('roam').onclick = () => { sound.play('tap'); roam(); };
  // while it is shut, the other one says where to go first
  $('hunt').onclick = () => { if (!shut()) { sound.play('tap'); return hunt(); } sound.play('back'); const r = $('roam'); r.classList.remove('nudge'); void r.offsetWidth; r.classList.add('nudge'); };
  return { write, update: visitor.update, show(v) { $('menu').hidden = !v; if (v) write(); } };
}
