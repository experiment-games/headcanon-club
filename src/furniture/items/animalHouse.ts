import { shadeColour } from '../../drawing/colour';
import { COLOURS } from '../../drawing/palette';
import {
  addDoor,
  addLantern,
  addPanel,
  addRoofSlope,
  addSign,
  addWalls,
  addWindow,
  createDoorLight,
  getNightVariant,
} from '../buildingShape';
import type { ShapeBuilder, SolidDefinition } from '../definition';

const WALLS = { minX: 0.35, minY: 0.35, maxX: 3.5, maxY: 4.65 };
const WALL_TOP = 50;
const WINDOW = { bottom: 19, width: 0.8, height: 18 };
const MIDDLE = 2.5;
const PLANK = '#e9b06c';
const PLANK_GAP = shadeColour(PLANK, -0.18);
const PLANK_WIDTH = 0.42;
const HAY = '#e6c45c';

/** The roof of a barn has a bend in each side: steep below it, and less steep above it. */
const BEND = { reach: 1.15, z: 75 };
const RIDGE = { y: MIDDLE, z: 87 };
const EAVE = { reach: 2.33, z: 46 };
const ROOF_SPAN = { minX: 0.2, maxX: 3.7 };

function addBarnRoof(shapes: ShapeBuilder): void {
  const { startShape, addBox } = shapes;
  const halfDepth = MIDDLE - WALLS.minY;
  startShape();
  addBox(WALLS.minX, WALLS.minY, WALL_TOP, WALLS.maxX, WALLS.maxY, BEND.z, PLANK, {
    taper: [0, halfDepth - BEND.reach],
  });
  addBox(WALLS.minX, MIDDLE - BEND.reach, BEND.z, WALLS.maxX, MIDDLE + BEND.reach, RIDGE.z, PLANK, {
    taper: [0, BEND.reach - 0.01],
  });

  for (const side of [-1, 1]) {
    const bend = { y: MIDDLE + side * BEND.reach, z: BEND.z };
    startShape();
    addRoofSlope(shapes, ROOF_SPAN, bend, { y: MIDDLE + side * EAVE.reach, z: EAVE.z }, COLOURS.leaf, COLOURS.cream);
    addRoofSlope(shapes, ROOF_SPAN, RIDGE, bend, COLOURS.leaf, COLOURS.cream);
  }

  startShape();
  addBox(0.19, MIDDLE - 0.1, RIDGE.z + 1, 3.71, MIDDLE + 0.1, RIDGE.z + 5, shadeColour(COLOURS.leaf, 0.15));
}

/** Adds the gaps between the upright planks, on the front and the side that is seen. */
function addPlanks(shapes: ShapeBuilder): void {
  shapes.startShape();

  for (let y = WALLS.minY + PLANK_WIDTH; y < WALLS.maxY; y += PLANK_WIDTH) {
    addPanel(
      shapes,
      WALLS,
      { face: 'front', start: y, end: y + 0.05, bottom: 6, top: WALL_TOP - 3, depth: 0.01 },
      PLANK_GAP,
    );
  }

  for (let x = WALLS.minX + PLANK_WIDTH; x < WALLS.maxX; x += PLANK_WIDTH) {
    addPanel(
      shapes,
      WALLS,
      { face: 'right', start: x, end: x + 0.05, bottom: 6, top: WALL_TOP - 3, depth: 0.01 },
      PLANK_GAP,
    );
  }
}

/** Adds the small door for animals, in the side. */
function addPetDoor(shapes: ShapeBuilder): void {
  shapes.startShape();
  addPanel(shapes, WALLS, { face: 'right', start: 2.6, end: 3.25, bottom: 6, top: 23, depth: 0.04 }, COLOURS.cream, {
    chamfer: 0.08,
  });
  addPanel(shapes, WALLS, { face: 'right', start: 2.7, end: 3.15, bottom: 6, top: 21, depth: 0.05 }, COLOURS.dark, {
    chamfer: 0.08,
  });
}

/** Adds a bale of hay and a bowl of water next to the door. */
function addYard({ startShape, addBox, addCylinder }: ShapeBuilder): void {
  startShape();
  addBox(3.56, 0.4, 0, 3.96, 1.05, 9, HAY, { chamfer: 0.04, bevel: 0.03 });

  for (const y of [0.6, 0.85]) {
    addBox(3.55, y, 0, 3.97, y + 0.04, 9.2, shadeColour(HAY, -0.3));
  }

  startShape();
  addCylinder(3.76, 1.38, 0.15, 0, 3, COLOURS.teal, { taper: -0.03 });
  addCylinder(3.76, 1.38, 0.13, 3, 3.5, '#8fcbe8');
}

export default {
  name: 'Animal house',
  category: 'scenery',
  width: 4,
  depth: 5,
  height: 100,
  entrance: [4, 2],
  getVariant: getNightVariant,
  getLight: (_furniture, { isDark }) => (isDark ? createDoorLight([4.2, MIDDLE]) : null),
  build(shapes, variant) {
    const isLit = variant === 1;
    addWalls(shapes, WALLS, 0, WALL_TOP, { wall: PLANK, trim: COLOURS.cream });
    addPlanks(shapes);
    addDoor(shapes, WALLS, MIDDLE, COLOURS.leaf, isLit);
    addLantern(shapes, WALLS, MIDDLE - 0.82, 34, isLit);
    addLantern(shapes, WALLS, MIDDLE + 0.82, 34, isLit);

    for (const middle of [1.2, 2.2]) {
      addWindow(shapes, WALLS, { face: 'right', middle, ...WINDOW }, isLit);
      addWindow(shapes, WALLS, { face: 'left', middle, ...WINDOW }, isLit);
    }

    for (const middle of [1.02, 3.98]) {
      addWindow(shapes, WALLS, { face: 'front', middle, ...WINDOW }, isLit);
    }

    addPetDoor(shapes);
    addBarnRoof(shapes);
    addSign(shapes, WALLS, MIDDLE, 55, 'paw', COLOURS.cream);
    addYard(shapes);
  },
} satisfies SolidDefinition;
