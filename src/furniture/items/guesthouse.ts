import { shadeColour } from '../../drawing/colour';
import { COLOURS } from '../../drawing/palette';
import {
  addDoor,
  addHipRoof,
  addPanel,
  addSideWindows,
  addSign,
  addWalls,
  addWindow,
  createDoorLight,
  getNightVariant,
} from '../buildingShape';
import type { SolidDefinition } from '../definition';

const WALLS = { minX: 0.35, minY: 0.35, maxX: 3.5, maxY: 4.65 };
const WALL_TOP = 100;
const LOWER_WINDOW = { bottom: 20, width: 0.75, height: 24 };
const UPPER_WINDOW = { bottom: 68, width: 0.75, height: 22 };
const MIDDLE = 2.5;

export default {
  name: 'Guesthouse',
  category: 'scenery',
  width: 4,
  depth: 5,
  height: 142,
  entrance: [4, 2],
  getVariant: getNightVariant,
  getLight: (_furniture, { isDark }) => (isDark ? createDoorLight([4.2, MIDDLE]) : null),
  build(shapes, variant) {
    const { startShape, addBox, addBall } = shapes;
    const isLit = variant === 1;
    addWalls(shapes, WALLS, 0, WALL_TOP, { wall: '#e7a3b4', trim: '#fffdf6' });
    startShape();
    addBox(0.3, 0.3, 54, 3.55, 4.7, 57, '#fffdf6');
    addDoor(shapes, WALLS, MIDDLE, COLOURS.plum, isLit);
    addSideWindows(shapes, WALLS, [1.2, 2.6], LOWER_WINDOW, isLit);
    addSideWindows(shapes, WALLS, [1.2, 2.6], UPPER_WINDOW, isLit);

    for (const middle of [1.05, 3.95]) {
      addWindow(shapes, WALLS, { face: 'front', middle, ...LOWER_WINDOW }, isLit);
    }

    // Rooms upstairs, with flowers under their windows
    for (const middle of [1.05, 2.5, 3.95]) {
      addWindow(shapes, WALLS, { face: 'front', middle, ...UPPER_WINDOW }, isLit);
      const flowerBox = { start: middle - 0.4, end: middle + 0.4, bottom: 62, top: 66 };
      startShape();
      addPanel(shapes, WALLS, { face: 'front', ...flowerBox, depth: 0.2 }, COLOURS.darkWood);

      for (let i = 0; i < 4; i++) {
        const centre = { x: WALLS.maxX + 0.12, y: middle - 0.3 + i * 0.2, z: 67 };
        startShape();
        addBall(centre, { x: 0.1, y: 0.1, z: 2.4 }, i % 2 ? COLOURS.lightLeaf : COLOURS.coral);
      }
    }

    // Chimney
    startShape();
    addBox(1.1, 1.1, WALL_TOP, 1.55, 1.55, 134, shadeColour(COLOURS.pot, -0.1));
    startShape();
    addBox(1.05, 1.05, 134, 1.6, 1.6, 137, COLOURS.cream);

    addHipRoof(shapes, WALLS, WALL_TOP, 25, COLOURS.navy);
    addSign(shapes, WALLS, MIDDLE, WALL_TOP, 'house', COLOURS.teal);
  },
} satisfies SolidDefinition;
