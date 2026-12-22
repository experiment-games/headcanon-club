import type { SolidDefinition, SurroundingPart } from '../definition';
import { JELLY, JELLY_OPACITY, PUDDLE_OPACITY } from '../jellyShape';
import { addLostButton, addLostDuck } from '../lostThingShape';

const SEAT_HEIGHT = 10;
const COLOUR = JELLY.pink;

/** The jelly is soft, so every part of the seat is round, but flat enough to sit on and lean against. */
const SOFT = { squareness: 3 };

/** Where the jelly slumps out at the foot of the seat: the middle of each lobe, and how wide and high it is. */
const LOBES: [x: number, y: number, radius: number, height: number][] = [
  [0.93, 0.34, 0.1, 2.4],
  [0.95, 0.68, 0.08, 1.8],
  [0.5, 0.97, 0.09, 2],
  [0.16, 0.95, 0.08, 1.6],
  [0.62, 0.03, 0.09, 2],
  [0.04, 0.3, 0.08, 1.8],
];

/** How far the curl on top leans to the side in every frame, in tiles. */
const SWAY = [0, 0.03, 0, -0.03];

/**
 * An armchair of wobbly jelly, with a curl on top of its back. A rubber duck and a button are stuck in it, like the
 * things in the blobs of the storm drains.
 */
export default {
  category: 'seats',
  foundAt: 'activity',
  collectedWith: 'gloopTunnels',
  width: 1,
  depth: 1,
  seats: [[0, 0]],
  seatHeight: SEAT_HEIGHT,
  frameCount: SWAY.length,
  framesPerSecond: 1.6,
  build(shapes, _variant, frame) {
    const { startShape, addJelly } = shapes;
    const sway = SWAY[frame];
    startShape();

    for (const [x, y, radius, height] of LOBES) {
      addJelly({ x, y, z: 0 }, { x: radius, y: radius, z: height }, COLOUR, PUDDLE_OPACITY, { minZ: 0 });
    }

    addLostButton(shapes, { x: 0.8, y: 0.66, z: 1 });
    startShape();
    addJelly({ x: 0.57, y: 0.5, z: 4 }, { x: 0.4, y: 0.36, z: 8 }, COLOUR, JELLY_OPACITY, { minZ: 0 }, SOFT);

    addLostDuck(shapes, { x: 0.2, y: 0.36, z: 13 }, 'back');
    startShape('back');
    addJelly({ x: 0.21, y: 0.5, z: 12 }, { x: 0.2, y: 0.46, z: 17 }, COLOUR, JELLY_OPACITY, { minZ: 0 }, SOFT);

    // The curl is the last to follow when the jelly wobbles
    startShape('back');
    addJelly({ x: 0.21, y: 0.6 + sway, z: 30 }, { x: 0.13, y: 0.15, z: 4.4 }, COLOUR, JELLY_OPACITY);

    const arms: [SurroundingPart, number][] = [
      ['left', 0.12],
      ['right', 0.88],
    ];

    for (const [part, y] of arms) {
      startShape(part);
      addJelly({ x: 0.56, y, z: 6 }, { x: 0.38, y: 0.115, z: 10 }, COLOUR, JELLY_OPACITY, { minZ: 0 }, SOFT);
    }
  },
} satisfies SolidDefinition;
