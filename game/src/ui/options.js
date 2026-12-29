// The settings panel: speed, volume, and a switch for each layer of cues.
import { SPEEDS } from '../core/settings.js';
import { icon } from './icons.js';
const $ = id => document.getElementById(id);

export function createOptions(settings, sound) {
  const box = $('options'), open = $('gear');
  const toggle = v => { box.hidden = !v; open.setAttribute('aria-expanded', v); };
  open.onclick = () => toggle(box.hidden);
  addEventListener('pointerdown', e => { if (!box.hidden && !box.contains(e.target) && !open.contains(e.target)) toggle(false); });
  const sync = () => {
    const off = settings.get('muted'), says = off ? 'Sound off' : 'Sound on';
    $('mute').setAttribute('aria-pressed', off); $('mute').innerHTML = icon(off ? 'silent' : 'sound'); $('mute').setAttribute('aria-label', says); $('mute').title = says + ' (M)';
    $('volume').value = settings.get('volume');
    $('o-body').checked = settings.get('body'); $('o-sound').checked = !settings.get('muted'); $('o-words').checked = settings.get('words');
    [...$('speeds').children].forEach(b => b.setAttribute('aria-pressed', b.dataset.speed === settings.get('speed')));
  };
  $('speeds').innerHTML = Object.keys(SPEEDS).map(s => `<button data-speed="${s}">${s[0].toUpperCase() + s.slice(1)}</button>`).join('');
  $('speeds').onclick = e => { const b = e.target.closest('[data-speed]'); if (b) settings.set('speed', b.dataset.speed); };
  $('mute').onclick = () => settings.set('muted', !settings.get('muted'));
  $('volume').oninput = e => settings.set('volume', +e.target.value);
  $('volume').onchange = () => sound.play('thud', { power: 0.5 });
  $('o-body').onchange = e => settings.set('body', e.target.checked);
  $('o-sound').onchange = e => settings.set('muted', !e.target.checked);
  $('o-words').onchange = e => settings.set('words', e.target.checked);
  open.innerHTML = icon('settings'); $('quit').innerHTML = icon('back');
  settings.listen(sync); sync();
}
