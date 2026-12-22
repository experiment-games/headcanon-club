import { shadeColour } from '../../drawing/colour';
import type { ShapeBuilder, SolidDefinition } from '../definition';
import {
  addBricks,
  addCoping,
  addHangingMoss,
  addMoss,
  addWallLamp,
  DRAIN,
  getLampLight,
  WALL_BAND,
  WALL_TOPS,
  type WallPart,
} from '../drainShape';

/** The wall goes from edge to edge along y, so that walls next to each other are one. */
const WALL: WallPart = { ...WALL_BAND, start: 0, end: 1, top: WALL_TOPS.high };

/** The opening of the window: where it is along the wall, in tiles, and how high, in pixels. */
const WINDOW = { start: 0.25, end: 0.75, bottom: 24, top: 40 };

const LAMP_HEIGHT = 33;

/** What a wall has on it, and where its bricks are left out for that. */
interface Detail {
  listStretches?: (z: number) => [from: number, to: number][];
  /** How thick the moss at its foot is, from 0 to 1. */
  moss?: number;
  add?: (shapes: ShapeBuilder) => void;
}

/** A round pipe that sticks out of the wall, out of which gloop drips into a puddle. */
function addOutlet({ startShape, addCylinder, addBox, addBall, addMark, turnParts }: ShapeBuilder): void {
  const mouth = { x: WALL.front, y: 0.5, z: 25 };
  turnParts(mouth, { forward: -90 }, () => {
    startShape();
    addCylinder(mouth.x, mouth.y, 0.19, mouth.z - 1, mouth.z + 1.5, DRAIN.lightIron);
    addCylinder(mouth.x, mouth.y, 0.15, mouth.z + 1.5, mouth.z + 3.5, DRAIN.iron);
    startShape();
    addCylinder(mouth.x, mouth.y, 0.11, mouth.z + 3.5, mouth.z + 3.9, DRAIN.hole);
  });

  // The gloop hangs out of the pipe in a string with a drop at its end, above the puddle that it made.
  const drip = WALL.front + 0.17;
  startShape();
  addBox(drip - 0.05, 0.42, mouth.z - 4, drip + 0.05, 0.58, mouth.z - 2, DRAIN.gloop, { isGlowing: true });
  addBox(drip - 0.03, 0.47, mouth.z - 12, drip + 0.03, 0.53, mouth.z - 4, DRAIN.gloop, { isGlowing: true });
  addBox(drip - 0.045, 0.455, mouth.z - 15, drip + 0.045, 0.545, mouth.z - 12, DRAIN.gloop, { isGlowing: true });
  startShape();
  addBall({ x: drip + 0.02, y: 0.5, z: 0 }, { x: 0.17, y: 0.24, z: 2.6 }, DRAIN.gloop, { minZ: 0 });
  addBall({ x: drip + 0.08, y: 0.72, z: 0 }, { x: 0.09, y: 0.1, z: 1.8 }, DRAIN.gloop, { minZ: 0 });
  addMark({ x: drip + 0.1, y: 0.44, z: 2.4 }, 2, 1, shadeColour(DRAIN.gloop, 0.6));
}

/** A small window with bars, set deep in the wall, which looks into the dark. */
function addBarredWindow({ startShape, addBox }: ShapeBuilder): void {
  const { start, end, bottom, top } = WINDOW;
  startShape();
  addBox(WALL.back, start, bottom, WALL.front - 0.16, end, top, DRAIN.hole, { isGlowing: true });
  startShape();
  addBox(WALL.front - 0.03, start - 0.04, bottom - 2.5, WALL.front + 0.05, end + 0.04, bottom, DRAIN.stone);
  startShape();
  addBox(WALL.front - 0.03, start - 0.04, top, WALL.front + 0.03, end + 0.04, top + 2.5, DRAIN.stone);

  for (const y of [0.375, 0.5, 0.625]) {
    startShape();
    addBox(WALL.front - 0.07, y - 0.02, bottom, WALL.front - 0.03, y + 0.02, top, DRAIN.lightIron);
  }
}

