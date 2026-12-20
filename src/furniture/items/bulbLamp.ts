import { getNightVariant } from '../buildingShape';
import type { SolidDefinition } from '../definition';
import { addBulb, addCog, addGauge, addPipe, INVENTOR } from '../inventorShape';

export default {
  name: 'Bulb lamp',
  category: 'scenery',
  width: 1,
  depth: 1,
  height: 76,
  getVariant: getNightVariant,
  getLight: (_furniture, { isDark }) => (isDark ? { z: 48, radius: 88, colour: '#ffd98a', intensity: 1 } : null),
  build(shapes, isLit) {
    const { startShape, addCylinder, turnParts } = shapes;
    startShape();
    addCylinder(0.5, 0.5, 0.28, 0, 3, INVENTOR.darkIron, { bevel: 0.04 });

    // A little tank at the foot, with a band and a dial
    startShape();
    addCylinder(0.5, 0.5, 0.2, 3, 15, INVENTOR.teal, { bevel: 0.05 });
    startShape();
    addCylinder(0.5, 0.5, 0.215, 6, 8, INVENTOR.brass);
    addGauge(shapes, { x: 0.71, y: 0.5, z: 11 }, 0.1, 0.4);

    // The pipe goes around a corner on its way up, past a tap
    addPipe(
      shapes,
      [
        { x: 0.5, y: 0.5, z: 15 },
        { x: 0.5, y: 0.5, z: 28 },
        { x: 0.5, y: 0.3, z: 33 },
        { x: 0.5, y: 0.3, z: 42 },
        { x: 0.5, y: 0.5, z: 47 },
        { x: 0.5, y: 0.5, z: 54 },
      ],
      0.07,
      INVENTOR.copper,
    );

    const tap = { x: 0.59, y: 0.3, z: 37.5 };
    turnParts(tap, { forward: -90 }, () => {
      startShape();
      addCylinder(tap.x, tap.y, 0.035, tap.z - 2, tap.z + 1, INVENTOR.darkIron);
      startShape();
      addCylinder(tap.x, tap.y, 0.13, tap.z + 1, tap.z + 2.2, INVENTOR.red);
    });

    addCog(
      shapes,
      { x: 0.5, y: 0.5, z: 22 },
      { radius: 0.16, thickness: 0.1, toothCount: 7, colour: INVENTOR.brass, isTwoSided: true },
    );

    // A cup of brass holds the bulb
    startShape();
    addCylinder(0.5, 0.5, 0.12, 52, 55, INVENTOR.darkBrass, { taper: -0.1 });
    addCylinder(0.5, 0.5, 0.22, 55, 57, INVENTOR.brass);
    addBulb(shapes, { x: 0.5, y: 0.5, z: 55 }, 0.27, Boolean(isLit));
  },
} satisfies SolidDefinition;
