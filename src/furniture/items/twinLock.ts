import { TILE_LENGTH } from '../../config';
import { playBlip } from '../../sound';
import type { SolidDefinition } from '../definition';
import { addPlinth, INVENTOR } from '../inventorShape';

/** Opens once sparks from two different pieces came in. The first one waits for as long as it takes. */
export default {
  name: 'Twin lock',
  category: 'machines',
  searchWords: 'wire spark two both together key padlock',
  width: 1,
  depth: 1,
  stateCount: 2,
  interaction: {
    isAvailable: ({ furniture }) => furniture.state === 1,
    use({ furniture }) {
      furniture.state = 0;
      playBlip(240);
    },
  },
  onSpark({ furniture, from, previousFrom }) {
    const isOpening = furniture.state === 1 && previousFrom !== null && previousFrom !== from;
    furniture.state = isOpening ? 0 : 1;

    return { isStopped: !isOpening };
  },
  build(shapes, isHalfOpen) {
    const { startShape, addBox, addCylinder, addMark, turnParts } = shapes;
    addPlinth(shapes, INVENTOR.iron);

    // The shackle goes from one half to the other
    startShape();

    for (const y of [0.24, 0.66]) {
      addBox(0.44, y, 23, 0.56, y + 0.1, 34, INVENTOR.steel);
    }

    addBox(0.44, 0.24, 33, 0.56, 0.76, 38, INVENTOR.steel, { taper: [0, 0.1] });

    [INVENTOR.brass, INVENTOR.copper].forEach((colour, half) => {
      const isLit = half === 0 && Boolean(isHalfOpen);
      const y = 0.1 + half * 0.4;
      const middle = y + 0.2;
      startShape();
      addBox(0.3, y, 5, 0.7, y + 0.4, 24, colour, { chamfer: 0.04, bevel: 0.03 });

      // A keyhole on the front and on the back, which lights up when its spark is in
      for (const side of [-1, 1]) {
        const plate = { x: 0.5 + side * 0.2, y: middle, z: 15 };
        turnParts(plate, { forward: side * -90 }, () => {
          startShape();
          addCylinder(plate.x, plate.y, 0.15, plate.z, plate.z + 1.2, isLit ? INVENTOR.lampOn : INVENTOR.darkBrass, {
            isGlowing: isLit,
          });
        });

        const surface = plate.x + (side * 1.2) / TILE_LENGTH;
        addMark({ x: surface, y: middle, z: 16 }, 2, 2, INVENTOR.darkIron);
        addMark({ x: surface, y: middle, z: 14 }, 1, 3, INVENTOR.darkIron);
      }
    });
  },
} satisfies SolidDefinition;
