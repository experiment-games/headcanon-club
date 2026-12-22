import { shadeColour } from '../../drawing/colour';
import type { Vector } from '../../types';
import type { ShapeBuilder, SolidDefinition } from '../definition';

const ROCK = '#9a98ac';
const MOSS = '#5f9e58';
const CRACK = shadeColour(ROCK, -0.45);

/** How far up a lump each of its slices ends, and how much of the outline is left there. */
const SLICES: [height: number, size: number][] = [
  [0.45, 0.92],
  [0.85, 0.72],
  [1, 0.5],
];

interface Lump {
  /** Where it lies on the floor: uneven, but without dents. */
  outline: Vector[];
  /** The point that it gets narrower towards. It is not in the middle, so that one side is steeper. */
  peak: Vector;
  bottom: number;
  top: number;
  shade: number;
}

const LUMPS: Lump[] = [
  {
    outline: [
      [0.24, 0.14],
      [0.6, 0.1],
      [0.86, 0.22],
      [0.95, 0.5],
      [0.8, 0.76],
      [0.42, 0.84],
      [0.12, 0.7],
      [0.06, 0.38],
    ],
    peak: [0.38, 0.42],
    bottom: 0,
    top: 11,
    shade: 0,
  },
  {
    outline: [
      [0.5, 0.52],
      [0.78, 0.5],
      [0.96, 0.66],
      [0.95, 0.84],
      [0.74, 0.96],
      [0.46, 0.94],
      [0.34, 0.82],
      [0.36, 0.64],
    ],
    peak: [0.7, 0.74],
    bottom: 0,
    top: 6,
    shade: 0.08,
  },
  {
    outline: [
      [0.08, 0.72],
      [0.2, 0.7],
      [0.28, 0.78],
      [0.28, 0.9],
      [0.2, 0.96],
      [0.1, 0.96],
      [0.03, 0.9],
      [0.03, 0.78],
    ],
    peak: [0.16, 0.84],
    bottom: 0,
    top: 3,
    shade: -0.08,
  },
];

function shrink(outline: Vector[], [peakX, peakY]: Vector, size: number): Vector[] {
  return outline.map(([x, y]) => [peakX + (x - peakX) * size, peakY + (y - peakY) * size]);
}

/** Adds a lump of rock with flat sides, which get less steep towards the top. */
function addLump({ startShape, addPrism }: ShapeBuilder, { outline, peak, bottom, top, shade }: Lump): void {
  const colour = shadeColour(ROCK, shade);
  let lower = outline;
  let lowerZ = bottom;
  startShape();

  for (const [height, size] of SLICES) {
    const upper = shrink(outline, peak, size);
    const upperZ = bottom + Math.round((top - bottom) * height);
    addPrism(lower, upper, lowerZ, upperZ, colour);
    lower = upper;
    lowerZ = upperZ;
  }
}

export default {
  category: 'scenery',
  width: 1,
  depth: 1,
  build(shapes) {
    const { addMark } = shapes;
    const [large, ...small] = LUMPS;

    addLump(shapes, large);
    addMark({ x: 0.36, y: 0.4, z: 11 }, 5, 2, MOSS);
    addMark({ x: 0.36, y: 0.4, z: 11 }, 3, 1, MOSS, [-1, 1]);
    addMark({ x: 0.2, y: 0.5, z: 7 }, 2, 2, MOSS);
    addMark({ x: 0.9, y: 0.36, z: 7 }, 1, 2, CRACK);
    addMark({ x: 0.9, y: 0.36, z: 7 }, 1, 2, CRACK, [0, 1]);
    addMark({ x: 0.9, y: 0.36, z: 7 }, 1, 2, CRACK, [-1, 3]);
    addMark({ x: 0.14, y: 0.3, z: 7 }, 1, 2, CRACK);
    addMark({ x: 0.14, y: 0.3, z: 7 }, 1, 2, CRACK, [0, 1]);
    addMark({ x: 0.14, y: 0.3, z: 7 }, 1, 2, CRACK, [1, 3]);

    for (const lump of small) {
      addLump(shapes, lump);
    }
  },
} satisfies SolidDefinition;
