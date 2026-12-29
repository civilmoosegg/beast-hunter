// The words written in the page itself. In index.html, data-text says which word goes inside something, and data-label which one is
// said about something that has no words. Both are names in text.UI.
import { text, language } from '../text/index.js';

export function dress() {
  document.documentElement.lang = language();
  for (const e of document.querySelectorAll('[data-text]')) e.textContent = text.UI[e.dataset.text];
  for (const e of document.querySelectorAll('[data-label]')) {
    const says = text.UI[e.dataset.label];
    e.setAttribute('aria-label', says); if (e.matches('button,summary')) e.title = says;
  }
}
