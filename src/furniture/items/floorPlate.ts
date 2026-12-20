import { shadeColour } from '../../drawing/colour';
import { fillPolygon } from '../../drawing/pixels';
import type { Vector } from '../../types';
import type { FlatDefinition } from '../definition';
import { INVENTOR } from '../inventorShape';

const CORNERS: Vector[] = [
  [0, 0],
  [1, 0],
  [1, 1],
  [0, 1],
];

/** How far it sticks out above its frame, in pixels, until someone stands on it. */
const RISE = 2;

export default {
  name: 'Floor plate',
  category: 'machines',
  searchWords: 'wire spark step walk stand switch',
  width: 1,
  depth: 1,
  stateCount: 2,
  isFlat: true,
  isFloorPlate: true,
  draw({ context, toScreen, fill }, _surroundings, isPressed) {
    const colour = isPressed ? '#5fe0bb' : INVENTOR.teal;
    const height = isPressed ? 0 : RISE;

    const fillPlate = (margin: number, rise: number, plateColour: string) => {
      const size = 1 - 2 * margin;
      const points = CORNERS.map(([x, y]): Vector => {
        const [left, top] = toScreen(margin + x * size, margin + y * size);

        return [left, top - rise];
      });
      fillPolygon(context, points, plateColour);
    };

    fill(0.05, INVENTOR.darkIron);
    fill(0.09, INVENTOR.brass);
    fill(0.17, INVENTOR.darkIron);

    for (let rise = 0; rise < height; rise++) {
      fillPlate(0.2, rise, shadeColour(colour, -0.35));
    }

    fillPlate(0.2, height, shadeColour(colour, 0.25));
    fillPlate(0.24, height, colour);
    fillPlate(0.36, height, isPressed ? '#fffbe0' : INVENTOR.paleBrass);
  },
} satisfies FlatDefinition;
