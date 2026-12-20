import type { SolidDefinition } from '../definition';
import { addBulb, addGauge, addPipe, INVENTOR } from '../inventorShape';

/** Blows bulbs out of hot glass. In state 1 it works. */
export default {
  name: 'Bulb oven',
  category: 'work',
  searchWords: 'repair shop machine light glass',
  width: 1,
  depth: 1,
  stateCount: 2,
  getLight: ({ state }) => ({
    z: 14,
    position: [0.9, 0.5],
    radius: state ? 60 : 38,
    colour: '#ff9a4a',
    intensity: 0.8,
  }),
  build(shapes, isWorking) {
    const { startShape, addBox, addBall, addMark } = shapes;
    startShape();
    addBox(0.1, 0.08, 0, 0.86, 0.92, 4, INVENTOR.darkIron);
    startShape();
    addBox(0.14, 0.12, 4, 0.84, 0.88, 26, '#c8684a', { chamfer: 0.05 });
    startShape();
    addBall({ x: 0.49, y: 0.5, z: 26 }, { x: 0.36, y: 0.38, z: 10 }, '#b5573d', { minZ: 26 });

    // The mouth of the oven, with fire in it
    startShape();
    addBox(0.84, 0.26, 7, 0.88, 0.74, 21, INVENTOR.brass, { bevel: 0.02 });
    startShape();
    addBox(0.88, 0.32, 8.5, 0.9, 0.68, 19, isWorking ? '#fff0a0' : '#ff9a4a', { isGlowing: true });
    addMark({ x: 0.9, y: 0.42, z: 12 }, 2, 4, isWorking ? '#ffb347' : '#ffe08a');
    addMark({ x: 0.9, y: 0.58, z: 11 }, 2, 3, isWorking ? '#ffb347' : '#ffe08a');

    // A hatch at the back, where the sand goes in
    startShape();
    addBox(0.1, 0.28, 8, 0.14, 0.72, 21, INVENTOR.brass, { bevel: 0.02 });
    startShape();
    addBox(0.08, 0.34, 10, 0.1, 0.66, 19, INVENTOR.teal);
    addMark({ x: 0.08, y: 0.6, z: 14.5 }, 1, 3, INVENTOR.paleBrass);

    for (const z of [8, 15, 22]) {
      startShape();
      addBox(0.12, 0.1, z, 0.86, 0.9, z + 1.4, '#a8503a', { chamfer: 0.05 });
    }

    addPipe(
      shapes,
      [
        { x: 0.3, y: 0.5, z: 34 },
        { x: 0.3, y: 0.5, z: 50 },
        { x: 0.3, y: 0.2, z: 50 },
      ],
      0.08,
      INVENTOR.copper,
    );
    addGauge(shapes, { x: 0.6, y: 0.5, z: 41 }, 0.16, isWorking ? 0.85 : 0.35);

    for (const y of [0.18, 0.82]) {
      addBulb(shapes, { x: 0.72, y, z: 27 }, isWorking ? 0.13 : 0.11, Boolean(isWorking));
    }
  },
} satisfies SolidDefinition;
