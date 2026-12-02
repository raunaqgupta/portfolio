// Renders the home page's background pattern (src/components/gridBackground.astro,
// as configured in src/pages/index.astro) to PNGs at LinkedIn banner size.
//
// It loads the built site in headless Chromium, hides everything except the
// grid canvas and screenshots it, so the colours, cell size, fill and bowl
// warp come straight from the site's own code. Math.random is seeded and the
// clock is faked, so runs come out nearly the same; a few filled cells can
// still differ between runs, as the animation is driven by frame timing.
//
// Usage (from the repo root):
//   npm run build
//   node scripts/render-background-pattern.mjs
//
// Needs Playwright with Chromium (`npm i -D playwright && npx playwright install chromium`
// if it isn't already available). Output goes to exports/background-pattern/.

import { createServer } from "node:http";
import { readFile, mkdir } from "node:fs/promises";
import { extname, join, resolve } from "node:path";
import { createRequire } from "node:module";

// require() so a globally installed Playwright (NODE_PATH) also works.
const { chromium } = createRequire(import.meta.url)("playwright");

const ROOT = resolve(import.meta.dirname, "..");
const DIST = join(ROOT, "dist");
const OUT = join(ROOT, "exports", "background-pattern");
const WIDTH = 1584;
const HEIGHT = 396;
const SCALES = [1, 2];
const SCHEMES = ["light", "dark"];
const SEED = 311;
// Long enough for the animated cells to reach their steady-state density.
const RUN_MS = 6000;

const TYPES = {
  ".html": "text/html",
  ".js": "text/javascript",
  ".css": "text/css",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".woff2": "font/woff2",
  ".json": "application/json",
};

// Minimal static server for dist/, since module scripts don't load from file://.
const server = createServer(async (req, res) => {
  let path = decodeURIComponent(new URL(req.url, "http://x").pathname);
  if (path.endsWith("/")) path += "index.html";
  const file = join(DIST, path);
  if (!file.startsWith(DIST)) return res.writeHead(403).end();
  try {
    const body = await readFile(file);
    res.writeHead(200, { "content-type": TYPES[extname(file)] ?? "application/octet-stream" });
    res.end(body);
  } catch {
    res.writeHead(404).end();
  }
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const url = `http://127.0.0.1:${server.address().port}/`;

await mkdir(OUT, { recursive: true });
const browser = await chromium.launch();
try {
  for (const scheme of SCHEMES) {
    for (const scale of SCALES) {
      const page = await browser.newPage({
        viewport: { width: WIDTH, height: HEIGHT },
        deviceScaleFactor: scale,
        colorScheme: scheme,
        reducedMotion: "no-preference",
      });
      await page.clock.install({ time: 0 });
      // Seed Math.random (mulberry32) so the filled cells are repeatable.
      await page.addInitScript((seed) => {
        let a = seed >>> 0;
        Math.random = () => {
          a = (a + 0x6d2b79f5) >>> 0;
          let t = a;
          t = Math.imul(t ^ (t >>> 15), t | 1);
          t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
          return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
        };
      }, SEED);
      await page.goto(url, { waitUntil: "load" });
      // Show only the page background and the grid canvas.
      await page.addStyleTag({
        content: `body > :not(.grid-background) { display: none !important; }`,
      });
      await page.clock.runFor(RUN_MS);
      const file = join(OUT, `background-pattern-${scheme}-${WIDTH * scale}x${HEIGHT * scale}.png`);
      await page.screenshot({ path: file });
      console.log(file);
      await page.close();
    }
  }
} finally {
  await browser.close();
  server.close();
}
