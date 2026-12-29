// The shape of what the game is drawn on, which isn't always the window's. A phone can be told to stay upright, or its rotation can fail, and a page
// can't change that. So when the player asks for the other way, the whole game is turned inside the window, and this is the only place that knows:
// everything else measures with screen.w and screen.h, and asks at() and box() where things are. The styles do the same with @container.
const page = globalThis.document && globalThis;      // without one, as in the tests, it is a desktop
let way = 0;      // how much it is turned, in degrees: 0, 90 when the top of the game is at the right of the window, or -90 when it is at the left

export const WAYS = ['auto', 'wide', 'tall'];
export const screen = {
  get w() { return !page ? 1280 : way ? page.innerHeight : page.innerWidth; },
  get h() { return !page ? 800 : way ? page.innerWidth : page.innerHeight; },
  // a phone held sideways. The same one as in css/style.css
  get wide() { return screen.h <= 500 && screen.w >= 640; },
  // what the two columns take of it then, in the fight and in the wild area. As wide as --col in css/style.css, and the same whether they are there or not, so the map never moves
  get columns() { const side = Math.max(128, Math.min(176, screen.w * 0.2)) + 16; return screen.wide ? { top: 4, bottom: 4, left: side, right: side } : null; },
  // whether it can be held another way at all
  get held() { return !!page?.matchMedia('(pointer: coarse)').matches; },
  // want: one of WAYS. It only turns when the window is the other way
  turn(want) {
    const { innerWidth: w, innerHeight: h } = page, { classList, style } = page.document.body;
    way = !screen.held ? 0 : want === 'wide' && h > w ? 90 : want === 'tall' && w > h ? -90 : 0;
    classList.toggle('turned', !!way);
    style.width = way ? h + 'px' : ''; style.height = way ? w + 'px' : ''; style.transform = way ? (way > 0 ? `translate(${w}px,0) rotate(90deg)` : `translate(0,${h}px) rotate(-90deg)`) : '';
  },
  // where something in the window is in the game: a pointer, and the box of an element
  at({ clientX: x, clientY: y }) { return way > 0 ? { x: y, y: page.innerWidth - x } : way < 0 ? { x: page.innerHeight - y, y: x } : { x, y }; },
  box(e) {
    const r = e.getBoundingClientRect(); if (!way) return r;
    const a = screen.at({ clientX: r.left, clientY: r.top }), b = screen.at({ clientX: r.right, clientY: r.bottom }), left = Math.min(a.x, b.x), top = Math.min(a.y, b.y), width = Math.abs(a.x - b.x), height = Math.abs(a.y - b.y);
    return { left, top, width, height, right: left + width, bottom: top + height };
  },
};
