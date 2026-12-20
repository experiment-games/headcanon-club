import { COLOURS } from '../../drawing/palette';
import { NEON } from '../cityShape';
import type { SolidDefinition } from '../definition';

const STAR_POINTS = 5;

export default {
  name: 'Star keyboard stand',
  category: 'scenery',
  width: 1,
  depth: 1,
  givesGarment: 'starKeyboard',
  getLight: () => ({ z: 30, radius: 44, colour: NEON.pink, intensity: 0.5 }),
  build({ startShape, addBox, addCylinder, turnParts }) {
    const middle = { x: 0.5, y: 0.5, z: 20 };
    startShape();
    addCylinder(0.5, 0.5, 0.3, 0, 3, COLOURS.dark, { bevel: 0.03 });
    addCylinder(0.5, 0.5, 0.305, 1, 2, NEON.pink, { isGlowing: true });
    addBox(0.36, 0.46, 3, 0.42, 0.54, 40, '#57527d');
    startShape();

    for (let i = 0; i < STAR_POINTS; i++) {
      turnParts(middle, { sideways: (i * 360) / STAR_POINTS }, () =>
        addBox(0.44, 0.3, middle.z - 2, 0.54, 0.7, middle.z + 13, '#e2559a', { taper: [0, 0.18] }),
      );
    }

    startShape();
    addBox(0.46, 0.4, middle.z + 8, 0.54, 0.6, middle.z + 34, COLOURS.dark);

    for (let i = 0; i < 8; i++) {
      const z = middle.z + 9 + i * 3;
      startShape();
      addBox(0.54, 0.42, z, 0.56, 0.58, z + 2.2, i % 3 === 1 ? '#57527d' : '#fffdf6');
    }
  },
} satisfies SolidDefinition;
