import { shadeColour } from '../../drawing/colour';
import { COLOURS } from '../../drawing/palette';
import type { SolidDefinition } from '../definition';
import {
  FOOSBALL_BALL,
  FOOSBALL_CASE,
  FOOSBALL_COLOURS,
  FOOSBALL_FIELD,
  FOOSBALL_LINE,
  FOOSBALL_ROD,
  FOOSBALL_RODS,
  FOOSBALL_SKIN,
} from '../foosballShape';
import { addLegs } from '../legShape';

const FIELD = { minX: 0.15, minY: 0.15, width: 0.7, length: 1.7 };

export default {
  name: 'Table football',
  category: 'sport',
  searchWords: 'foosball soccer game play',
  unlockPrice: 35,
  width: 1,
  depth: 2,
  build(shapes) {
    const { startShape, addBox, addCylinder } = shapes;
    addLegs(
      shapes,
      { minX: 0.14, minY: 0.12, maxX: 0.86, maxY: 1.88 },
      { height: 13, thickness: 0.14, colour: shadeColour(FOOSBALL_CASE, -0.2) },
    );

    // Case with an open top
    startShape();
    addBox(0.08, 0.08, 12, 0.92, 1.92, 17, FOOSBALL_CASE);
    startShape();
    addBox(FIELD.minX, FIELD.minY, 17, FIELD.minX + FIELD.width, FIELD.minY + FIELD.length, 18, FOOSBALL_FIELD);
    addBox(FIELD.minX, 0.98, 18, FIELD.minX + FIELD.width, 1.02, 18.5, FOOSBALL_LINE);
    startShape();
    addCylinder(0.56, 1.04, 0.045, 18, 20, FOOSBALL_BALL);

    for (const x of [0.08, 0.85]) {
      startShape();
      addBox(x, 0.08, 17, x + 0.07, 1.92, 21, FOOSBALL_CASE, { bevel: 0.015 });
    }

    for (const y of [0.08, 1.85]) {
      startShape();
      addBox(0.08, y, 17, 0.92, y + 0.07, 21, FOOSBALL_CASE, { bevel: 0.015 });
    }

    for (const { team, position, players } of FOOSBALL_RODS) {
      const y = FIELD.minY + position * FIELD.length;
      const handleX = team === 0 ? 0 : 0.94;
      startShape();
      addBox(0.02, y - 0.015, 21, 0.98, y + 0.015, 22, FOOSBALL_ROD);
      startShape();
      addBox(handleX, y - 0.04, 20, handleX + 0.06, y + 0.04, 23, COLOURS.dark);

      for (const player of players) {
        const x = FIELD.minX + player * FIELD.width;
        startShape();
        addBox(x - 0.05, y - 0.04, 19, x + 0.05, y + 0.04, 24, FOOSBALL_COLOURS[team]);
        addBox(x - 0.04, y - 0.04, 24, x + 0.04, y + 0.04, 26, FOOSBALL_SKIN);
      }
    }
  },
} satisfies SolidDefinition;
