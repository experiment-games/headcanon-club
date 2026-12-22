import { shadeColour } from '../../drawing/colour';
import type { ShapeBuilder, SolidDefinition } from '../definition';
import { DRAIN } from '../drainShape';

const MIDDLE = 0.5;

/** The hole: where its middle is along x, and how far its rim and the hole itself reach from there, in tiles. */
const HOLE_X = 0.57;
const RIM = 0.4;
const HOLE = 0.31;

/** The glow from the tunnels below: how high each part of it ends, how wide it is there, and its opacity. */
const GLOW_PARTS: [top: number, reach: number, opacity: number][] = [
  [8, 0.2, 0.3],
  [16, 0.19, 0.22],
  [24, 0.18, 0.15],
  [32, 0.17, 0.09],
  [40, 0.16, 0.04],
];

const RED = '#ee5a5a';
const WHITE = '#fffdf6';
const LAMP = '#ffc94d';

/** The barrier behind the hole: a board with red and white stripes on two posts, with a lamp that doesn't blink. */
function addBarrier({ startShape, addBox }: ShapeBuilder): void {
  for (const y of [0.1, 0.9]) {
    startShape();
    addBox(0.04, y - 0.045, 0, 0.12, y + 0.045, 17, DRAIN.iron);
  }

  startShape();

  for (let i = 0; i < 5; i++) {
    addBox(0.05, 0.1 + i * 0.16, 11, 0.11, 0.1 + (i + 1) * 0.16, 16, i % 2 ? WHITE : RED);
  }

  startShape();
  addBox(0.03, 0.83, 17, 0.13, 0.97, 21, LAMP, { isGlowing: true, bevel: 0.02 });
}

/** The lid, which leans against the barrier, with a ring and a grid of studs on it. */
function addLid({ startShape, addCylinder, turnParts }: ShapeBuilder): void {
  const lid = { x: 0.16, y: MIDDLE - 0.04, z: 7.2 };
  turnParts(lid, { forward: -78 }, () => {
    startShape();
    addCylinder(lid.x, lid.y, 0.33, lid.z - 0.9, lid.z + 0.9, DRAIN.lightIron);
    startShape();
    addCylinder(lid.x, lid.y, 0.26, lid.z + 0.9, lid.z + 1.2, shadeColour(DRAIN.lightIron, 0.25));
    startShape();
    addCylinder(lid.x, lid.y, 0.2, lid.z + 1.2, lid.z + 1.5, DRAIN.lightIron);
    startShape();
    addCylinder(lid.x, lid.y, 0.07, lid.z + 1.5, lid.z + 1.9, shadeColour(DRAIN.lightIron, 0.25));
  });
}

/** The top of the ladder: two rails that bend towards each other, and a rung. */
function addLadderTop({ startShape, addBox }: ShapeBuilder): void {
  const x = HOLE_X - 0.22;
  startShape();

  for (const y of [MIDDLE - 0.13, MIDDLE + 0.13]) {
    addBox(x - 0.03, y - 0.03, 0, x + 0.03, y + 0.03, 10, DRAIN.lightIron);
  }

  addBox(x - 0.03, MIDDLE - 0.13, 10, x + 0.03, MIDDLE + 0.13, 11.5, DRAIN.lightIron);
  addBox(x - 0.025, MIDDLE - 0.13, 4.5, x + 0.025, MIDDLE + 0.13, 5.7, DRAIN.lightIron);
}

/** Gloop from below that crept over the rim of the hole. */
function addGloop({ startShape, addBall, addMark }: ShapeBuilder): void {
  startShape();
  addBall({ x: HOLE_X + 0.02, y: MIDDLE + 0.36, z: 1 }, { x: 0.15, y: 0.13, z: 2.6 }, DRAIN.gloop, { minZ: 0 });
  addBall({ x: HOLE_X + 0.2, y: MIDDLE + 0.4, z: 0 }, { x: 0.08, y: 0.08, z: 1.6 }, DRAIN.gloop, { minZ: 0 });
  addBall({ x: HOLE_X - 0.16, y: MIDDLE + 0.43, z: 0 }, { x: 0.07, y: 0.06, z: 1.4 }, DRAIN.gloop, { minZ: 0 });
  addMark({ x: HOLE_X + 0.08, y: MIDDLE + 0.34, z: 3 }, 2, 1, shadeColour(DRAIN.gloop, 0.6));
}

/**
 * An open manhole in the street, with the top of a ladder in it and a glow that comes up from the storm drains. Some
 * gloop crept over its rim. Its lid leans against a little barrier with stripes.
 */
export default {
  category: 'scenery',
  isBuilding: true,
  width: 1,
  depth: 1,
  /** People climb down from the spot in front of it. */
  useTile: [1, 0],
  getLight: () => ({ z: 8, position: [HOLE_X, MIDDLE], radius: 58, colour: DRAIN.gloop, intensity: 0.8 }),
  build(shapes) {
    const { startShape, addCylinder, addGlass } = shapes;
    startShape();
    addCylinder(HOLE_X, MIDDLE, RIM, 0, 1.4, DRAIN.lightIron, { bevel: 0.03 });
    startShape();
    addCylinder(HOLE_X, MIDDLE, HOLE, 0, 1.5, DRAIN.hole, { isGlowing: true });
    // The light of the gloop far below
    startShape();
    addCylinder(HOLE_X + 0.02, MIDDLE, HOLE - 0.1, 0, 1.6, shadeColour(DRAIN.gloop, -0.3), { isGlowing: true });
    startShape();
    addCylinder(HOLE_X + 0.03, MIDDLE, HOLE - 0.19, 0, 1.7, DRAIN.gloop, { isGlowing: true });
    addBarrier(shapes);
    addLid(shapes);
    addLadderTop(shapes);
    addGloop(shapes);
    startShape('top');

    GLOW_PARTS.forEach(([top, reach, opacity], i) => {
      const bottom = i ? GLOW_PARTS[i - 1][0] : 1.7;
      addGlass(HOLE_X - reach, MIDDLE - reach, bottom, HOLE_X + reach, MIDDLE + reach, top, DRAIN.gloop, opacity, {
        chamfer: reach * 0.45,
        isGlowing: true,
      });
    });
  },
} satisfies SolidDefinition;
