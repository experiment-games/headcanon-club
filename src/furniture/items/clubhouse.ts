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

const WALLS = { minX: 0.35, minY: 0.35, maxX: 4.5, maxY: 6.65 };
const WALL_TOP = 60;
const WALL_COLOURS = { wall: '#f3e2c2', trim: COLOURS.teal };
const WINDOW = { bottom: 20, width: 0.75, height: 26 };
const MIDDLE = 3.5;

/** The small tower on the roof. */
const TOWER = { minX: 1.95, minY: 3, maxX: 2.95, maxY: 4 };

const AWNING_STRIPES = 8;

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
    const { startShape, addBox, addBall, addCylinder, addMark } = shapes;
    const isLit = variant === 1;
    addWalls(shapes, WALLS, 0, WALL_TOP, WALL_COLOURS);
    addDoor(shapes, WALLS, MIDDLE, COLOURS.teal, isLit);
    addSideWindows(shapes, WALLS, [1.2, 2.4, 3.6], WINDOW, isLit);

    for (const middle of [1.15, 2.1, 4.9, 5.85]) {
      addWindow(shapes, WALLS, { face: 'front', middle, ...WINDOW }, isLit);
    }

    // Striped awning above the door
    for (let i = 0; i < AWNING_STRIPES; i++) {
      const start = MIDDLE - 1 + (i / AWNING_STRIPES) * 2;
      const stripe = { start, end: start + 2 / AWNING_STRIPES, bottom: 51, top: 56 };
      startShape();
      addPanel(shapes, WALLS, { face: 'front', ...stripe, depth: 0.42 }, i % 2 ? '#fffdf6' : COLOURS.mustard);
    }

    addHipRoof(shapes, WALLS, WALL_TOP, 35, COLOURS.coral);
    addSign(shapes, WALLS, MIDDLE, WALL_TOP - 2, 'coffee', COLOURS.cream);

    // Tower with a clock
    addWalls(shapes, TOWER, 84, 108, WALL_COLOURS);
    const clockFace = { start: 3.2, end: 3.8, bottom: 92, top: 103 };
    const centre = { x: TOWER.maxX + 0.04, y: MIDDLE, z: 98 };
    startShape();
    addPanel(shapes, TOWER, { face: 'front', ...clockFace, depth: 0.04 }, '#fffdf6', { isGlowing: isLit });
    addMark(centre, 1, 4, COLOURS.dark, [0, -3]);
    addMark(centre, 3, 1, COLOURS.dark, [0, 0]);
    startShape();
    addBox(1.85, 2.9, 108, 3.05, 4.1, 122, COLOURS.coral, { taper: 0.5 });
    startShape();
    addCylinder(2.45, MIDDLE, 0.03, 122, 130, COLOURS.metal);
    addBall({ x: 2.45, y: MIDDLE, z: 131 }, { x: 0.09, y: 0.09, z: 2 }, COLOURS.mustard);
  },
} satisfies SolidDefinition;
