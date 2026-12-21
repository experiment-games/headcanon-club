import { shadeColour } from '../../drawing/colour';
import type { SolidDefinition, SurroundingPart } from '../definition';
import { addCog, INVENTOR } from '../inventorShape';
import { addSpring } from '../springShape';

const LEATHER = INVENTOR.red;
const CUSHION = shadeColour(LEATHER, 0.1);
const BUTTON = INVENTOR.paleBrass;
const COIL = '#dfe5f4';
const SPRING_HEIGHT = 7;
const FRAME_TOP = SPRING_HEIGHT + 3;
const SEAT_HEIGHT = FRAME_TOP + 3;

/** An armchair that stands on four big springs. */
export default {
  category: 'seats',
  foundAt: 'activity',
  collectedWith: 'scrapyardRun',
  width: 1,
  depth: 1,
  seats: [[0, 0]],
  seatHeight: SEAT_HEIGHT,
  build(shapes) {
    const { startShape, addBox, addBall, addCylinder, addMark } = shapes;

    for (const x of [0.2, 0.8]) {
      for (const y of [0.2, 0.8]) {
        startShape();
        addCylinder(x, y, 0.13, 0, 1, INVENTOR.darkIron);
        addSpring(shapes, { x, y, z: 1 }, { radius: 0.12, height: SPRING_HEIGHT - 1, coils: 3, colour: COIL });
      }
    }

    // A tray of brass holds the cushions
    startShape();
    addBox(0.07, 0.07, SPRING_HEIGHT, 0.93, 0.93, FRAME_TOP, INVENTOR.brass, { chamfer: 0.05 });

    for (const offset of [0.25, 0.5, 0.75]) {
      addMark({ x: 0.93, y: offset, z: SPRING_HEIGHT + 1.5 }, 1, 1, INVENTOR.darkBrass);
      addMark({ x: offset, y: 0.93, z: SPRING_HEIGHT + 1.5 }, 1, 1, INVENTOR.darkBrass);
    }

    startShape();
    addBox(0.3, 0.24, FRAME_TOP, 0.94, 0.76, SEAT_HEIGHT, CUSHION, { chamfer: 0.04, bevel: 0.03 });

    // The back, with a round top and buttons
    startShape('back');
    addBox(0.08, 0.1, FRAME_TOP, 0.27, 0.9, FRAME_TOP + 16, LEATHER, { chamfer: 0.04 });
    addBox(0.08, 0.1, FRAME_TOP + 16, 0.27, 0.9, FRAME_TOP + 20, LEATHER, {
      chamfer: 0.04,
      taper: [0.01, 0.16],
      bevel: 0.03,
    });
    startShape('back');
    addBox(0.27, 0.24, SEAT_HEIGHT, 0.37, 0.76, FRAME_TOP + 17, CUSHION, { chamfer: 0.03, bevel: 0.03 });

    for (const across of [0.4, 0.6]) {
      addMark({ x: 0.37, y: across, z: FRAME_TOP + 11 }, 1, 1, BUTTON);
    }

    addMark({ x: 0.37, y: 0.5, z: FRAME_TOP + 14 }, 1, 1, BUTTON);

    // A cog on the back of it, for whoever walks past
    addCog(
      { ...shapes, startShape: () => startShape('back') },
      { x: 0.07, y: 0.5, z: FRAME_TOP + 10 },
      { radius: 0.2, thickness: 0.04, toothCount: 8, colour: INVENTOR.brass, isTwoSided: true },
    );

    const arms: [SurroundingPart, number][] = [
      ['left', 0.08],
      ['right', 0.76],
    ];

    for (const [part, minY] of arms) {
      const maxY = minY + 0.16;
      const middle = minY + 0.08;
      startShape(part);
      addBox(0.27, minY, FRAME_TOP, 0.92, maxY, FRAME_TOP + 6, LEATHER, { chamfer: 0.03 });
      startShape(part);
      addBox(0.25, minY - 0.02, FRAME_TOP + 6, 0.94, maxY + 0.02, FRAME_TOP + 8.5, INVENTOR.copper, {
        chamfer: 0.04,
        bevel: 0.03,
      });
      startShape(part);
      addBall({ x: 0.9, y: middle, z: FRAME_TOP + 9.5 }, { x: 0.075, y: 0.075, z: 1.8 }, INVENTOR.paleBrass);
    }
  },
} satisfies SolidDefinition;
