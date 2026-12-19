import { shadeColour } from '../../drawing/colour';
import { COLOURS } from '../../drawing/palette';
import {
  addAwning,
  addChimney,
  addDoor,
  addFlowerBox,
  addGableRoof,
  addHipRoof,
  addLantern,
  addPanel,
  addShutters,
  addSign,
  addWalls,
  addWindow,
  createDoorLight,
  getNightVariant,
} from '../buildingShape';
import type { ShapeBuilder, SolidDefinition } from '../definition';

const WALLS = { minX: 0.35, minY: 0.35, maxX: 4.35, maxY: 6.65 };
const WALL_TOP = 58;
const WALL_COLOURS = { wall: '#f3e2c2', trim: COLOURS.teal };
const WINDOW = { bottom: 20, width: 0.75, height: 26 };
const MIDDLE = 3.5;

/** The part with the door, which stands in front of the rest and is higher. */
const PORCH = { minX: 2.35, minY: 2.5, maxX: 4.7, maxY: 4.5 };
const PORCH_TOP = 74;
const PORCH_ROOF_HEIGHT = 22;

const PORCH_ROOF_COLOURS = { roof: COLOURS.coral, ...WALL_COLOURS, trim: '#fffdf6' };
const PORCH_OVERHANG = { front: 0.1, back: 0, side: 0.2 };

/** Where the cloth above the windows starts, on both sides of the porch. */
const AWNING_STARTS = [0.55, 4.6];
const AWNING_COLOURS: [string, string] = [COLOURS.mustard, '#fffdf6'];

/** Adds a round clock high on the porch. */
function addClock(shapes: ShapeBuilder, isLit: boolean): void {
  const { startShape, addMark } = shapes;
  const centre = { x: PORCH.maxX + 0.07, y: MIDDLE, z: 82 };
  startShape();
  addPanel(shapes, PORCH, { face: 'front', start: 3.2, end: 3.8, bottom: 76, top: 88, depth: 0.04 }, COLOURS.teal, {
    chamfer: 0.14,
  });
  startShape();
  addPanel(shapes, PORCH, { face: 'front', start: 3.27, end: 3.73, bottom: 77, top: 87, depth: 0.06 }, '#fffdf6', {
    chamfer: 0.12,
    isGlowing: isLit,
  });
  addMark(centre, 1, 4, COLOURS.dark, [0, -3]);
  addMark(centre, 3, 1, COLOURS.dark, [0, 0]);
}

/** Adds the posts and the cloth of the terrace on one side of the porch. */
function addTerrace(shapes: ShapeBuilder, start: number): void {
  const { startShape, addBox } = shapes;
  const end = start + 1.85;
  startShape();
  addBox(WALLS.maxX, start - 0.05, 0, 4.95, end + 0.05, 3, '#c9c6d6');

  for (const y of [start, end - 0.1]) {
    startShape();
    addBox(4.8, y, 3, 4.9, y + 0.1, 49, '#fffdf6');
  }

  addAwning(shapes, WALLS, { start, end, top: 57, depth: 0.58, drop: 7 }, AWNING_COLOURS);
}

export default {
  name: 'Clubhouse',
  category: 'scenery',
  width: 5,
  depth: 7,
  height: 136,
  entrance: [5, 3],
  getVariant: getNightVariant,
  getLight: (_furniture, { isDark }) => (isDark ? createDoorLight([5.2, MIDDLE]) : null),
  build(shapes, variant) {
    const { startShape, addCylinder, addBall } = shapes;
    const isLit = variant === 1;
    addWalls(shapes, WALLS, 0, WALL_TOP, WALL_COLOURS);

    for (const middle of [1.2, 2.4, 3.6]) {
      const place = { face: 'right', middle, ...WINDOW } as const;
      addWindow(shapes, WALLS, place, isLit);
      addShutters(shapes, WALLS, place, COLOURS.teal);
      addWindow(shapes, WALLS, { ...place, face: 'left' }, isLit);
    }

    for (const middle of [1.05, 1.95, 5.05, 5.95]) {
      addWindow(shapes, WALLS, { face: 'front', middle, ...WINDOW }, isLit);
      addFlowerBox(shapes, WALLS, 'front', middle, 14);
    }

    addHipRoof(shapes, WALLS, WALL_TOP, 36, COLOURS.coral);
    addChimney(shapes, [1.5, 5.6], 70, 104, shadeColour(COLOURS.pot, -0.1));

    addWalls(shapes, PORCH, 0, PORCH_TOP, WALL_COLOURS);
    addDoor(shapes, PORCH, MIDDLE, COLOURS.teal, isLit);
    addLantern(shapes, PORCH, MIDDLE - 0.8, 34, isLit);
    addLantern(shapes, PORCH, MIDDLE + 0.8, 34, isLit);
    addSign(shapes, PORCH, MIDDLE, 52, 'coffee', COLOURS.cream);
    addGableRoof(shapes, PORCH, PORCH_TOP, PORCH_ROOF_HEIGHT, PORCH_ROOF_COLOURS, PORCH_OVERHANG);
    addClock(shapes, isLit);

    for (const start of AWNING_STARTS) {
      addTerrace(shapes, start);
    }

    // Weather vane
    startShape();
    addCylinder(4.6, MIDDLE, 0.03, PORCH_TOP + PORCH_ROOF_HEIGHT + 4, 110, COLOURS.metal);
    addBall({ x: 4.6, y: MIDDLE, z: 111 }, { x: 0.09, y: 0.09, z: 2 }, COLOURS.mustard);
  },
} satisfies SolidDefinition;
