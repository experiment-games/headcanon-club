import { COLOURS } from '../../drawing/palette';
import { getNightVariant } from '../buildingShape';
import type { SolidDefinition } from '../definition';

export default {
  name: 'Street lamp',
  category: 'scenery',
  width: 1,
  depth: 1,
  height: 74,
  getVariant: getNightVariant,
  getLight: (_furniture, { isDark }) => (isDark ? { z: 50, radius: 84, colour: '#ffd98a', intensity: 0.6 } : null),
  build({ startShape, addCylinder, addBall }, variant) {
    const isGlowing = variant === 1;
    startShape();
    addCylinder(0.5, 0.5, 0.17, 0, 5, COLOURS.navy, { taper: 0.06 });
    addCylinder(0.5, 0.5, 0.055, 5, 50, COLOURS.navy);
    startShape();
    addCylinder(0.5, 0.5, 0.14, 50, 52, COLOURS.navy);
    startShape();
    addCylinder(0.5, 0.5, 0.15, 52, 63, isGlowing ? '#ffeeb0' : '#dfe9f2', { isGlowing, taper: -0.05 });
    startShape();
    addCylinder(0.5, 0.5, 0.25, 63, 68, COLOURS.navy, { taper: 0.18 });
    addBall({ x: 0.5, y: 0.5, z: 69 }, { x: 0.05, y: 0.05, z: 1.5 }, COLOURS.mustard);
  },
} satisfies SolidDefinition;
