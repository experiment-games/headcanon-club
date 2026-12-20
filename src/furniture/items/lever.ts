import { playBlip } from '../../sound';
import type { SolidDefinition } from '../definition';
import { addPlinth, INVENTOR } from '../inventorShape';

/** Where the stick turns around, and how far it leans to each side, in degrees. */
const HINGE = { x: 0.5, y: 0.5, z: 8 };
const LEAN = 32;

/** Sends a spark every time, whichever way it goes. */
export default {
  name: 'Lever',
  category: 'machines',
  searchWords: 'wire spark switch start pull handle',
  width: 1,
  depth: 1,
  stateCount: 2,
  isQuick: true,
  interaction: {
    use({ furniture }) {
      furniture.state = furniture.state ? 0 : 1;
      playBlip(furniture.state ? 300 : 230, 0.09);
    },
  },
  build(shapes, state) {
    const { startShape, addBox, addBall, addMark, turnParts } = shapes;
    addPlinth(shapes, INVENTOR.teal, 6);

    // Two brass plates with the slot of the stick between them
    for (const x of [0.3, 0.58]) {
      startShape();
      addBox(x, 0.24, 6, x + 0.12, 0.76, 10, INVENTOR.brass, { chamfer: 0.02, taper: [0, 0.08] });
      addMark({ x: x + 0.12, y: 0.5, z: 8 }, 2, 1, INVENTOR.darkBrass);
    }

    startShape();
    addBox(0.42, 0.26, 6, 0.58, 0.74, 7, INVENTOR.darkIron);

    turnParts(HINGE, { sideways: state ? -LEAN : LEAN }, () => {
      startShape();
      addBox(0.455, 0.46, 7, 0.545, 0.54, 25, INVENTOR.steel);
      startShape();
      addBall({ x: 0.5, y: 0.5, z: 28 }, { x: 0.15, y: 0.15, z: 4 }, INVENTOR.red);
      addMark({ x: 0.58, y: 0.54, z: 30 }, 2, 1, '#ffb3a3');
    });
  },
} satisfies SolidDefinition;
