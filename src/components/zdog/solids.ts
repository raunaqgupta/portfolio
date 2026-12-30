// Lit solids for Zdog, which only draws flat colours: each solid is a set of
// flat faces, and each face is shaded by how far it turns toward the light.
//
// Zdog also sorts what it draws by the depth of its centre, which goes wrong
// where parts touch. A stack instead lists its parts along one axis and draws
// them from the far end to the near one, which is right from every angle as
// long as the parts don't overlap along that axis.

import Zdog from "zdog";

type Point = { x: number; y: number; z: number };
type Axis = "x" | "y" | "z";
export type Rgb = [number, number, number];

interface Face {
  points: Point[];
  /** Points out of the solid. */
  normal: Point;
}

/** Toward the viewer, from above and to the left. */
const LIGHT = new Zdog.Vector({ x: -0.45, y: -0.65, z: 0.62 });
const SHADOW: Rgb = [38, 14, 78];
const HIGHLIGHT: Rgb = [255, 255, 255];

const mix = (a: Rgb, b: Rgb, t: number) =>
  a.map((v, i) => Math.round(v + (b[i] - v) * t)) as Rgb;

/** A colour lit from full shade (-1) through the plain colour to full light (1). */
function shade(color: Rgb, light: number) {
  const lit = light > 0.35;
  const amount = lit ? (light - 0.35) * 0.55 : (0.35 - light) * 0.5;
  return `rgb(${mix(color, lit ? HIGHLIGHT : SHADOW, amount).join(" ")})`;
}

/** How wide a line drawing's lines are. */
const LINE = 1.1;

/** Builds a symbol's parts, and lights and orders them for each frame. */
export class Solids<Color extends string> {
  /**
   * Draw the solids as lines in their colours, with the lines behind them
   * hidden, instead of as lit faces. Each face is then filled with `ground`,
   * so it covers whatever is behind it.
   */
  lines = false;
  /** The colour behind the symbol, which faces take when drawn as lines. */
  ground = "#fff";
  private faces: { shape: Zdog.Shape; edges: Zdog.Shape; color: Color }[] = [];
  private stacks: { group: Zdog.Group; axis: Axis; parts: Zdog.Anchor[]; reversed: boolean }[] = [];

  /** Parts listed along an axis, from its low end to its high end. */
  stack(addTo: Zdog.Anchor, axis: Axis, build: ((group: Zdog.Group) => void)[]) {
    const group = new Zdog.Group({ addTo });
    build.forEach((part) => part(group));
    this.stacks.push({ group, axis, parts: [...group.children], reversed: false });
    return group;
  }

  private solid(addTo: Zdog.Anchor, color: Color, faces: Face[]) {
    // The faces turned away aren't drawn. The rest of a convex solid never
    // cover each other, so their order doesn't matter.
    const group = new Zdog.Group({ addTo });
    for (const { points, normal } of faces) {
      const shape = new Zdog.Shape({
        addTo: group,
        path: points,
        front: normal,
        backface: false,
        fill: true,
        // Covers the hairline between neighbouring faces.
        stroke: 0.6,
      });
      // The face's edges, for drawing it as lines. They only show from the
      // front too, so the hidden ones go with their face.
      const edges = new Zdog.Shape({
        addTo: group,
        path: [...points, points[0]],
        closed: false,
        front: normal,
        backface: false,
        fill: false,
        stroke: LINE,
        visible: false,
      });
      this.faces.push({ shape, edges, color });
    }
  }

  box(addTo: Zdog.Anchor, color: Color, size: Point, at: Partial<Point> = {}) {
    const { x: w, y: h, z: d } = size;
    const outline = [
      { x: -w / 2, y: -h / 2 },
      { x: w / 2, y: -h / 2 },
      { x: w / 2, y: h / 2 },
      { x: -w / 2, y: h / 2 },
    ];
    this.extrusion(addTo, color, outline, d, at);
  }

  /** A flat outline, clockwise as seen from the front, given a depth. */
  extrusion(
    addTo: Zdog.Anchor,
    color: Color,
    outline: { x: number; y: number }[],
    depth: number,
    { x: ox = 0, y: oy = 0, z: oz = 0 }: Partial<Point> = {},
  ) {
    const at = (p: { x: number; y: number }, z: number) => ({ x: p.x + ox, y: p.y + oy, z: z + oz });
    const near = depth / 2;
    const faces: Face[] = outline.map((a, i) => {
      const b = outline[(i + 1) % outline.length];
      const length = Math.hypot(b.x - a.x, b.y - a.y);
      return {
        points: [at(a, near), at(b, near), at(b, -near), at(a, -near)],
        normal: { x: (b.y - a.y) / length, y: (a.x - b.x) / length, z: 0 },
      };
    });
    // Last, so they cover the sides wherever the outline turns inward.
    faces.push(
      { points: outline.map((p) => at(p, near)), normal: { x: 0, y: 0, z: 1 } },
      { points: outline.map((p) => at(p, -near)), normal: { x: 0, y: 0, z: -1 } },
    );
    this.solid(addTo, color, faces);
  }

  /**
   * A many-sided column along y, from radius r0 at y0 (the top) to r1 at y1.
   * A radius of 0 brings it to a point.
   */
  column(addTo: Zdog.Anchor, color: Color, sides: number, y0: number, r0: number, y1: number, r1: number) {
    const ring = (r: number, y: number) =>
      Array.from({ length: sides }, (_, i) => {
        const a = (i / sides) * Zdog.TAU;
        return { x: r * Math.cos(a), y, z: r * Math.sin(a) };
      });
    const top = ring(r0, y0);
    const bottom = ring(r1, y1);
    const slope = (r1 - r0) * Math.cos(Math.PI / sides);
    const length = Math.hypot(y1 - y0, slope);
    const faces: Face[] = top.map((_, i) => {
      const j = (i + 1) % sides;
      const a = ((i + 0.5) / sides) * Zdog.TAU;
      const out = (y1 - y0) / length;
      return {
        points: [top[i], top[j], bottom[j], bottom[i]],
        normal: { x: Math.cos(a) * out, y: -slope / length, z: Math.sin(a) * out },
      };
    });
    if (r0) faces.push({ points: top, normal: { x: 0, y: -1, z: 0 } });
    if (r1) faces.push({ points: bottom, normal: { x: 0, y: 1, z: 0 } });
    this.solid(addTo, color, faces);
  }

  /** Light every face and order every stack for the angles they're now at. */
  update(palette: Record<Color, Rgb>) {
    for (const { shape, edges, color } of this.faces) {
      edges.visible = this.lines;
      if (this.lines) {
        shape.color = this.ground;
        edges.color = `rgb(${palette[color].join(" ")})`;
        continue;
      }
      const normal = toView(shape, shape.front);
      const light = normal.x * LIGHT.x + normal.y * LIGHT.y + normal.z * LIGHT.z;
      shape.color = shade(palette[color], light);
    }
    for (const stack of this.stacks) {
      const reversed = toView(stack.group, { x: 0, y: 0, z: 0, [stack.axis]: 1 }).z < 0;
      if (reversed === stack.reversed) continue;
      stack.reversed = reversed;
      stack.group.children = reversed ? [...stack.parts].reverse() : [...stack.parts];
      stack.group.updateFlatGraph();
    }
  }
}

/** A direction in a part's own space, as the viewer sees it. */
function toView(item: Zdog.Anchor, direction: Point) {
  const v = new Zdog.Vector(direction);
  for (let at: Zdog.Anchor | undefined = item; at; at = at.addTo) v.rotate(at.rotate);
  return v;
}
