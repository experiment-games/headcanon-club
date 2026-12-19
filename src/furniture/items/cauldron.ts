import { mixColours, shadeColour } from '../../drawing/colour';
import { COLOURS } from '../../drawing/palette';
import { INGREDIENT_IDS, INGREDIENTS } from '../../magic/ingredients';
import type { SolidDefinition } from '../definition';

const IRON = '#3d3a5c';
const WATER = '#5fa8b8';

/** The colour of what is in it, per state: water, or that of the last ingredient. */
const LIQUIDS = [WATER, ...INGREDIENT_IDS.map((id) => INGREDIENTS[id].colour)];

/** Where bubbles come up, per frame. */
const BUBBLES = [
  [
    [0.38, 0.42],
    [0.6, 0.58],
  ],
  [
    [0.52, 0.36],
    [0.42, 0.62],
  ],
  [
    [0.62, 0.44],
    [0.48, 0.52],
  ],
  [
    [0.4, 0.54],
    [0.58, 0.36],
  ],
];

const FLAME_HEIGHTS = [4, 6, 5, 7];

export default {
  name: 'Cauldron',
  category: 'scenery',
  searchWords: 'magic pot witch wizard',
  width: 1,
  depth: 1,
  stateCount: LIQUIDS.length,
  isCauldron: true,
  useTile: [1, 0],
  frameCount: BUBBLES.length,
  framesPerSecond: 4,
  getLight: ({ state }) => ({ z: 26, radius: state ? 84 : 58, colour: LIQUIDS[state], intensity: state ? 1 : 0.75 }),
  build({ startShape, addBox, addCylinder, addBall }, state, frame) {
    const liquid = LIQUIDS[state];

    // Fire on three logs
    for (const y of [0.24, 0.46, 0.68]) {
      startShape();
      addBox(0.12, y, 0, 0.88, y + 0.1, 3, COLOURS.darkWood);
    }

    for (const [i, x] of [0.28, 0.5, 0.72].entries()) {
      const height = FLAME_HEIGHTS[(frame + i) % FLAME_HEIGHTS.length];
      startShape();
      addCylinder(x, 0.8, 0.09, 2, 4 + height, i % 2 ? '#ffc94d' : '#ff9a3c', { taper: 0.07, isGlowing: true });
      startShape();
      addCylinder(0.84, x, 0.09, 2, 4 + height, i % 2 ? '#ff9a3c' : '#ffc94d', { taper: 0.07, isGlowing: true });
    }

    // Round pot with a thick rim
    startShape();
    addBall({ x: 0.5, y: 0.5, z: 14 }, { x: 0.44, y: 0.44, z: 11 }, IRON, { minZ: 4, maxZ: 21 });
    startShape();
    addCylinder(0.5, 0.5, 0.4, 21, 24, shadeColour(IRON, 0.14), { taper: -0.04 });
    startShape();
    addCylinder(0.5, 0.5, 0.36, 24, 24.6, liquid, { isGlowing: true });

    for (const [x, y] of BUBBLES[frame]) {
      startShape();
      addBall({ x, y, z: 25 }, { x: 0.07, y: 0.07, z: 1.8 }, mixColours(liquid, '#ffffff', 0.45), { minZ: 24 });
    }

    // Handles
    for (const y of [0.02, 0.9]) {
      startShape();
      addBox(0.42, y, 17, 0.58, y + 0.08, 20, shadeColour(IRON, 0.25));
    }
  },
} satisfies SolidDefinition;
