// The settings panel: language, speed, volume, and a switch for each layer of cues.
import { SPEEDS } from '../core/settings.js';
import { WAYS, screen } from '../core/screen.js';
import { text, language, LANGUAGES } from '../text/index.js';
import { icon } from './icons.js';
const $ = id => document.getElementById(id);

export function createOptions(settings, sound) {
  const box = $('options'), open = $('gear');
  const toggle = v => { box.hidden = !v; open.setAttribute('aria-expanded', v); };
  open.onclick = () => toggle(box.hidden);
  addEventListener('pointerdown', e => { if (!box.hidden && !box.contains(e.target) && !open.contains(e.target)) toggle(false); });
  const sync = () => {
    const off = settings.get('muted'), says = off ? text.MUTE.off : text.MUTE.on;
    $('mute').setAttribute('aria-pressed', off); $('mute').innerHTML = icon(off ? 'silent' : 'sound'); $('mute').setAttribute('aria-label', says); $('mute').title = says + ' (M)';
    $('volume').value = settings.get('volume');
    $('o-body').checked = settings.get('body'); $('o-sound').checked = !settings.get('muted'); $('o-words').checked = settings.get('words'); $('o-all').checked = settings.get('all');
    [...$('speeds').children].forEach(b => { b.textContent = text.SPEED[b.dataset.speed]; b.setAttribute('aria-pressed', b.dataset.speed === settings.get('speed')); });
    [...$('screens').children].forEach(b => { b.textContent = text.SCREEN[b.dataset.way]; b.setAttribute('aria-pressed', b.dataset.way === settings.get('screen')); });
    [...$('languages').children].forEach(b => b.setAttribute('aria-pressed', b.lang === language()));
  };
  $('speeds').innerHTML = Object.keys(SPEEDS).map(s => `<button data-speed="${s}"></button>`).join('');
  $('speeds').onclick = e => { const b = e.target.closest('[data-speed]'); if (b) settings.set('speed', b.dataset.speed); };
  $('screens').innerHTML = WAYS.map(w => `<button data-way="${w}"></button>`).join('');
  $('screens').onclick = e => { const b = e.target.closest('[data-way]'); if (b) settings.set('screen', b.dataset.way); };
  // each one in its own language, so it can be found from any other
  $('languages').innerHTML = Object.entries(LANGUAGES).map(([id, name]) => `<button lang="${id}">${name}</button>`).join('');
  $('languages').onclick = e => { const b = e.target.closest('[lang]'); if (b) settings.set('language', b.lang); };
  $('mute').onclick = () => settings.set('muted', !settings.get('muted'));
  $('volume').oninput = e => settings.set('volume', +e.target.value);
  $('volume').onchange = () => sound.play('thud', { power: 0.5 });
  $('o-body').onchange = e => settings.set('body', e.target.checked);
  $('o-sound').onchange = e => settings.set('muted', !e.target.checked);
  $('o-words').onchange = e => settings.set('words', e.target.checked);
  $('o-all').onchange = e => settings.set('all', e.target.checked);
  open.innerHTML = icon('settings'); $('quit').innerHTML = icon('back');
  settings.listen(sync);
  // Sideways on a phone there is only room for one button, so the way back and the sound go inside the panel
  function fit() { const inside = screen.wide; $('held').hidden = $('screens').hidden = !screen.held; $('ways').hidden = !inside; $(inside ? 'ways' : 'corner').prepend($('quit'), $('mute')); }
  fit(); $('quit').addEventListener('click', () => toggle(false));
  return { write: sync, fit };
}
