// A WebGL copy of bowl cards, so their content curves with the grid's bowl
// warp (bowl.ts) instead of only their corners following it (#264).
//
// Near rest a card is plain, flat HTML. Once it has scrolled more than
// THRESHOLD px away from rest, where the bend is still well under a pixel,
// the HTML is hidden (opacity 0, no pointer events, still in the DOM for
// screen readers and find-in-page) and a WebGL copy is drawn in its place:
// an image of the card, captured ahead of time, on a subdivided mesh whose
// vertices are moved by the same warp as the grid. Scrolling back under the
// threshold shows the HTML again.
//
// The warp a vertex gets is the grid's displacement at the point's current
// position minus its displacement where the point was at the threshold, so
// the copy is exactly the flat HTML at the swap and bends with the grid as it
// moves away.
//
// One fixed canvas and context draw every card, between the grid and the
// page. The capture (SVG foreignObject, through html-to-image) happens after
// load and again when the card's size or the colour scheme changes, never
// while scrolling. A canvas inside the card, the logo ring, can't be
// captured; it's left out and its current frame is uploaded to its own
// texture every frame and composited over the captured image in the shader,
// so it keeps animating.
//
// Nothing here runs with reduced motion, and any failure (no WebGL, a
// capture that throws, a lost context) leaves the cards as plain HTML.
import { bowlScale } from "./bowl";

/** How far from rest, in px, a card swaps to the WebGL copy. */
const THRESHOLD = 2;
/** Over how many px past the threshold the bend eases in. */
const EASE = 16;
/** The mesh's cell size in CSS px. The warp is quadratic, so straight
 *  segments this long follow it to within a fraction of a pixel. */
const CELL = 40;
/** Capture at least this many texels per CSS px, so the copy stays sharp
 *  where it's stretched. */
const MIN_CAPTURE_SCALE = 2;
/** How long scrolling has to have stopped before a capture runs, in ms. */
const SCROLL_IDLE = 200;

const VERTEX = `
attribute vec2 a_pos;
attribute vec2 a_uv;
varying vec2 v_uv;
void main() {
  v_uv = a_uv;
  gl_Position = vec4(a_pos, 0.0, 1.0);
}`;

