// Builds the favicons in public/ from the logo (Figma: Logo, node 7:25). Run
// `npm run favicons` after changing it; don't edit the images by hand.
//
// The tab icons are transparent, with the triangle and small circle cut out of
// the disc. favicon.svg is black, or white in dark mode. An .ico can't switch,
// so favicon.ico is a mid grey that shows on light and dark tabs, and the
// script in src/components/head.astro swaps it for the black or white one, for
// Safari, which takes the .ico over the SVG.
import { writeFile } from "node:fs/promises";
import sharp from "sharp";

// The disc (centre 132.877, radius 131.5), then the triangle and the circle.
// With fill-rule="evenodd", the last two are holes.
const PATH =
  "M1.377 132.877a131.5 131.5 0 1 0 263 0a131.5 131.5 0 1 0 -263 0Z" +
  "M63.7683 64H198.768L130.414 130.646L63.7683 199V64Z" +
  "M129.3972 165.435a36.2138 36.2138 0 1 0 72.4276 0a36.2138 36.2138 0 1 0 -72.4276 0Z";
const SIZE = 263;
const START = 1.377;

// At least 3:1 on white and on dark tabs up to about #3c3c3c.
const GREY = "#888";

// `pad` is the space around the disc, in the logo's units.
function logoSvg({ color = "#000", darkColor, background, pad = 0 } = {}) {
  const start = +(START - pad).toFixed(3);
  const side = SIZE + 2 * pad;
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${start} ${start} ${side} ${side}">`,
    darkColor &&
      `<style>@media (prefers-color-scheme: dark) { path { fill: ${darkColor} } }</style>`,
    background &&
      `<rect x="${start}" y="${start}" width="${side}" height="${side}" fill="${background}"/>`,
    `<path d="${PATH}" fill="${color}" fill-rule="evenodd"/>`,
    "</svg>\n",
  ]
    .filter(Boolean)
    .join("\n");
}

// Rendered large, then scaled down.
const png = (svg, size) =>
  sharp(Buffer.from(svg), { density: 288 }).resize(size, size).png().toBuffer();

// An .ico holding 16 and 32 px PNGs.
async function ico(color) {
  const sizes = [16, 32];
  const images = await Promise.all(sizes.map((size) => png(logoSvg({ color }), size)));
  const head = Buffer.alloc(6 + 16 * images.length);
  head.writeUInt16LE(1, 2); // type: icon
  head.writeUInt16LE(images.length, 4);
  let offset = head.length;
  images.forEach((image, i) => {
    const at = 6 + 16 * i;
    head.writeUInt8(sizes[i], at);
    head.writeUInt8(sizes[i], at + 1);
    head.writeUInt16LE(1, at + 4); // colour planes
    head.writeUInt16LE(32, at + 6); // bits per pixel
    head.writeUInt32LE(image.length, at + 8);
    head.writeUInt32LE(offset, at + 12);
    offset += image.length;
  });
  return Buffer.concat([head, ...images]);
}

const files = {
  "favicon.svg": logoSvg({ darkColor: "#fff" }),
  "favicon.ico": await ico(GREY),
  "favicon-black.ico": await ico("#000"),
  "favicon-white.ico": await ico("#fff"),
  // On white, since iOS fills transparent areas with black, and inset from the
  // corners it rounds off.
  "apple-touch-icon.png": await png(logoSvg({ background: "#fff", pad: 50 }), 180),
};

for (const [name, data] of Object.entries(files)) {
  await writeFile(new URL(`../public/${name}`, import.meta.url), data);
  console.log(`public/${name}`);
}
