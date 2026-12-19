/** Half the size of a body at a height, in tiles. */
export interface BodySize {
  /** From the middle to the side. */
  width: number;
  /** From the middle to the front and the back. */
  depth: number;
}

export interface BodyShape {
  shoulders: BodySize;
  waist: BodySize;
  hips: BodySize;
  thighs: BodySize;
  /** How far each leg is from the middle, in tiles. */
  legDistance: number;
  /** How far the arms are held away from the body, in degrees, to hang next to the hips instead of in them. */
  armAngle: number;
}

/**
 * The shapes that players choose from. Read the rules on them in CONVENTIONS.md. Saved looks store the index, so only
 * add new ones at the end.
 */
export const BODY_SHAPES: BodyShape[] = [
  {
    shoulders: { width: 0.255, depth: 0.14 },
    waist: { width: 0.22, depth: 0.14 },
    hips: { width: 0.2, depth: 0.14 },
    thighs: { width: 0.1, depth: 0.105 },
    legDistance: 0.105,
    armAngle: 0,
  },
  {
    shoulders: { width: 0.28, depth: 0.16 },
    waist: { width: 0.29, depth: 0.2 },
    hips: { width: 0.27, depth: 0.18 },
    thighs: { width: 0.125, depth: 0.13 },
    legDistance: 0.135,
    armAngle: 4,
  },
  {
    shoulders: { width: 0.195, depth: 0.13 },
    waist: { width: 0.165, depth: 0.125 },
    hips: { width: 0.265, depth: 0.155 },
    thighs: { width: 0.125, depth: 0.12 },
    legDistance: 0.13,
    armAngle: 9,
  },
  {
    shoulders: { width: 0.23, depth: 0.15 },
    waist: { width: 0.245, depth: 0.19 },
    hips: { width: 0.31, depth: 0.2 },
    thighs: { width: 0.145, depth: 0.135 },
    legDistance: 0.15,
    armAngle: 9,
  },
];
