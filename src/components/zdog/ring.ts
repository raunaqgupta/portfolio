// The ring of text around the homepage logo, as Zdog shapes so it can tilt
// round the logo in 3D. Geometry comes from layoutRing; the text's length is
// known exactly because the letters are our own glyphs.
//
// The text is printed twice, in two inks, the second turned a touch round the
// centre so the two don't quite line up, as in the Figma illustration.

import Zdog from "zdog";
import type { VectorOptions } from "zdog";
import { glyphPath, GLYPHS, TRACKING, wordWidth } from "./glyphs";
import { layoutRing, type RingLayout } from "../logoRing.layout";

export interface RingOptions {
  /** Runs once round the ring; its end meets its start after a word space. */
  text: string;
  capHeight: number;
  /** Line width of the letters. */
  weight: number;
  logoGap: number;
  /** Where the text starts, in turns clockwise from 12 o'clock. */
  start: number;
  /** How far the second ink is turned from the first, in degrees clockwise. */
  shift: number;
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

/** The text with the word space that closes the loop, end to end. */
const loop = (text: string) => `${text} `;

export function measureRing(options: RingOptions): RingMeasure {
  const layout = layoutRing({
    // Every glyph, the last included, is followed by the tracking.
    textWidth: (wordWidth(loop(options.text)) + TRACKING) * options.capHeight,
    logoGap: options.logoGap,
    textHeight: options.capHeight,
  });

  // The farthest any ink gets from the centre: every path point of every
  // letter (arc corners bound their arcs) plus half the stroke. The ring and
  // its second ink both turn about its centre, so this is the reach at any
  // angle.
  let reach = layout.r;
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
  const { text, capHeight, start } = options;
  const { r } = layout;
  const placed: { char: string; x: number; y: number; theta: number }[] = [];
  // Arc length s is measured clockwise from 9 o'clock; 12 o'clock is a
  // quarter turn on.
  let s = (0.25 + start) * 2 * Math.PI * r;
  [...text].forEach((char) => {
    const w = GLYPHS[char.toUpperCase()].width * capHeight;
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
  /** One colour per ink; the second is drawn over the first. */
  setColors(colors: [string, string]): void;
}

export function addRing(
  addTo: Zdog.Anchor,
  options: RingOptions,
  layout: RingLayout,
): RingModel {
  const { capHeight, weight, shift } = options;
  const anchor = new Zdog.Anchor({ addTo });
  const placed = placeLetters(options, layout);

  const inks = [0, shift].map((degrees) => {
    const ink = new Zdog.Anchor({
      addTo: anchor,
      rotate: { z: (degrees * Math.PI) / 180 },
    });
    return placed.map(({ char, x, y, theta }) => {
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
      inks.forEach((letters, i) =>
        letters.forEach((l) => (l.color = colors[i])),
      );
    },
  };
}
