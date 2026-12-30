// Animated pictures (GIFs) show a still of their first frame, and play only
// while the pointer is over them or they have keyboard focus. Kept playing, the large
// ones in Flux's gallery made scrolling its article stutter (#407).
// gallery.astro puts the still in `src` and the animation in
// `data-animated`; this swaps them. It listens on the document, so it also
// works for pictures put in later, such as an article opened in a home page
// card (slideArticle.astro).

const SELECTOR = "img[data-animated]";

function play(img: HTMLImageElement) {
  img.dataset.still ??= img.getAttribute("src") ?? "";
  img.src = img.dataset.animated!;
}

function stop(img: HTMLImageElement) {
  if (img.dataset.still !== undefined && !img.matches(":focus-visible, :hover")) {
    img.src = img.dataset.still;
  }
}

const on = (event: Event) => (event.target as Element | null)?.closest?.<HTMLImageElement>(SELECTOR);

if (!(window as { animatedImages?: boolean }).animatedImages) {
  (window as { animatedImages?: boolean }).animatedImages = true;
  document.addEventListener("pointerover", (event) => {
    const img = on(event);
    if (img) play(img);
  });
  // Only focus from the keyboard: a click leaves it focused.
  document.addEventListener("focusin", (event) => {
    const img = on(event);
    if (img?.matches(":focus-visible")) play(img);
  });
  document.addEventListener("pointerout", (event) => {
    const img = on(event);
    if (img && !img.contains((event as PointerEvent).relatedTarget as Node | null)) {
      requestAnimationFrame(() => stop(img));
    }
  });
  document.addEventListener("focusout", (event) => {
    const img = on(event);
    if (img) requestAnimationFrame(() => stop(img));
  });
}
