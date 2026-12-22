import { shadeColour } from '../../drawing/colour';
import type { SolidDefinition } from '../definition';
import { addBricks, addMoss, DRAIN, type WallPart } from '../drainShape';
import { JELLY, JELLY_OPACITY, PUDDLE_OPACITY } from '../jellyShape';

const MIDDLE = 0.5;

/** The pier of bricks under the lid: how far it reaches from the middle, in tiles, and how high it is. */
const PIER = 0.2;
const PIER_TOP = 13;

/** How high the lid lies, and how far it reaches from the middle, in tiles. */
const TOP = 18.6;
const LID = 0.48;

/** The studs on the lid, as rings around its middle: how far from it, and how many. */
const STUD_RINGS: [reach: number, count: number][] = [
  [0.16, 6],
  [0.29, 12],
];

const PLATE = '#fffdf6';
const DOUGH = '#f6e7c8';
const BERRY = '#e8413c';

/**
 * A table of a manhole lid on a pier of bricks from the storm drains. A plate of snacks for the blobs stands on it, and
 * some gloop drips off its edge.
 */
export default {
  category: 'tables',
  foundAt: 'activity',
  collectedWith: 'gloopTunnels',
  width: 1,
  depth: 1,
  build(shapes) {
    const { startShape, addCylinder, addBall, addBox, addJelly, addMark } = shapes;
    const iron = shadeColour(DRAIN.lightIron, 0.12);
    const light = shadeColour(DRAIN.lightIron, 0.45);

    // Two walls of bricks through each other, so that every side of the pier has its seams
    const wall: WallPart = {
      back: MIDDLE - PIER,
      front: MIDDLE + PIER,
      start: MIDDLE - PIER + 0.03,
      end: MIDDLE + PIER - 0.03,
      top: PIER_TOP,
    };
    addBricks(shapes, wall, 3);
    addBricks(shapes, { ...wall, isAlongX: true }, 8);
    addMoss(shapes, wall, 2, 0.4);
    addMoss(shapes, { ...wall, isAlongX: true }, 5, 0.4);
    startShape();
    addBox(MIDDLE - 0.25, MIDDLE - 0.25, PIER_TOP, MIDDLE + 0.25, MIDDLE + 0.25, PIER_TOP + 2, DRAIN.stone, {
      chamfer: 0.04,
    });

    // The lid, with a raised ring and studs so that nobody slips on it
    startShape();
    addCylinder(MIDDLE, MIDDLE, LID, PIER_TOP + 2, TOP - 0.6, iron, { bevel: 0.03 });
    startShape();
    addCylinder(MIDDLE, MIDDLE, LID - 0.06, TOP - 0.6, TOP - 0.3, light);
    startShape();
    addCylinder(MIDDLE, MIDDLE, LID - 0.11, TOP - 0.3, TOP, DRAIN.lightIron);

    for (const [reach, count] of STUD_RINGS) {
      for (let i = 0; i < count; i++) {
        const angle = ((i + 0.5) / count) * Math.PI * 2;
        addMark({ x: MIDDLE + Math.cos(angle) * reach, y: MIDDLE + Math.sin(angle) * reach, z: TOP }, 1, 1, light);
      }
    }

    // The two holes that it is lifted by
    for (const side of [-1, 1]) {
      addMark({ x: MIDDLE + side * 0.2, y: MIDDLE + side * 0.2, z: TOP }, 2, 1, DRAIN.hole);
    }

    // A plate with a dumpling and a strawberry
    const plate = { x: 0.36, y: 0.6, z: TOP };
    startShape();
    addCylinder(plate.x, plate.y, 0.17, plate.z, plate.z + 1, PLATE, { taper: -0.03 });
    startShape();
    addBall({ x: plate.x - 0.04, y: plate.y + 0.04, z: plate.z + 2 }, { x: 0.1, y: 0.13, z: 3 }, DOUGH, {
      minZ: plate.z + 1,
    });
    addBall(
      { x: plate.x - 0.04, y: plate.y + 0.04, z: plate.z + 4.4 },
      { x: 0.04, y: 0.11, z: 1.4 },
      shadeColour(DOUGH, 0.25),
    );
    startShape();
    addBall({ x: plate.x + 0.1, y: plate.y - 0.08, z: plate.z + 2.8 }, { x: 0.07, y: 0.07, z: 2.6 }, BERRY, {
      minZ: plate.z + 1,
    });
    startShape();
    addBox(plate.x + 0.06, plate.y - 0.12, plate.z + 5, plate.x + 0.14, plate.y - 0.04, plate.z + 6, '#5fb35a');

    // Gloop that crept over the edge, and what dripped down from it
    startShape();
    addJelly({ x: 0.8, y: 0.3, z: TOP - 0.3 }, { x: 0.15, y: 0.16, z: 2.8 }, JELLY.green, JELLY_OPACITY, {
      minZ: TOP - 0.3,
    });
    addJelly({ x: 0.95, y: 0.26, z: TOP - 2.6 }, { x: 0.07, y: 0.08, z: 5 }, JELLY.green, JELLY_OPACITY);
    startShape();
    addJelly({ x: 0.93, y: 0.24, z: 0 }, { x: 0.13, y: 0.14, z: 2 }, JELLY.green, PUDDLE_OPACITY, { minZ: 0 });
  },
} satisfies SolidDefinition;
