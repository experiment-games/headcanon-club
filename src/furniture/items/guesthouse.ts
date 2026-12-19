import { shadeColour } from '../../drawing/colour';
import { COLOURS } from '../../drawing/palette';
import {
  addChimney,
  addDoor,
  addDormer,
  addFlowerBox,
  addLantern,
  addMansardRoof,
  addShutters,
  addSign,
  addWalls,
  addWindow,
  createDoorLight,
  getNightVariant,
} from '../buildingShape';
import type { ShapeBuilder, SolidDefinition } from '../definition';

const WALLS = { minX: 0.35, minY: 0.35, maxX: 3.5, maxY: 4.65 };
const WALL_TOP = 92;
const WHITE = '#fffdf6';
const LOWER_WINDOW = { bottom: 20, width: 0.75, height: 24 };
const UPPER_WINDOW = { bottom: 64, width: 0.75, height: 20 };
const BALCONY_DOOR = { bottom: 58, width: 0.8, height: 27 };
const MIDDLE = 2.5;
const ROOF_HEIGHT = 20;
const DORMER_COLOURS = { roof: COLOURS.navy, wall: WHITE, trim: WHITE };

/** The balcony above the door: where it is along the front, and how far it sticks out. */
const BALCONY = { start: 1.5, end: 3.5, depth: 0.45, floor: 54, rail: 67 };
const BALUSTER_COUNT = 9;

/** Adds the balcony, on two posts next to the door. */
function addBalcony({ startShape, addBox }: ShapeBuilder): void {
  const { start, end, depth, floor, rail } = BALCONY;
  const front = WALLS.maxX + depth;

  for (const y of [start, end - 0.1]) {
    startShape();
    addBox(front - 0.1, y, 0, front, y + 0.1, floor, WHITE);
  }

  startShape();
  addBox(WALLS.maxX, start - 0.04, floor, front + 0.03, end + 0.04, floor + 3, WHITE);
  startShape();

  for (let i = 0; i < BALUSTER_COUNT; i++) {
    const y = start + (i / (BALUSTER_COUNT - 1)) * (end - start - 0.06);
    addBox(front - 0.05, y, floor + 3, front, y + 0.06, rail, WHITE);
  }

  addBox(front - 0.07, start, rail, front + 0.01, end, rail + 2, WHITE);

  for (const y of [start, end - 0.05]) {
    addBox(WALLS.maxX, y, rail, front, y + 0.05, rail + 2, WHITE);
  }
}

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
    const { startShape, addBox } = shapes;
    const isLit = variant === 1;
    addWalls(shapes, WALLS, 0, WALL_TOP, { wall: '#e7a3b4', trim: WHITE });
    startShape();
    addBox(0.3, 0.3, 54, 3.55, 4.7, 57, WHITE);
    addDoor(shapes, WALLS, MIDDLE, COLOURS.plum, isLit);
    addLantern(shapes, WALLS, MIDDLE - 0.82, 36, isLit);
    addLantern(shapes, WALLS, MIDDLE + 0.82, 36, isLit);

    for (const middle of [1.2, 2.6]) {
      for (const window of [LOWER_WINDOW, UPPER_WINDOW]) {
        const place = { face: 'right', middle, ...window } as const;
        addWindow(shapes, WALLS, place, isLit);
        addShutters(shapes, WALLS, place, COLOURS.plum);
        addWindow(shapes, WALLS, { ...place, face: 'left' }, isLit);
      }
    }

    // Rooms with flowers under their windows, on both sides of the door and the balcony
    for (const middle of [0.95, 4.05]) {
      addWindow(shapes, WALLS, { face: 'front', middle, ...LOWER_WINDOW }, isLit);
      addWindow(shapes, WALLS, { face: 'front', middle, ...UPPER_WINDOW }, isLit);
      addFlowerBox(shapes, WALLS, 'front', middle, 58);
    }

    addWindow(shapes, WALLS, { face: 'front', middle: MIDDLE, ...BALCONY_DOOR }, isLit);
    addBalcony(shapes);

    addChimney(shapes, [1.2, 3.7], WALL_TOP + 10, 134, shadeColour(COLOURS.pot, -0.1));
    addMansardRoof(shapes, WALLS, WALL_TOP, ROOF_HEIGHT, COLOURS.navy);

    for (const middle of [1.05, 3.95]) {
      addDormer(shapes, { x: 3.56, middle, bottom: 95, width: 0.8, height: 12, depth: 0.5 }, DORMER_COLOURS, isLit);
    }

    addSign(shapes, { ...WALLS, maxX: 3.6 }, MIDDLE, WALL_TOP - 1, 'house', COLOURS.teal);
  },
} satisfies SolidDefinition;
