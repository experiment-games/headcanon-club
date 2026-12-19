import { shadeColour } from '../../drawing/colour';
import { COLOURS } from '../../drawing/palette';
import {
  addDoor,
  addGableRoof,
  addSideWindows,
  addSign,
  addWalls,
  addWindow,
  createDoorLight,
  getNightVariant,
} from '../buildingShape';
import type { SolidDefinition } from '../definition';

const WALLS = { minX: 0.35, minY: 0.35, maxX: 3.5, maxY: 4.65 };
const WALL_TOP = 54;
const WINDOW = { bottom: 22, width: 0.8, height: 20 };
const MIDDLE = 2.5;
const PLANK = '#e9b06c';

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
    const { startShape, addBox } = shapes;
    const isLit = variant === 1;
    addWalls(shapes, WALLS, 0, WALL_TOP, { wall: PLANK, trim: COLOURS.cream });

    // Gaps between the planks
    for (let z = 14; z < WALL_TOP - 4; z += 8) {
      startShape();
      addBox(0.34, 0.34, z, 3.51, 4.66, z + 1, shadeColour(PLANK, -0.18));
    }

    addDoor(shapes, WALLS, MIDDLE, COLOURS.leaf, isLit);
    addSideWindows(shapes, WALLS, [1.2, 2.6], WINDOW, isLit);

    for (const middle of [1.05, 3.95]) {
      addWindow(shapes, WALLS, { face: 'front', middle, ...WINDOW }, isLit);
    }

    addGableRoof(shapes, WALLS, WALL_TOP, 34, { roof: COLOURS.leaf, wall: PLANK });
    addSign(shapes, WALLS, MIDDLE, WALL_TOP + 2, 'paw', COLOURS.cream);
  },
} satisfies SolidDefinition;
