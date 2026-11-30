// The ring of text around the homepage logo, as Zdog shapes so it can tilt
// round the logo in 3D. Geometry comes from layoutRing; the label widths are
// known exactly because the letters are our own glyphs.

import Zdog from "zdog";
import type { VectorOptions } from "zdog";
import { glyphPath, GLYPHS, TRACKING, wordWidth } from "./glyphs";
import { layoutRing, type RingLayout } from "../logoRing.layout";

export interface RingOptions {
  labels: string[];
  capHeight: number;
  /** Line width of the letters. */
  weight: number;
  dot: number;
  gap: number;
  logoGap: number;
}

export interface RingMeasure extends RingLayout {
  /**
   * Width/height of the canvas the ring is drawn on. The layout box (size)
   * only reaches the top of the text, but the letters' stroke and their outer
   * corners reach a little past it, so the canvas bleeds out beyond the box
   * by (canvas - size) / 2 on each side to keep the whole ring in view as it
   * turns.
   */
  canvas: number;
}

export function measureRing(options: RingOptions): RingMeasure {
  const layout = layoutRing({
    labelWidths: options.labels.map((l) => wordWidth(l) * options.capHeight),
    dot: options.dot,
    gap: options.gap,
    logoGap: options.logoGap,
    textHeight: options.capHeight,
  });

  // The farthest any ink gets from the centre: every path point of every
  // letter (arc corners bound their arcs) plus half the stroke, and the dots.
  // The ring spins about its centre, so this is the reach at any angle.
  let reach = layout.r + options.dot / 2;
  for (const { x, y, theta, char } of placeLetters(options, layout)) {
    const turn = theta - Math.PI / 2;
    const cos = Math.cos(turn);
    const sin = Math.sin(turn);
    for (const cmd of glyphPath(char, options.capHeight)) {
      const c = cmd as { move?: VectorOptions; arc?: VectorOptions[] };
      const points = c.move ? [c.move] : c.arc ? c.arc : [cmd as VectorOptions];
      for (const { x: px = 0, y: py = 0 } of points) {
        const d = Math.hypot(x + px * cos - py * sin, y + px * sin + py * cos);
        reach = Math.max(reach, d + options.weight / 2);
      }
    }
  }
  // Plus a pixel for the anti-aliased fringe round the strokes.
  const bleed = Math.max(0, Math.ceil(reach + 1 - layout.size / 2));
  return { ...layout, canvas: layout.size + 2 * bleed };
}

/** Where each letter sits on the ring, and the angle of that point. */
function placeLetters(options: RingOptions, layout: RingLayout) {
  const { labels, capHeight } = options;
  const { r } = layout;
  const placed: { char: string; x: number; y: number; theta: number }[] = [];
  // Arc length s is measured clockwise from 9 o'clock, as in layoutRing.
  labels.forEach((label, i) => {
    const width = wordWidth(label) * capHeight;
    let s = layout.labelOffsets[i] - width / 2;
    [...label].forEach((char) => {
      const w = GLYPHS[char.toUpperCase()].width * capHeight;
      const theta = (s + w / 2) / r;
      placed.push({
        char,
        x: -r * Math.cos(theta),
        y: -r * Math.sin(theta),
        theta,
      });
      s += w + TRACKING * capHeight;
    });
  });
  return placed;
}

interface RingModel {
  /** Spin this about z to turn the text round the ring. */
  anchor: Zdog.Anchor;
  setColors(colors: { text: string; dot: string }): void;
}

export function addRing(
  addTo: Zdog.Anchor,
  options: RingOptions,
  layout: RingLayout,
): RingModel {
  const { capHeight, weight, dot } = options;
  const { size } = layout;
  const anchor = new Zdog.Anchor({ addTo });

  const letters = placeLetters(options, layout).map(({ char, x, y, theta }) => {
    // Turn each letter so its top faces out from the centre.
    const letter = new Zdog.Anchor({
      addTo: anchor,
      translate: { x, y },
      rotate: { z: theta - Math.PI / 2 },
    });
    return new Zdog.Shape({
      addTo: letter,
      path: glyphPath(char, capHeight),
      closed: false,
      stroke: weight,
    });
  });

  // layoutRing places dots in its size × size box; recentre them.
  const c = size / 2;
  const dots = layout.dots.map(
    (d) =>
      new Zdog.Shape({
        addTo: anchor,
        translate: { x: d.x - c, y: d.y - c },
        stroke: dot,
      }),
  );

  return {
    anchor,
    setColors({ text, dot }) {
      letters.forEach((l) => (l.color = text));
      dots.forEach((d) => (d.color = dot));
    },
  };
}
