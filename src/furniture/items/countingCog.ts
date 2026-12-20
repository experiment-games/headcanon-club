import { playBlip } from '../../sound';
import type { SolidDefinition } from '../definition';
import { addCog, addPlinth, INVENTOR } from '../inventorShape';

/** Only one in this many sparks goes on. */
const COUNT = 3;
const TOOTH_COUNT = 9;

export default {
  name: 'Counting cog',
  category: 'machines',
  searchWords: 'wire spark gear wheel three third count',
  width: 1,
  depth: 1,
  stateCount: COUNT,
  interaction: {
    use({ furniture }) {
      furniture.state = (furniture.state + 1) % COUNT;
      playBlip(260 + furniture.state * 60);
    },
  },
  onSpark({ furniture }) {
    furniture.state = (furniture.state + 1) % COUNT;

    return { isStopped: furniture.state !== 0 };
  },
  build(shapes, count) {
    const { startShape, addBox, addBall, addCylinder } = shapes;
    addPlinth(shapes, INVENTOR.iron);

    // Two posts hold the cog, and the bar with the lamps above it
    for (const y of [0.06, 0.86]) {
      startShape();
      addBox(0.4, y, 5, 0.6, y + 0.08, 39, INVENTOR.darkBrass, { taper: [0.05, 0] });
    }

    startShape();
    addBox(0.47, 0.1, 20, 0.53, 0.9, 22, INVENTOR.steel);
    addCog(
      shapes,
      { x: 0.5, y: 0.5, z: 21 },
      {
        radius: 0.4,
        thickness: 0.14,
        toothCount: TOOTH_COUNT,
        colour: INVENTOR.copper,
        angle: (count * 360) / TOOTH_COUNT / COUNT,
        isTwoSided: true,
      },
    );
    startShape();
    addBox(0.41, 0.06, 38, 0.59, 0.94, 41, INVENTOR.brass, { chamfer: 0.03, bevel: 0.03 });

    // A lamp for every spark that it has counted
    for (let i = 0; i < COUNT; i++) {
      const isLit = i < count;
      const y = 0.24 + i * 0.26;
      startShape();
      addCylinder(0.5, y, 0.08, 41, 42.4, INVENTOR.darkIron);
      startShape();
      addBall({ x: 0.5, y, z: 44 }, { x: 0.11, y: 0.11, z: 2.6 }, isLit ? INVENTOR.lampOn : INVENTOR.lampOff);
    }
  },
} satisfies SolidDefinition;