// Textures hold premultiplied colour, and the canvas composites
// premultiplied, so the live canvas goes "over" the captured image as is.
const FRAGMENT = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform sampler2D u_base;
uniform sampler2D u_live;
uniform vec4 u_liveRect;
uniform float u_hasLive;
varying vec2 v_uv;
void main() {
  vec4 color = texture2D(u_base, v_uv);
  if (u_hasLive > 0.5) {
    vec2 uv = (v_uv - u_liveRect.xy) / (u_liveRect.zw - u_liveRect.xy);
    if (uv.x >= 0.0 && uv.y >= 0.0 && uv.x <= 1.0 && uv.y <= 1.0) {
      vec4 live = texture2D(u_live, uv);
      color = live + color * (1.0 - live.a);
    }
  }
  gl_FragColor = color;
}`;

type Card = {
  /** The bowl card; never transformed, so its box is its layout box. */
  card: HTMLElement;
  /** What's captured, and hidden while the copy shows. */
  target: HTMLElement;
  curve: number;
  /** A canvas inside the target, drawn live every frame. */
  live: HTMLCanvasElement | null;
  /** The target's box, relative to the card's, in CSS px. */
  x: number;
  y: number;
  w: number;
  h: number;
  /** The live canvas's box in the target's texture coordinates. */
  liveRect: [number, number, number, number];
  cols: number;
  rows: number;
  /** Clip-space vertex positions, rewritten each frame. */
  positions: Float32Array;
  positionBuffer: WebGLBuffer | null;
  uvBuffer: WebGLBuffer | null;
  indexBuffer: WebGLBuffer | null;
  indexCount: number;
  texture: WebGLTexture | null;
  liveTexture: WebGLTexture | null;
  liveWidth: number;
  liveHeight: number;
  /** A capture has been uploaded. */
  ready: boolean;
  /** The size or colours changed since the last capture. */
  stale: boolean;
  capturing: boolean;
  /** The WebGL copy shows, and the HTML is hidden. */
  showing: boolean;
};

type Locations = {
  pos: number;
  uv: number;
  base: WebGLUniformLocation | null;
  live: WebGLUniformLocation | null;
  liveRect: WebGLUniformLocation | null;
  hasLive: WebGLUniformLocation | null;
};

/** Draws the given bowl cards in WebGL past the scroll threshold. Each card
 *  is captured whole, or just its `[data-bowl-gl-target]` element. */
export function mountBowlGL(elements: HTMLElement[]) {
  if (!elements.length) return;
  const motion = window.matchMedia("(prefers-reduced-motion: no-preference)");
  const dark = window.matchMedia("(prefers-color-scheme: dark)");

  let canvas: HTMLCanvasElement | null = null;
  let gl: WebGLRenderingContext | null = null;
  let loc: Locations | null = null;
  let maxTexture = 4096;
  let failed = false;
  let vw = 0;
  let vh = 0;
  let dpr = 1;
  let frame = 0;
  let drewLast = false;
  let lastScroll = 0;
  let captureTimer = 0;
  let fontEmbedCSS: string | null = null;
  let observer: ResizeObserver | null = null;

  const cards: Card[] = elements.map((card) => ({
    card,
    target:
      card.querySelector<HTMLElement>("[data-bowl-gl-target]") ??
      (card.firstElementChild as HTMLElement),
    curve: Number(card.dataset.curve) || 0,
    live: null,
    x: 0,
    y: 0,
    w: 0,
    h: 0,
    liveRect: [0, 0, 0, 0],
    cols: 0,
    rows: 0,
    positions: new Float32Array(0),
    positionBuffer: null,
    uvBuffer: null,
    indexBuffer: null,
    indexCount: 0,
    texture: null,
    liveTexture: null,
    liveWidth: 0,
    liveHeight: 0,
    ready: false,
    stale: true,
    capturing: false,
    showing: false,
  }));

  // Show a card's HTML or its copy.
  function show(card: Card, copy: boolean) {
    if (card.showing === copy) return;
    card.showing = copy;
    card.target.style.opacity = copy ? "0" : "";
    card.target.style.pointerEvents = copy ? "none" : "";
  }

  // Give up on WebGL: every card goes back to plain HTML for good.
  function fail(error: unknown) {
    console.warn("Bowl cards fell back to plain HTML:", error);
    failed = true;
    stop();
  }

  function stop() {
    cancelAnimationFrame(frame);
    frame = 0;
    for (const card of cards) show(card, false);
    if (gl && drewLast) gl.clear(gl.COLOR_BUFFER_BIT);
    drewLast = false;
    if (canvas) canvas.hidden = true;
  }

  function compile(type: number, source: string) {
    const shader = gl!.createShader(type)!;
    gl!.shaderSource(shader, source);
    gl!.compileShader(shader);
    if (!gl!.getShaderParameter(shader, gl!.COMPILE_STATUS))
      throw new Error(gl!.getShaderInfoLog(shader) ?? "shader didn't compile");
    return shader;
  }

  // The canvas sits fixed behind the page, right above the grid, so other
  // content still scrolls over the copies as it did over the cards.
  function setup() {
    canvas = document.createElement("canvas");
    canvas.className = "bowl-gl";
    canvas.setAttribute("aria-hidden", "true");
    Object.assign(canvas.style, {
      position: "fixed",
      inset: "0",
      width: "100%",
      height: "100%",
      zIndex: "0",
      pointerEvents: "none",
    });
    const main = cards[0].card.closest("main");
    if (main?.parentElement) main.parentElement.insertBefore(canvas, main);
    else document.body.prepend(canvas);

    gl = canvas.getContext("webgl", {
      alpha: true,
      premultipliedAlpha: true,
      antialias: false,
      depth: false,
      stencil: false,
    });
    if (!gl) throw new Error("no WebGL");
    canvas.addEventListener("webglcontextlost", (event) => {
      event.preventDefault();
      fail("WebGL context lost");
    });

    const program = gl.createProgram()!;
    gl.attachShader(program, compile(gl.VERTEX_SHADER, VERTEX));
    gl.attachShader(program, compile(gl.FRAGMENT_SHADER, FRAGMENT));
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS))
      throw new Error(gl.getProgramInfoLog(program) ?? "program didn't link");
    gl.useProgram(program);
    loc = {
      pos: gl.getAttribLocation(program, "a_pos"),
      uv: gl.getAttribLocation(program, "a_uv"),
      base: gl.getUniformLocation(program, "u_base"),
      live: gl.getUniformLocation(program, "u_live"),
      liveRect: gl.getUniformLocation(program, "u_liveRect"),
      hasLive: gl.getUniformLocation(program, "u_hasLive"),
    };
    gl.uniform1i(loc.base, 0);
    gl.uniform1i(loc.live, 1);
    gl.enableVertexAttribArray(loc.pos);
    gl.enableVertexAttribArray(loc.uv);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.clearColor(0, 0, 0, 0);
    maxTexture = Math.min(gl.getParameter(gl.MAX_TEXTURE_SIZE) as number, 8192);

    for (const card of cards) {
      card.texture = texture();
      card.liveTexture = texture();
      card.positionBuffer = gl.createBuffer();
      card.uvBuffer = gl.createBuffer();
      card.indexBuffer = gl.createBuffer();
    }

    // The canvas covers the same box as the grid's, so the warp is centred
    // in the same place.
    new ResizeObserver(resize).observe(canvas);
    resize();
  }

  function texture() {
    const t = gl!.createTexture();
    gl!.bindTexture(gl!.TEXTURE_2D, t);
    gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_MIN_FILTER, gl!.LINEAR);
    gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_MAG_FILTER, gl!.LINEAR);
    gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_WRAP_S, gl!.CLAMP_TO_EDGE);
    gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_WRAP_T, gl!.CLAMP_TO_EDGE);
    return t;
  }

  function resize() {
    if (!canvas || !gl) return;
    dpr = window.devicePixelRatio || 1;
    vw = canvas.clientWidth;
    vh = canvas.clientHeight;
    canvas.width = Math.round(vw * dpr);
    canvas.height = Math.round(vh * dpr);
    gl.viewport(0, 0, canvas.width, canvas.height);
    drewLast = true;
    schedule();
  }

  // The mesh: (cols + 1) × (rows + 1) vertices over the target, with
  // texture coordinates fixed and positions rewritten every frame.
  function buildMesh(card: Card) {
    const cols = Math.max(4, Math.ceil(card.w / CELL));
    const rows = Math.max(4, Math.ceil(card.h / CELL));
    if (cols === card.cols && rows === card.rows) return;
    card.cols = cols;
    card.rows = rows;
    const count = (cols + 1) * (rows + 1);
    card.positions = new Float32Array(count * 2);
    const uvs = new Float32Array(count * 2);
    for (let j = 0; j <= rows; j++)
      for (let i = 0; i <= cols; i++) {
        const k = (j * (cols + 1) + i) * 2;
        uvs[k] = i / cols;
        uvs[k + 1] = j / rows;
      }
    const indices = new Uint16Array(cols * rows * 6);
    let n = 0;
    for (let j = 0; j < rows; j++)
      for (let i = 0; i < cols; i++) {
        const a = j * (cols + 1) + i;
        const b = a + cols + 1;
        indices.set([a, a + 1, b, a + 1, b + 1, b], n);
        n += 6;
      }
    card.indexCount = n;
    gl!.bindBuffer(gl!.ARRAY_BUFFER, card.uvBuffer);
    gl!.bufferData(gl!.ARRAY_BUFFER, uvs, gl!.STATIC_DRAW);
    gl!.bindBuffer(gl!.ARRAY_BUFFER, card.positionBuffer);
    gl!.bufferData(gl!.ARRAY_BUFFER, card.positions.byteLength, gl!.DYNAMIC_DRAW);
    gl!.bindBuffer(gl!.ELEMENT_ARRAY_BUFFER, card.indexBuffer);
    gl!.bufferData(gl!.ELEMENT_ARRAY_BUFFER, indices, gl!.STATIC_DRAW);
  }

  // Captures can't run mid-scroll, so they wait for it to stop.
  function scheduleCapture() {
    if (failed || !motion.matches) return;
    clearTimeout(captureTimer);
    const wait = lastScroll + SCROLL_IDLE - performance.now();
    captureTimer = window.setTimeout(
      () => {
        if (performance.now() - lastScroll < SCROLL_IDLE) scheduleCapture();
        else for (const card of cards) if (card.stale) capture(card);
      },
      Math.max(wait, 0),
    );
  }

  async function capture(card: Card) {
    if (card.capturing || failed) return;
    card.capturing = true;
    card.stale = false;
    try {
      const { toCanvas, getFontEmbedCSS } = await import("html-to-image");
      const { target } = card;

      // Measure the target untransformed (the intro card tilts on hover).
      const transform = target.style.transform;
      const transition = target.style.transition;
      target.style.transition = "none";
      target.style.transform = "none";
      const cardBox = card.card.getBoundingClientRect();
      const box = target.getBoundingClientRect();
      card.live = target.querySelector("canvas");
      const liveBox = card.live?.getBoundingClientRect();
      target.style.transform = transform;
      target.style.transition = transition;

      const w = box.width;
      const h = box.height;
      if (!w || !h) return;
      const scale = Math.min(
        Math.max(dpr, MIN_CAPTURE_SCALE),
        maxTexture / w,
        maxTexture / h,
      );

      // Fonts are embedded (as data URLs) once and reused.
      fontEmbedCSS ??= await getFontEmbedCSS(target);
      const image = await toCanvas(target, {
        pixelRatio: scale,
        width: w,
        height: h,
        fontEmbedCSS,
        // Canvases are drawn live instead.
        filter: (node) => !(node instanceof HTMLCanvasElement),
        style: {
          opacity: "1",
          transform: "none",
          transition: "none",
          margin: "0",
        },
      });
      if (failed || !gl) return;

      card.x = box.left - cardBox.left;
      card.y = box.top - cardBox.top;
      card.w = w;
      card.h = h;
      card.liveRect = liveBox
        ? [
            (liveBox.left - box.left) / w,
            (liveBox.top - box.top) / h,
            (liveBox.right - box.left) / w,
            (liveBox.bottom - box.top) / h,
          ]
        : [0, 0, 0, 0];
      buildMesh(card);
      gl.bindTexture(gl.TEXTURE_2D, card.texture);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
      card.liveWidth = 0;
      card.liveHeight = 0;
      card.ready = true;
      card.card.dataset.bowlGl = "ready";
      schedule();
    } catch (error) {
      fail(error);
    } finally {
      card.capturing = false;
    }
  }

  // How far a card is from rest, in px along the scroll. A card shorter
  // than the viewport rests centred in it; a taller one, such as the intro,
  // rests while it covers the viewport.
  function offset(top: number, height: number) {
    if (height < vh) return top + height / 2 - vh / 2;
    if (top > 0) return top;
    if (top + height < vh) return top + height - vh;
    return 0;
  }

  // Moves the card's vertices; false if the copy shouldn't show.
  function place(card: Card) {
    const box = card.card.getBoundingClientRect();
    const distance = offset(box.top, box.height);
    // Snapped to device pixels, as the HTML's edges are.
    const left = Math.round((box.left + card.x) * dpr) / dpr;
    const top = Math.round((box.top + card.y) * dpr) / dpr;
    if (
      Math.abs(distance) <= THRESHOLD ||
      top > vh * 1.5 ||
      top + card.h < -vh * 0.5
    )
      return false;
    // Bend from the threshold rather than from rest, easing in over the
    // first EASE px, so the copy is the HTML to within a few hundredths of
    // a pixel when they swap, even a whole pixel past the threshold. (From
    // rest, a phone-sized card is already bent by about half the distance.)
    const past = Math.abs(distance) - THRESHOLD;
    const eased = past < EASE ? (past * past) / (2 * EASE) : past - EASE / 2;
    const d = Math.sign(distance) * eased;
    const { cols, rows, positions, curve } = card;
    const cx = vw / 2;
    const cy = vh / 2;
    let k = 0;
    for (let j = 0; j <= rows; j++) {
      const y = top + (card.h * j) / rows;
      // Where this row of points was at the threshold (eased).
      const restY = y - d;
      for (let i = 0; i <= cols; i++) {
        const x = left + (card.w * i) / cols;
        const now = bowlScale(x, y, vw, vh, curve);
        const rest = bowlScale(x, restY, vw, vh, curve);
        // The grid's displacement here minus its displacement back there.
        const px = x + (x - cx) * (now - rest);
        const py = y + (y - cy) * (now - 1) - (restY - cy) * (rest - 1);
        positions[k++] = (px / vw) * 2 - 1;
        positions[k++] = 1 - (py / vh) * 2;
      }
    }
    return true;
  }

  function draw(card: Card) {
    const g = gl!;
    const l = loc!;
    g.bindBuffer(g.ARRAY_BUFFER, card.positionBuffer);
    g.bufferSubData(g.ARRAY_BUFFER, 0, card.positions);
    g.vertexAttribPointer(l.pos, 2, g.FLOAT, false, 0, 0);
    g.bindBuffer(g.ARRAY_BUFFER, card.uvBuffer);
    g.vertexAttribPointer(l.uv, 2, g.FLOAT, false, 0, 0);
    g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, card.indexBuffer);

    g.activeTexture(g.TEXTURE0);
    g.bindTexture(g.TEXTURE_2D, card.texture);
    const live = card.live;
    const hasLive = !!live && live.width > 0 && live.height > 0;
    g.uniform1f(l.hasLive, hasLive ? 1 : 0);
    if (hasLive) {
      g.activeTexture(g.TEXTURE1);
      g.bindTexture(g.TEXTURE_2D, card.liveTexture);
      // Same size as last frame: update in place rather than reallocate.
      if (live.width === card.liveWidth && live.height === card.liveHeight)
        g.texSubImage2D(g.TEXTURE_2D, 0, 0, 0, g.RGBA, g.UNSIGNED_BYTE, live);
      else {
        g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, live);
        card.liveWidth = live.width;
        card.liveHeight = live.height;
      }
      const r = card.liveRect;
      g.uniform4f(l.liveRect, r[0], r[1], r[2], r[3]);
    }
    g.drawElements(g.TRIANGLES, card.indexCount, g.UNSIGNED_SHORT, 0);
  }

  function render() {
    frame = 0;
    if (!gl || failed || !motion.matches) return;
    let drawing = false;
    for (const card of cards) {
      const copy = card.ready && place(card);
      if (copy) {
        if (!drawing) {
          gl.clear(gl.COLOR_BUFFER_BIT);
          drawing = true;
        }
        draw(card);
      }
      show(card, copy);
    }
    if (!drawing && drewLast) gl.clear(gl.COLOR_BUFFER_BIT);
    drewLast = drawing;
    // While a copy shows, keep drawing every frame so its live canvas
    // (the logo ring) keeps animating.
    if (drawing) frame = requestAnimationFrame(render);
  }

  function schedule() {
    if (!frame && gl && !failed && motion.matches)
      frame = requestAnimationFrame(render);
  }

  function start() {
    if (failed || !motion.matches) return;
    try {
      if (!gl) setup();
    } catch (error) {
      fail(error);
      return;
    }
    canvas!.hidden = false;
    if (!observer) {
      // Recapture when a card changes size (not on every viewport resize:
      // the mobile toolbar resizes the viewport while scrolling).
      observer = new ResizeObserver((entries) => {
        for (const entry of entries)
          for (const card of cards)
            if (card.target === entry.target || card.card === entry.target)
              card.stale = true;
        scheduleCapture();
      });
      for (const card of cards) {
        observer.observe(card.target);
        observer.observe(card.card);
      }
    }
    for (const card of cards) card.stale = true;
    scheduleCapture();
    schedule();
  }

  window.addEventListener(
    "scroll",
    () => {
      lastScroll = performance.now();
      schedule();
    },
    { passive: true },
  );
  dark.addEventListener("change", () => {
    for (const card of cards) card.stale = true;
    scheduleCapture();
  });
  motion.addEventListener("change", () => (motion.matches ? start() : stop()));

  // The first capture waits for the page and its fonts to load.
  const ready = () => document.fonts.ready.then(start);
  if (document.readyState === "complete") ready();
  else window.addEventListener("load", ready, { once: true });
}
