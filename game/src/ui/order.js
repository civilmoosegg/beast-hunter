// The bar on top with a portrait of everybody, in the order they act. It says what the map says: the place of a wild one comes from what the
// player takes it for, so if it acts out of turn, the name is wrong. It looks at the stage all the time, so whatever is found out shows at once.
import { KINDS } from '../rules/index.js';

const known = a => KINDS[a.sign];       // it wears the symbol of a kind, and not a letter
// line: yours, and the wild ones that are taken for something. rest: the other wild ones. Their place would say what they are, so they have none
// first: of two of the same kind, which side goes first
export function lineUp(world, first = 0) {
  const all = [...world.side(0), ...world.side(1)];
  return { line: all.filter(known).sort((a, b) => known(a).order - known(b).order || (a.side ^ first) - (b.side ^ first)), rest: all.filter(a => !known(a)) };
}

// letter(key): the name of a wild one. Without it nobody has a name, because everybody is known. first(): which side goes first
export function createOrder({ box, world, portraits, calm, letter, first = () => 0 }) {
  let shown = '', acting = '', was = {};
  // no letter on the ones without a place, or it would look like an order
  const chip = a => `<i data-key="${a.key}" class="${a.side ? 'wild' : 'mine'}${!known(a) ? ' open' : letter && a.side && !a.guess ? ' sure' : ''}"><canvas></canvas>${letter && a.side && known(a) ? `<b>${letter(a.key)}</b>` : ''}</i>`;
  function draw(line, rest) {
    const before = Object.fromEntries([...box.querySelectorAll('i')].map(e => [e.dataset.key, { x: e.offsetLeft + e.parentNode.offsetLeft, y: e.offsetTop + e.parentNode.offsetTop }])), learned = line.filter(a => a.side && !a.guess && was[a.key]);
    box.innerHTML = `<span>${line.map(chip).join('')}</span>${rest.length ? `<span class="rest">${rest.map(chip).join('')}</span>` : ''}`;
    was = Object.fromEntries([...line, ...rest].map(a => [a.key, a.side && (a.guess || !known(a))]));
    for (const e of box.querySelectorAll('i')) {
      const a = world.get(e.dataset.key), old = before[a.key], hides = a.side && (a.guess || !known(a));
      portraits.show(e.firstChild, a.kind, { wild: hides, flip: !!a.side, near: true });
      if (calm()) continue;
      // everybody slides to their new place, and whoever has just come in, or has been found out, pops
      const x = old && old.x - e.offsetLeft - e.parentNode.offsetLeft, y = old && old.y - e.offsetTop - e.parentNode.offsetTop;
      if (!old || x || y) e.animate(old ? [{ transform: `translate(${x}px,${y}px)` }, { transform: 'none' }] : [{ transform: 'scale(0)' }, { transform: 'scale(1.2)', offset: 0.7 }, { transform: 'none' }], { duration: old ? 420 : 260, easing: 'ease-out' });
      if (learned.includes(a)) e.animate([{ scale: 1 }, { scale: 1.7, offset: 0.3 }, { scale: 1 }], { duration: 620, easing: 'ease-out' });
    }
  }
  return {
    // on: whether there is a fight to show
    follow(on) {
      if (!on) { if (shown) { shown = acting = ''; was = {}; box.replaceChildren(); } return; }      // it keeps its place, empty
      const { line, rest } = lineUp(world, first()), now = [...line, ...rest], as = now.map(a => a.key + a.sign + a.guess).join(), who = now.filter(a => a.acts).map(a => a.key).join();
      if (as !== shown) { shown = as; acting = ''; draw(line, rest); }
      if (who !== acting) { acting = who; for (const e of box.querySelectorAll('i')) e.classList.toggle('now', !!world.get(e.dataset.key)?.acts); }
    },
  };
}
