import { TILE_LENGTH } from '../../config';
import { shadeColour } from '../../drawing/colour';
import type { ShapeBuilder, SolidDefinition } from '../definition';
import { addBricks, addCoping, addMoss, DRAIN, WALL_BAND, WALL_TOPS, type WallPart } from '../drainShape';

const LENGTH = 3;
const MIDDLE = LENGTH / 2;

/** The wall is thicker than the walls next to it, so that the tunnel goes into it deep. */
const WALL: WallPart = { back: 0.06, front: WALL_BAND.front, start: 0, end: LENGTH, top: WALL_TOPS.high + 6 };

/** The opening: half as wide as it is, in tiles, and where its round top starts, in pixels. */
const HALF_WIDTH = 0.78;
const SPRING = 15;
const ARCH_STONES = 9;

/** How far behind the front of the wall the dark of the tunnel starts, in tiles. */
const DEPTH = 0.34;

/** The dark gets deeper towards the middle of the tunnel: how much smaller each ring of it is, and its colour. */
const RINGS: [inset: number, colour: string][] = [
  [0, shadeColour(DRAIN.hole, 0.2)],
  [0.11, shadeColour(DRAIN.hole, 0.08)],
  [0.24, DRAIN.hole],
];

/** How far the opening is wide at a height, in tiles from the middle. 0 above it. */
function getHalfWidth(z: number, inset = 0): number {
  const halfWidth = HALF_WIDTH - inset;

  if (z < SPRING) {
    return halfWidth;
  }

  const up = (z - SPRING) / TILE_LENGTH;

  return up < halfWidth ? Math.sqrt(halfWidth * halfWidth - up * up) : 0;
}

/** The dark of the tunnel in rings, each a little in front of the one before it. Light never makes it lighter. */
function addDark({ startShape, addBox, addMark }: ShapeBuilder): void {
  RINGS.forEach(([inset, colour], i) => {
    const front = WALL.front - DEPTH + i * 0.01;
    startShape();

    for (let z = 0; getHalfWidth(z + 0.5, inset) > 0; z++) {
      const half = getHalfWidth(z + 0.5, inset);
      addBox(WALL.back, MIDDLE - half, z, front, MIDDLE + half, z + 1, colour, { isGlowing: true });
    }
  });

  // Someone looks out of the dark.
  const eyes = { x: WALL.front - DEPTH + 0.02, z: 9 };
  addMark({ ...eyes, y: MIDDLE - 0.22 }, 2, 2, DRAIN.gloop);
  addMark({ ...eyes, y: MIDDLE + 0.02 }, 2, 2, DRAIN.gloop);
}

/** The stones around the mouth, with a larger one at the top. */
function addArchStones({ startShape, addBox, turnParts }: ShapeBuilder): void {
  const pivot = { x: WALL.front, y: MIDDLE, z: SPRING };
  const halfLength = (Math.PI / 2 / ARCH_STONES) * (HALF_WIDTH + 0.1);

  for (let i = 0; i <= ARCH_STONES; i++) {
    const isKeystone = i * 2 === ARCH_STONES || i * 2 === ARCH_STONES + 1;
    const outer = HALF_WIDTH + (isKeystone ? 0.24 : 0.18);
    startShape();
    turnParts(pivot, { sideways: -90 + (i * 180) / ARCH_STONES }, () =>
      addBox(
        WALL.front - 0.02,
        MIDDLE - halfLength,
        SPRING + HALF_WIDTH * TILE_LENGTH,
        WALL.front + (isKeystone ? 0.07 : 0.05),
        MIDDLE + halfLength,
        SPRING + outer * TILE_LENGTH,
        i % 2 ? DRAIN.stone : shadeColour(DRAIN.stone, -0.1),
      ),
    );
  }

  // The stones that the arch stands on
  for (const side of [-1, 1]) {
    const y = MIDDLE + side * (HALF_WIDTH + 0.09);

    for (let z = 0; z < SPRING; z += 5) {
      startShape();
      addBox(WALL.front - 0.02, y - 0.1, z, WALL.front + 0.05, y + 0.1, Math.min(SPRING, z + 5) - 0.4, DRAIN.stone);
    }
  }
}

/**
 * A thick wall of bricks with the round mouth of a tunnel that goes off into the dark. Something small looks out of it.
 */
export default {
  category: 'scenery',
  isBuilding: true,
  width: 1,
  depth: LENGTH,
  build(shapes) {
    addBricks(shapes, WALL, 21, (z) => {
      const half = getHalfWidth(z);

      return half
        ? [
            [0, MIDDLE - half],
            [MIDDLE + half, LENGTH],
          ]
        : [[0, LENGTH]];
    });
    addCoping(shapes, WALL);
    addMoss(shapes, { ...WALL, end: MIDDLE - HALF_WIDTH - 0.2 }, 2, 0.7);
    addMoss(shapes, { ...WALL, start: MIDDLE + HALF_WIDTH + 0.2 }, 5, 0.7);
    addDark(shapes);
    addArchStones(shapes);

    // A sill of stone in the mouth
    shapes.startShape();
    shapes.addBox(WALL.front - DEPTH, MIDDLE - HALF_WIDTH, 0, WALL.front + 0.04, MIDDLE + HALF_WIDTH, 1.5, DRAIN.stone);
  },
} satisfies SolidDefinition;