/** An old neon sign of a bowl with chopsticks and steam, which still glows. It doesn't blink. */
function addNeonBowl({ startShape, addBox }: ShapeBuilder): void {
  const board = WALL.front + 0.03;
  const tube = board + 0.02;
  const neon = { isGlowing: true };
  startShape();
  addBox(WALL.front, 0.1, 17, board, 0.9, 43, shadeColour(DRAIN.hole, 0.1));
  startShape();
  // The bowl, as a line along its bottom, its sides and its rim
  addBox(board, 0.32, 21, tube, 0.68, 22.5, DRAIN.pink, neon);
  addBox(board, 0.24, 22.5, tube, 0.32, 28, DRAIN.pink, neon);
  addBox(board, 0.68, 22.5, tube, 0.76, 28, DRAIN.pink, neon);
  addBox(board, 0.18, 28, tube, 0.82, 29.5, DRAIN.pink, neon);
  startShape();
  // Chopsticks
  addBox(board, 0.56, 29.5, tube, 0.61, 39, DRAIN.cyan, neon);
  addBox(board, 0.67, 29.5, tube, 0.72, 37, DRAIN.cyan, neon);
  startShape();
  // Steam
  addBox(board, 0.27, 32, tube, 0.32, 36, DRAIN.lamp, neon);
  addBox(board, 0.33, 35, tube, 0.38, 39, DRAIN.lamp, neon);
  addBox(board, 0.43, 32, tube, 0.48, 35, DRAIN.lamp, neon);
}

/** A pipe that comes out of the wall under its top and goes down into the floor, held by two clamps. */
function addDownpipe({ startShape, addCylinder, addBox }: ShapeBuilder): void {
  const x = WALL.front + 0.1;
  const y = 0.3;
  startShape();
  addCylinder(x, y, 0.075, 0, 42, DRAIN.lightIron);
  addBox(WALL.front, y - 0.075, 38, x + 0.02, y + 0.075, 44, DRAIN.lightIron, { bevel: 0.02 });

  for (const z of [10, 28]) {
    startShape();
    addCylinder(x, y, 0.095, z, z + 2, DRAIN.iron);
  }

  startShape();
  addCylinder(x, y, 0.12, 0, 1.5, DRAIN.iron);
}

/** Every state of the wall: plain, with a pipe that drips, a window, a neon sign, a lamp, a lot of moss, or a pipe. */
const DETAILS: Detail[] = [
  {},
  { add: addOutlet, moss: 0.7 },
  {
    add: addBarredWindow,
    listStretches: (z) =>
      z > WINDOW.bottom && z < WINDOW.top
        ? [
            [0, WINDOW.start],
            [WINDOW.end, 1],
          ]
        : [[0, 1]],
  },
  { add: addNeonBowl },
  { add: (shapes) => addWallLamp(shapes, { x: WALL.front, y: 0.5, z: LAMP_HEIGHT }) },
  { add: (shapes) => addHangingMoss(shapes, WALL, 3), moss: 1 },
  { add: addDownpipe },
];

const LAMP_STATE = 4;
const NEON_STATE = 3;

/** A wall of bricks in the storm drains, with moss at its foot. See DETAILS for its states. */
export default {
  category: 'scenery',
  isBuilding: true,
  width: 1,
  depth: 1,
  stateCount: DETAILS.length,
  getLight: ({ state }) => {
    if (state === NEON_STATE) {
      return { z: 30, position: [0.8, 0.5], radius: 40, colour: DRAIN.pink, intensity: 0.5 };
    }

    return state === LAMP_STATE ? getLampLight(LAMP_HEIGHT, [0.8, 0.5]) : null;
  },
  build(shapes, variant) {
    const { listStretches, moss, add } = DETAILS[variant];
    addBricks(shapes, WALL, variant * 7 + 3, listStretches);
    addCoping(shapes, WALL);
    addMoss(shapes, WALL, variant, moss);
    add?.(shapes);
  },
} satisfies SolidDefinition;
