// Geometry for the ring of text around the homepage logo.
//
// The text runs all the way round the circle, so the circumference is exactly
// the length of the text and the radius follows from that. All units are CSS
// pixels.

export interface RingInput {
  /** Length of the text, end to end round the loop. */
  textWidth: number;
  /** Space between the text and the logo. */
  logoGap: number;
  /** Height of the text (cap height), used to size the logo. */
  textHeight: number;
}

export interface RingLayout {
  /** Width/height of the square the ring is drawn in. */
  size: number;
  /** Radius of the circle through the middle of the text. */
  r: number;
  /** Diameter of the logo inside the ring. */
  logo: number;
}

export function layoutRing({
  textWidth,
  logoGap,
  textHeight,
}: RingInput): RingLayout {
  const r = textWidth / (2 * Math.PI);

  // The ring's outer edge is the top of the text; the logo's edge sits logoGap
  // inside the bottom of the text.
  const outer = r + textHeight / 2;
  const size = Math.ceil(2 * outer);
  const logo = 2 * (r - textHeight / 2 - logoGap);

  return { size, r, logo };
}
