// The alternate home page's symbols (#407), one for each section after the
// introduction, which has the logo and its ring. All are in the logo's
// colours: its dark (light in dark mode), and the ring's magenta and cyan.
// Each fits in a circle of radius 76 round the origin.

import Zdog from "zdog";
import { Solids, type Rgb } from "./solids";

type Ink = "ink" | "magenta" | "cyan" | "paper";
export type Palette = Record<Ink, Rgb>;
type Build = (solids: Solids<Ink>, addTo: Zdog.Anchor) => ((time: number) => void) | void;

interface SymbolSpec {
  /** Turns all the way round, or sways either side of the front. */
  motion: "turn" | "sway";
  /** The resting tilt about x, in degrees: negative looks down on it. */
  tilt: number;
  /** Where it starts about y, in degrees. */
  from: number;
  /** Adds the parts; may return a function that moves them, given seconds. */
  build: Build;
}

/** A rounded rectangle with a speech bubble's tail at its lower left. */
function bubble(w: number, h: number, r: number) {
  const corner = (cx: number, cy: number, from: number) =>
    Array.from({ length: 9 }, (_, i) => {
      const a = ((from + i / 8) * Math.PI) / 2;
      return { x: cx + r * Math.cos(a), y: cy + r * Math.sin(a) };
    });
  const x = w / 2 - r;
  const y = h / 2 - r;
  return [
    ...corner(-x, -y, 2),
    ...corner(x, -y, 3),
    ...corner(x, y, 0),
    { x: -4, y: h / 2 },
    { x: -30, y: h / 2 + 22 },
    { x: -28, y: h / 2 },
    ...corner(-x, y, 1),
  ];
}

const disc = (r: number) =>
  Array.from({ length: 20 }, (_, i) => {
    const a = (i / 20) * Zdog.TAU;
    return { x: r * Math.cos(a), y: r * Math.sin(a) };
  });

export const SYMBOLS = {
  // Building blocks: two side by side with a third on top.
  projects: {
    motion: "turn",
    tilt: -26,
    from: -50,
    build(s, addTo) {
      const block = { x: 46, y: 46, z: 46 };
      s.stack(addTo, "y", [
        (g) => s.box(g, "magenta", block, { y: -24 }),
        (g) =>
          s.stack(g, "x", [
            (g) => s.box(g, "ink", block, { x: -24, y: 24 }),
            (g) => s.box(g, "cyan", block, { x: 24, y: 24 }),
          ]),
      ]);
    },
  },

  // A portfolio case: a lid and a base round a dark seam, a clasp on both
  // sides and a handle.
  portfolio: {
    motion: "sway",
    tilt: -18,
    from: -28,
    build(s, addTo) {
      s.stack(addTo, "y", [
        (g) => s.box(g, "ink", { x: 42, y: 7, z: 9 }, { y: -48 }),
        (g) =>
          s.stack(g, "x", [
            (g) => s.box(g, "ink", { x: 7, y: 14, z: 9 }, { x: -17.5, y: -37.5 }),
            (g) => s.box(g, "ink", { x: 7, y: 14, z: 9 }, { x: 17.5, y: -37.5 }),
          ]),
        (g) =>
          s.stack(g, "z", [
            (g) => s.box(g, "cyan", { x: 18, y: 18, z: 4 }, { y: 1, z: -21 }),
            (g) =>
              s.stack(g, "y", [
                (g) => s.box(g, "magenta", { x: 112, y: 29, z: 36 }, { y: -16 }),
                (g) => s.box(g, "ink", { x: 110, y: 5, z: 34 }, { y: 1 }),
                (g) => s.box(g, "magenta", { x: 112, y: 43, z: 36 }, { y: 25 }),
              ]),
            (g) => s.box(g, "cyan", { x: 18, y: 18, z: 4 }, { y: 1, z: 21 }),
          ]),
      ]);
    },
  },

  // The timeline: its diamonds on a rod.
  work: {
    motion: "turn",
    tilt: -14,
    from: 20,
    build(s, addTo) {
      const rod = (g: Zdog.Anchor, y0: number, y1: number) => s.column(g, "ink", 10, y0, 2.5, y1, 2.5);
      const diamond = (color: Ink, y: number, r: number) => [
        (g: Zdog.Anchor) => s.column(g, color, 4, y - r, 0, y, r),
        (g: Zdog.Anchor) => s.column(g, color, 4, y, r, y + r, 0),
      ];
      s.stack(addTo, "y", [
        (g) => rod(g, -74, -64),
        ...diamond("cyan", -44, 21),
        ...diamond("magenta", 0, 21),
        ...diamond("ink", 44, 21),
        (g) => rod(g, 64, 74),
      ]);
    },
  },

  // A pencil, point down, that rolls as it sways.
  blog: {
    motion: "sway",
    tilt: -12,
    from: 14,
    build(s, addTo) {
      const lean = new Zdog.Anchor({ addTo, rotate: { z: Zdog.TAU * 0.1 } });
      const pencil = new Zdog.Anchor({ addTo: lean });
      s.stack(pencil, "y", [
        (g) => s.column(g, "magenta", 24, -72, 12, -58, 13),
        (g) => s.column(g, "ink", 24, -58, 13.5, -46, 13.5),
        (g) => s.column(g, "cyan", 6, -46, 15, 36, 15),
        (g) => s.column(g, "paper", 24, 36, 13.5, 62, 4.5),
        (g) => s.column(g, "ink", 24, 62, 4.5, 74, 0),
      ]);
      return (time) => (pencil.rotate.y = time * 0.5);
    },
  },

  // A speech bubble, with its three dots on both sides.
  notes: {
    motion: "sway",
    tilt: -12,
    from: -24,
    build(s, addTo) {
      const dots = (z: number) => (g: Zdog.Anchor) =>
        s.stack(g, "x", [-26, 0, 26].map((x) => (g) => s.extrusion(g, "ink", disc(7.5), 5, { x, y: -8, z })));
      s.stack(addTo, "z", [
        dots(-15.5),
        (g) => s.extrusion(g, "cyan", bubble(118, 80, 20), 26, { y: -8 }),
        dots(15.5),
      ]);
    },
  },
} satisfies Record<string, SymbolSpec>;

export type SymbolName = keyof typeof SYMBOLS;
export const getSymbol = (name: string): SymbolSpec => SYMBOLS[name as SymbolName];
