import { NEON } from '../cityShape';
import type { SolidDefinition } from '../definition';

const STONE = '#34324f';
const COLOURS = [NEON.cyan, NEON.violet, NEON.pink];
const SEGMENTS = 14;

/** Three rings of light to walk under, on a low stone at each side. */
export default {
  name: 'Neon arch',
  category: 'scenery',
  width: 1,
  depth: 4,
  height: 84,
  isBuilding: true,
  blockedTiles: [
    [0, 0],
    [0, 3],
  ],
  getLight: () => ({ z: 50, position: [0.5, 2], radius: 92, colour: NEON.violet, intensity: 0.8 }),
  build({ startShape, addBox, turnParts }) {
    for (const y of [0.16, 3.2]) {
      startShape();
      addBox(0.14, y, 0, 0.86, y + 0.64, 10, STONE, { chamfer: 0.06, bevel: 0.03 });
      addBox(0.86, y + 0.08, 4, 0.87, y + 0.56, 5.4, NEON.cyan, { isGlowing: true });
    }

    COLOURS.forEach((colour, i) => {
      const radius = 30 - i * 3.5;
      const x = 0.28 + i * 0.22;
      const middle = { x, y: 2, z: 36 };
      startShape();

      for (const y of [2 - radius / 20, 2 + radius / 20]) {
        addBox(x - 0.04, y - 0.05, 9, x + 0.04, y + 0.05, 37, colour, { isGlowing: true });
      }

      for (let segment = 0; segment < SEGMENTS; segment++) {
        const angle = -90 + ((segment + 0.5) * 180) / SEGMENTS;
        const halfLength = (Math.PI * radius) / SEGMENTS / 20 / 2 + 0.02;
        turnParts(middle, { sideways: angle }, () =>
          addBox(x - 0.04, 2 - halfLength, 36 + radius - 1, x + 0.04, 2 + halfLength, 36 + radius + 1, colour, {
            isGlowing: true,
          }),
        );
      }
    });
  },
} satisfies SolidDefinition;
