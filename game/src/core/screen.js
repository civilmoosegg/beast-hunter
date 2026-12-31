// The shape of what the game is drawn on, which isn't always the window's. The game is always horizontal: on a phone held upright it is turned
// inside the window, in one too narrow it keeps its shape with nothing above and below, and in a small one it is drawn smaller. This is the only place that
// knows: everything else measures with screen.w and screen.h, and asks at() and box() where things are. The styles do the same with @container.
const page = globalThis.document && globalThis;      // without one, as in the tests, it is a desktop
const SHAPE = 4 / 3;                       // the narrowest it gets, as wide by high
const LOW = 500;                           // up to this high it is a phone. The same one as in css/style.css
const LEAST = { phone: 640, desktop: 1024 };      // no screen is laid out for less width than this. With less, it is drawn smaller
let put = null;      // how the game is in the window: way is how much it is turned, k how big it is drawn, and top the room above it. Nothing until fit(), as in the workshop

export const screen = {
  get w() { return !page ? 1280 : put ? put.w : page.innerWidth; },
  get h() { return !page ? 800 : put ? put.h : page.innerHeight; },
  // a phone
  get small() { return screen.h <= LOW; },
  // what the two columns take of it then, in the fight and in the wild area. As wide as --col in css/style.css, and the same whether they are there or not, so the map never moves
  get columns() { const side = Math.max(128, Math.min(176, screen.w * 0.2)) + 16; return screen.small ? { top: 4, bottom: 4, left: side, right: side } : null; },
  // whether it is held in the hands, and can be turned
  get held() { return !!page?.matchMedia('(pointer: coarse)').matches; },
  // whether whoever holds it still has to turn it to see the game the right way up
  get turned() { return !!put?.way; },
  fit() {
    const { innerWidth, innerHeight } = page, { classList, style } = page.document.body, way = screen.held && innerHeight > innerWidth ? 90 : 0;
    const [w, h] = way ? [innerHeight, innerWidth] : [innerWidth, innerHeight], high = Math.min(h, w / SHAPE), k = Math.min(1, w / LEAST[high <= LOW ? 'phone' : 'desktop']);
    put = { way, k, w: Math.round(w / k), h: Math.round(high / k), top: (h - high) / 2 };
    const plain = !way && k === 1 && !put.top;
    classList.toggle('put', !plain);
    style.width = plain ? '' : put.w + 'px'; style.height = plain ? '' : put.h + 'px';
    style.transform = plain ? '' : `${way ? `translate(${innerWidth}px,0) rotate(90deg) ` : ''}translate(0,${put.top}px) scale(${k})`;
  },
  // each time fit() may give something else: another size, or a tablet that gets a mouse or loses it
  watch(then) { page.addEventListener('resize', then); page.matchMedia('(pointer: coarse)').addEventListener('change', then); },
  // where something in the window is in the game: a pointer, and the box of an element
  at({ clientX: x, clientY: y }) { if (!put) return { x, y }; const { way, k, top } = put; return way ? { x: y / k, y: (page.innerWidth - x - top) / k } : { x: x / k, y: (y - top) / k }; },
  box(e) {
    const r = e.getBoundingClientRect(); if (!put) return r;
    const a = screen.at({ clientX: r.left, clientY: r.top }), b = screen.at({ clientX: r.right, clientY: r.bottom }), left = Math.min(a.x, b.x), top = Math.min(a.y, b.y), width = Math.abs(a.x - b.x), height = Math.abs(a.y - b.y);
    return { left, top, width, height, right: left + width, bottom: top + height };
  },
};
