import { shadeColour } from '../../drawing/colour';
import { COLOURS } from '../../drawing/palette';
import type { SolidDefinition } from '../definition';
import { addLegs } from '../legShape';

const FIELD = '#3f9a5a';
const CASE = '#7a4630';

const BLUE = '#5c8fd6';

/** The rods with players: their y, team, and where the players stand along x. */
const RODS: [y: number, team: string, players: number[]][] = [
  [0.42, COLOURS.coral, [0.5]],
  [0.8, BLUE, [0.32, 0.68]],
  [1.2, COLOURS.coral, [0.32, 0.68]],
  [1.58, BLUE, [0.5]],
];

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
      { height: 13, thickness: 0.14, colour: shadeColour(CASE, -0.2) },
    );

    // Case with an open top
    startShape();
    addBox(0.08, 0.08, 12, 0.92, 1.92, 17, CASE);
    startShape();
    addBox(0.15, 0.15, 17, 0.85, 1.85, 18, FIELD);
    addBox(0.15, 0.98, 18, 0.85, 1.02, 18.5, '#e9f5e4');
    startShape();
    addCylinder(0.56, 1.04, 0.045, 18, 20, '#fffdf6');

    for (const x of [0.08, 0.85]) {
      startShape();
      addBox(x, 0.08, 17, x + 0.07, 1.92, 21, CASE, { bevel: 0.015 });
    }

    for (const y of [0.08, 1.85]) {
      startShape();
      addBox(0.08, y, 17, 0.92, y + 0.07, 21, CASE, { bevel: 0.015 });
    }

    // Every team has its handles on its own side.
    for (const [y, team, players] of RODS) {
      const handleX = team === BLUE ? 0 : 0.94;
      startShape();
      addBox(0.02, y - 0.015, 21, 0.98, y + 0.015, 22, '#c9cfe0');
      startShape();
      addBox(handleX, y - 0.04, 20, handleX + 0.06, y + 0.04, 23, COLOURS.dark);

      for (const x of players) {
        startShape();
        addBox(x - 0.05, y - 0.04, 19, x + 0.05, y + 0.04, 24, team);
        addBox(x - 0.04, y - 0.04, 24, x + 0.04, y + 0.04, 26, '#f6d7c0');
      }
    }
  },
} satisfies SolidDefinition;
