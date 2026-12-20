import { shadeColour } from '../../drawing/colour';
import { COLOURS } from '../../drawing/palette';
import { NEON } from '../cityShape';
import type { SolidDefinition } from '../definition';

const BODY = '#4a4770';
const TOP = 18;

export default {
  name: 'Office desk',
  category: 'tables',
  searchWords: 'computer screen work detective city',
  width: 1,
  depth: 2,
  getLight: () => ({ z: 30, position: [0.8, 0.8], radius: 52, colour: NEON.cyan, intensity: 0.6 }),
  build({ startShape, addBox, addCylinder, addMark }) {
    for (const y of [0.1, 1.5]) {
      startShape();
      addBox(0.2, y, 0, 0.8, y + 0.4, TOP - 2, BODY);
      addBox(0.8, y + 0.05, 3, 0.82, y + 0.35, 8, shadeColour(BODY, 0.16));
      addBox(0.8, y + 0.05, 9.5, 0.82, y + 0.35, 14.5, shadeColour(BODY, 0.16));
    }

    startShape();
    addBox(0.1, 0.04, TOP - 2, 0.92, 1.96, TOP, '#8a5230', { bevel: 0.02 });
    addBox(0.92, 0.08, TOP - 1.5, 0.93, 1.92, TOP - 0.7, NEON.amber, { isGlowing: true });

    // A thin screen with a map of the city on it
    startShape();
    addBox(0.3, 0.6, TOP, 0.46, 0.9, TOP + 1, COLOURS.dark);
    addBox(0.34, 0.72, TOP, 0.38, 0.78, TOP + 5, COLOURS.dark);
    startShape();
    addBox(0.32, 0.26, TOP + 4, 0.38, 1.24, TOP + 18, COLOURS.dark, { bevel: 0.01 });
    startShape();
    addBox(0.38, 0.31, TOP + 5, 0.39, 1.19, TOP + 17, '#1f5f86', { isGlowing: true });

    for (const [y, z, width, colour] of [
      [0.5, 14, 4, NEON.cyan],
      [0.94, 11, 5, NEON.cyan],
      [0.62, 8, 3, NEON.amber],
      [1.02, 15, 2, NEON.pink],
    ] as const) {
      addMark({ x: 0.39, y, z: TOP + z }, width, 1, colour);
    }

    // Papers, a magnifying glass and something hot to drink
    startShape();
    addBox(0.5, 1.34, TOP, 0.82, 1.66, TOP + 0.6, '#fffdf6');
    addBox(0.44, 1.4, TOP + 0.6, 0.74, 1.72, TOP + 1.2, '#fff0c4');
    startShape();
    addCylinder(0.62, 1.52, 0.09, TOP + 1.2, TOP + 2, COLOURS.mustard);
    addCylinder(0.62, 1.52, 0.06, TOP + 1.4, TOP + 2.2, '#c8ecfa');
    addBox(0.68, 1.56, TOP + 1.2, 0.84, 1.62, TOP + 2, COLOURS.darkWood);
    startShape();
    addCylinder(0.7, 0.34, 0.07, TOP, TOP + 5, '#ee5a5a', { taper: -0.015 });
  },
} satisfies SolidDefinition;
