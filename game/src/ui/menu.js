// The first screen: where to go. The wild area is always open. With three kinds caught there is a training, and breaking a herd is only
// for whoever has finished one and has enough beasts to bring.
import { ROSTER, TRAINING, WILDS } from '../rules/index.js';
import { text } from '../text/index.js';
import { icon } from './icons.js';

const $ = id => document.getElementById(id);
// who is in the picture of each one, always in the coat all wild ones share: a bit of everything, and a herd
const WHO = { roam: ['restless', 'scavenger', 'cheeky'], hunt: ['restless', 'restless', 'restless'] };

// owns, trained: whether the player can bring a kind, and whether the training is behind them    records: what they have done in it    the others: go there
export function createMenu({ portraits, visitor, sound, owns, trained, records, roam, train, scores, hunt }) {
  const mine = () => ROSTER.filter(b => owns(b.kind)).length, ready = () => mine() >= TRAINING.brings, open = () => trained() && mine() >= WILDS.squad;
  const slots = (n, all) => `<i class="slots">${Array.from({ length: all }, (_, i) => `<u class="${i < n ? '' : 'out'}"></u>`).join('')}</i>`;
  for (const id in WHO) { $(id).innerHTML = `<span>${'<canvas></canvas>'.repeat(WHO[id].length)}</span><b></b>`; $(id).querySelectorAll('canvas').forEach((c, i) => portraits.show(c, WHO[id][i], { wild: true })); }
  function write() {
    const n = mine(), all = WILDS.squad, [best] = records.top, first = !trained();
    $('roam').lastChild.innerHTML = `${icon('scan')}${text.WILDS.roam}`; $('roam').setAttribute('aria-label', text.WILDS.roam);
    $('train').innerHTML = `<canvas></canvas><b>${text.TRAINS.name}</b>${ready() ? '' : slots(n, TRAINING.brings)}`; $('train').className = ready() && first ? 'fresh' : '';
    $('train').setAttribute('aria-label', [text.TRAINS.name, ...(ready() ? [] : [text.TRAINS.need(n, TRAINING.brings)])].join('. ')); $('train').setAttribute('aria-disabled', !ready()); $('best').hidden = !best; if (best) $('best').innerHTML = `${icon('cup')}<em>${best.n}</em>`;
    // what is missing: the dummy, and then each kind
    $('hunt').lastChild.innerHTML = `${open() ? icon('hit') : ''}${text.UI.fight}${first ? '<i class="needs"><canvas></canvas></i>' : ''}${n < all ? slots(n, all) : ''}`;
    $('hunt').setAttribute('aria-label', [text.UI.fight, ...(first ? [text.TRAINS.first] : []), ...(n < all ? [text.WILDS.need(n, all)] : [])].join('. ')); $('hunt').setAttribute('aria-disabled', !open());
    for (const c of $('fights').querySelectorAll('#train canvas,.needs canvas')) portraits.show(c, 'dummy', { zoom: 0.72 });
  }
  const go = f => () => { sound.play('tap'); f(); }, nudge = id => { sound.play('back'); const b = $(id); b.classList.remove('nudge'); void b.offsetWidth; b.classList.add('nudge'); };
  $('roam').onclick = go(roam); $('best').onclick = go(scores);
  // while one is shut, the one to go to first says so
  $('train').onclick = () => (ready() ? go(train)() : nudge('roam'));
  $('hunt').onclick = () => (open() ? go(hunt)() : nudge(ready() && !trained() ? 'train' : 'roam'));
  return { write, update: visitor.update, show(v) { $('menu').hidden = !v; if (v) write(); } };
}
