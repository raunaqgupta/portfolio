// The symbols hold still while the visitor scrolls, and go on once the
// scrolling stops. Drawing them takes the page's time every frame, and the
// home page answers every turn of the wheel itself, so with them moving,
// scrolling a long article with many pictures (Flux's) stuttered (#407).

/** How long after the last scroll the page counts as still, in ms. */
const QUIET = 200;

let until = 0;
let timer = 0;
const waiting = new Set<() => void>();

function scrolled() {
  until = performance.now() + QUIET;
  clearTimeout(timer);
  timer = window.setTimeout(() => {
    const callbacks = [...waiting];
    waiting.clear();
    callbacks.forEach((callback) => callback());
  }, QUIET);
}

// Scroll events don't bubble, but they do pass the document on the way in.
for (const type of ["wheel", "scroll", "touchmove"]) {
  document.addEventListener(type, scrolled, { capture: true, passive: true });
}

/** Whether the page or anything in it has scrolled just now. */
export const scrolling = () => performance.now() < until;

/** Calls back once, when the scrolling stops. */
export function whenStill(callback: () => void) {
  waiting.add(callback);
}
