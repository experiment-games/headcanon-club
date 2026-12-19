import { shadeColour } from '../../drawing/colour';
import { COLOURS } from '../../drawing/palette';
import {
  addDoor,
  addSideWindows,
  addSign,
  addWalls,
  addWindow,
  createDoorLight,
  getNightVariant,
} from '../buildingShape';
import type { SolidDefinition } from '../definition';

const WALLS = { minX: 0.35, minY: 0.35, maxX: 4.5, maxY: 4.65 };
const WALL_TOP = 58;
const WINDOW = { bottom: 28, width: 1, height: 18 };
const MIDDLE = 2.5;
const ROOF = '#5b86c9';
const ROOF_HEIGHT = 30;
const ROOF_STEPS = 10;

/** The painted lines around the hall: where they start, and their colour. */
const LINES: [bottom: number, colour: string][] = [
  [9, COLOURS.coral],
  [14, COLOURS.mustard],
];

/** Half of the width of the round roof at a part of its height, in tiles. */
function getRoofReach(part: number): number {
  return (MIDDLE - WALLS.minY + 0.12) * Math.sqrt(Math.max(0.02, 1 - part * part));
}

export default {
  name: 'Gym hall',
  category: 'scenery',
  width: 5,
  depth: 5,
  height: 100,
  entrance: [5, 2],
  getVariant: getNightVariant,
  getLight: (_furniture, { isDark }) => (isDark ? createDoorLight([5.2, MIDDLE]) : null),
  build(shapes, variant) {
    const { startShape, addBox } = shapes;
    const isLit = variant === 1;
    addWalls(shapes, WALLS, 0, WALL_TOP, { wall: '#dfe6f4', trim: COLOURS.navy });

    for (const [bottom, colour] of LINES) {
      startShape();
      addBox(0.34, 0.34, bottom, 4.52, 4.66, bottom + 4, colour);
    }

    addDoor(shapes, WALLS, MIDDLE, COLOURS.navy, isLit);
    addSideWindows(shapes, WALLS, [1.1, 2.4, 3.7], WINDOW, isLit);

    for (const middle of [1.05, 3.95]) {
      addWindow(shapes, WALLS, { face: 'front', middle, ...WINDOW }, isLit);
    }

    // Round roof
    startShape();

    for (let i = 0; i < ROOF_STEPS; i++) {
      const reach = getRoofReach(i / ROOF_STEPS);
      const taper = reach - getRoofReach((i + 1) / ROOF_STEPS);
      const bottom = WALL_TOP + (i * ROOF_HEIGHT) / ROOF_STEPS;
      const top = bottom + ROOF_HEIGHT / ROOF_STEPS;
      const colour = shadeColour(ROOF, i * 0.015);
      addBox(0.25, MIDDLE - reach, bottom, 4.6, MIDDLE + reach, top, colour, { taper: [0, taper] });
    }

    addSign(shapes, { ...WALLS, maxX: 4.6 }, MIDDLE, WALL_TOP + 3, 'basketball', COLOURS.cream);
  },
} satisfies SolidDefinition;
