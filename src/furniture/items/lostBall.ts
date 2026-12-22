import type { SolidDefinition } from '../definition';

const MIDDLE = { x: 0.5, y: 0.5, z: 6 };
const RADII = { x: 0.29, y: 0.29, z: 6 };

/** The colours of the bands of the ball, from one side to the other, and where each ends along y, in tiles. */
const BANDS: [colour: string, end: number][] = [
  ['#ff5f6d', 0.33],
  ['#fffdf6', 0.44],
  ['#ffd23f', 0.56],
  ['#fffdf6', 0.67],
  ['#4fc3ff', 1],
];

/** A beach ball with bands of colour, which rolled down a drain in the street. */
export default {
  category: 'scenery',
  width: 1,
  depth: 1,
  build({ startShape, addBall, addMark }) {
    let start = 0;
    startShape();

    for (const [colour, end] of BANDS) {
      const limits = { minY: start, maxY: end };
      addBall(MIDDLE, RADII, colour, { getLimits: () => limits });
      start = end;
    }

    addMark({ x: MIDDLE.x + 0.12, y: MIDDLE.y - 0.12, z: MIDDLE.z + 4 }, 2, 1, '#ffffff');
  },
} satisfies SolidDefinition;
