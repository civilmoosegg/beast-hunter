// The shape of what the game is drawn on. Without a page, as in the tests, it is a desktop.
const page = globalThis.document && globalThis;

export const screen = {
  get w() { return page ? page.innerWidth : 1280; }, get h() { return page ? page.innerHeight : 800; },
  // a phone held sideways. The same one as in css/style.css
  get wide() { return screen.h <= 500 && screen.w >= 640; },
};
