// The ring of text around the homepage logo, as Zdog shapes so it can tilt
// round the logo in 3D. Geometry comes from layoutRing; the text's length is
// known exactly because the letters are our own glyphs.
//
// The text is printed twice, in two inks, on two layers a little apart in
// depth: magenta behind, cyan in front. Head on they line up exactly; as the
// ring tilts, the layers part with parallax. The separator dots are doubled
// the same way, each ink's dots on that ink's layer.

import Zdog from "zdog";
import type { VectorOptions } from "zdog";
import { glyphPath, GLYPHS, TRACKING } from "./glyphs";
import { layoutRing, type RingLayout } from "../logoRing.layout";

export interface RingOptions {
  /**
   * Runs once round the ring; its end meets its start after a word space.
   * Each DOT in it is drawn as a separator dot.
   */
  text: string;
  capHeight: number;
  /** Line width of the letters. */
  weight: number;
  /** Diameter of the separator dots. */
  dot: number;
  logoGap: number;
  /** Where the text starts, in turns clockwise from 12 o'clock. */
  start: number;
  /** How far apart the two inks' layers sit in depth (z). */
  depth: number;
  /**
   * The ring's resting tilt, in degrees about x and y, so the two layers
   * show slightly apart even at rest. Drags settle back to it.
   */
  tilt: { x: number; y: number };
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

/** Stands for a separator dot in the ring's text. */
export const DOT = "·";

/** The text with the word space that closes the loop, end to end. */
const loop = (text: string) => `${text} `;

/** Width of one character on the ring, tracking excluded. */
function advance(char: string, options: RingOptions): number {
  if (char === DOT) return options.dot;
  return GLYPHS[char.toUpperCase()].width * options.capHeight;
}

export function measureRing(options: RingOptions): RingMeasure {
  const layout = layoutRing({
    // Every glyph, the last included, is followed by the tracking.
    textWidth: [...loop(options.text)].reduce(
      (sum, char) =>
        sum + advance(char, options) + TRACKING * options.capHeight,
      0,
    ),
    logoGap: options.logoGap,
    textHeight: options.capHeight,
  });

  // The farthest any ink gets from the centre: every path point of every
  // letter (arc corners bound their arcs) plus half the stroke, and the dots.
  // The ring spins about its centre, so this is the reach at any angle. The
  // layers sit depth / 2 off the ring's plane, which a tilt brings into view.
  let reach = layout.r + options.dot / 2 + options.depth / 2;
  for (const { x, y, theta, char } of placeLetters(options, layout)) {
    if (char === DOT) continue;
    const turn = theta - Math.PI / 2;
    const cos = Math.cos(turn);
    const sin = Math.sin(turn);
    for (const cmd of glyphPath(char, options.capHeight)) {
      const c = cmd as { move?: VectorOptions; arc?: VectorOptions[] };
      const points = c.move ? [c.move] : c.arc ? c.arc : [cmd as VectorOptions];
      for (const { x: px = 0, y: py = 0 } of points) {
        const d = Math.hypot(x + px * cos - py * sin, y + px * sin + py * cos);
        reach = Math.max(reach, d + options.weight / 2 + options.depth / 2);
      }
    }
  }
  // Plus a pixel for the anti-aliased fringe round the strokes.
  const bleed = Math.max(0, Math.ceil(reach + 1 - layout.size / 2));
  return { ...layout, canvas: layout.size + 2 * bleed };
}

/** Where each letter sits on the ring, and the angle of that point. */
function placeLetters(options: RingOptions, layout: RingLayout) {
  const { text, capHeight, start } = options;
  const { r } = layout;
  const placed: { char: string; x: number; y: number; theta: number }[] = [];
  // Arc length s is measured clockwise from 9 o'clock; 12 o'clock is a
  // quarter turn on.
  let s = (0.25 + start) * 2 * Math.PI * r;
  [...text].forEach((char) => {
    const w = advance(char, options);
    const theta = (s + w / 2) / r;
    if (char !== " ") {
      placed.push({
        char,
        x: -r * Math.cos(theta),
        y: -r * Math.sin(theta),
        theta,
      });
    }
    s += w + TRACKING * capHeight;
  });
  return placed;
}

interface RingModel {
  /** Spin this about z to turn the text round the ring. */
  anchor: Zdog.Anchor;
  /** One colour per ink; the second is in front of the first. */
  setColors(colors: { inks: [string, string] }): void;
}

export function addRing(
  addTo: Zdog.Anchor,
  options: RingOptions,
  layout: RingLayout,
): RingModel {
  const { capHeight, weight, depth, dot } = options;
  const anchor = new Zdog.Anchor({ addTo });
  const placed = placeLetters(options, layout);

  // Magenta behind, cyan in front, letters and dots alike. Neither layer is
  // turned relative to the other, so head on they overlap exactly.
  const inks = [-depth / 2, depth / 2].map((z) => {
    const ink = new Zdog.Anchor({ addTo: anchor, translate: { z } });
    return placed.map(({ char, x, y, theta }) => {
      if (char === DOT) {
        return new Zdog.Shape({ addTo: ink, translate: { x, y }, stroke: dot });
      }
      // Turn each letter so its top faces out from the centre.
      const letter = new Zdog.Anchor({
        addTo: ink,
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
  });

  return {
    anchor,
    setColors(colors) {
      inks.forEach((shapes, i) =>
        shapes.forEach((shape) => (shape.color = colors.inks[i])),
      );
    },
  };
}
