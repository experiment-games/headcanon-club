import { mixColours } from '../../drawing/colour';
import type { Point3D } from '../../types';
import { addPole } from '../beamShape';
import type { ShapeBuilder, SolidDefinition } from '../definition';
import { DRAIN } from '../drainShape';

/** Where the sign stands on its spots, and where its face is, in tiles. */
const FOOT: Point3D = { x: 0.7, y: 1, z: 0 };
const FRONT = FOOT.x + 0.12;
const TOP = 34;

const FRAME = '#2a2740';
const STEAM = '#ffe7a3';

/** Where the sign broke, from its bottom to its top: up to which height, and how far along y the left half goes. */
const CRACK: [top: number, edge: number][] = [
  [6, 1.12],
  [12, 1.04],
  [18, 1.15],
  [24, 1.02],
  [30, 1.1],
  [TOP, 1],
];

/** How wide the crack is, in tiles. */
const GAP = 0.05;

/** A line of light on the face of the sign, from one point along y to another, between two heights. */
type Tube = [start: number, end: number, bottom: number, top: number, colour: string];

/** The frame, the bowl and the steam, as lines of light. */
const TUBES: Tube[] = [
  [0.2, 1.8, 2, 3, DRAIN.cyan],
  [0.2, 1.8, 31, 32, DRAIN.cyan],
  [0.2, 0.26, 3, 31, DRAIN.cyan],
  [1.74, 1.8, 3, 31, DRAIN.cyan],
  [0.55, 1.45, 8, 9.5, DRAIN.pink],
  [0.45, 0.55, 9.5, 16, DRAIN.pink],
  [1.45, 1.55, 9.5, 16, DRAIN.pink],
  [0.4, 1.6, 16, 17.5, DRAIN.pink],
  [0.72, 0.78, 20, 27, STEAM],
  [0.97, 1.03, 20, 27, STEAM],
  [1.22, 1.28, 20, 27, STEAM],
];

/** One half of the sign: its board along the crack, and the parts of the tubes on it, which glow if they still work. */
function addHalf({ startShape, addBox }: ShapeBuilder, isLeft: boolean): void {
  const isOnHalf = (y: number, bottom: number) => {
    const [, edge] = CRACK.find(([top]) => bottom < top) ?? CRACK[CRACK.length - 1];

    return isLeft ? y < edge : y > edge + GAP;
  };

  for (const [index, [top, edge]] of CRACK.entries()) {
    const bottom = index ? CRACK[index - 1][0] : 0;
    startShape();
    addBox(FOOT.x - 0.06, isLeft ? 0.15 : edge + GAP, bottom, FRONT, isLeft ? edge : 1.85, top, FRAME, { bevel: 0.02 });
  }

  for (const [start, end, bottom, top, colour] of TUBES) {
    // A tube only goes as far as the crack, which it crosses at the height of its middle.
    const [, edge] = CRACK.find(([crackTop]) => (bottom + top) / 2 < crackTop)!;
    const from = isLeft ? start : Math.max(start, edge + GAP + 0.02);
    const to = isLeft ? Math.min(end, edge - 0.02) : end;

    if (to - from > 0.03 && isOnHalf((from + to) / 2, bottom)) {
      startShape();
      addBox(FRONT, from, bottom, FRONT + 0.02, to, top, isLeft ? colour : mixColours(colour, FRAME, 0.6), {
        isGlowing: isLeft,
      });
    }
  }
}

/**
 * A big neon sign of a noodle bar that fell into the storm drains and cracked in two. The left half still leans on its
 * frame and glows. The right half broke off and slumped to the side, and its light is out.
 */
export default {
  category: 'scenery',
  isBuilding: true,
  width: 2,
  depth: 2,
  getLight: () => ({ z: 20, position: [1, 0.6], radius: 50, colour: DRAIN.pink, intensity: 0.55 }),
  build(shapes) {
    const { startShape, addBox, turnParts } = shapes;

    // The legs at the back: the one on the left holds, and the one on the right snapped
    startShape();
    addBox(0.2, 0.31, 0, 0.3, 0.39, 22, DRAIN.iron);
    startShape();
    addBox(0.2, 1.61, 0, 0.3, 1.69, 9, DRAIN.iron);
    startShape();
    addBox(0.3, 1.5, 0, 0.62, 1.56, 1.2, DRAIN.iron);

    turnParts(FOOT, { forward: 28 }, () => addHalf(shapes, true));
    turnParts({ ...FOOT, y: 1.85 }, { forward: 40, sideways: -22 }, () => addHalf(shapes, false));

    // A cable that still hangs between the halves
    const cable: Point3D[] = [
      { x: 0.95, y: 1.05, z: 12 },
      { x: 1.12, y: 1.18, z: 5 },
      { x: 1.08, y: 1.32, z: 9 },
    ];
    startShape();
    cable.slice(1).forEach((point, i) => addPole(shapes, [cable[i], point], 0.02, FRAME));

    // Pieces of the tubes on the floor
    for (const [x, y, colour] of [
      [1.35, 1.0, DRAIN.pink],
      [1.55, 1.25, DRAIN.cyan],
      [1.3, 1.45, DRAIN.pink],
    ] as const) {
      startShape();
      addBox(x - 0.05, y - 0.02, 0, x + 0.05, y + 0.02, 0.8, mixColours(colour, FRAME, 0.5));
    }
  },
} satisfies SolidDefinition;
