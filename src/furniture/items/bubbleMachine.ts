import { playSlide } from '../../sound';
import type { SolidDefinition } from '../definition';
import { addCog, INVENTOR } from '../inventorShape';

export default {
  name: 'Bubble machine',
  category: 'machines',
  searchWords: 'wire spark soap blow party',
  width: 1,
  depth: 1,
  interaction: {
    use({ blowBubbles }) {
      blowBubbles();
      playSlide(420, 960, 0.2, 0.05);
    },
  },
  build(shapes) {
    const { startShape, addBox, addBall, addCylinder, addMark, turnParts } = shapes;

    for (const x of [0.2, 0.7]) {
      for (const y of [0.2, 0.7]) {
        startShape();
        addBox(x, y, 0, x + 0.1, y + 0.1, 4, INVENTOR.darkIron);
      }
    }

    startShape();
    addBox(0.16, 0.16, 4, 0.84, 0.84, 17, '#8f6bd0', { chamfer: 0.06, bevel: 0.05 });
    startShape();
    addBox(0.14, 0.14, 7, 0.86, 0.86, 9, INVENTOR.brass, { chamfer: 0.06 });

    // A window that shows the soap
    startShape();
    addBox(0.84, 0.26, 10.5, 0.86, 0.5, 15, '#9fe8ff', { isGlowing: true });
    addMark({ x: 0.86, y: 0.34, z: 13.5 }, 1, 1, '#fffdf6');
    addCog(
      shapes,
      { x: 0.87, y: 0.68, z: 12.5 },
      { radius: 0.11, thickness: 0.04, toothCount: 6, colour: INVENTOR.copper },
    );

    // A crank at the back, which pumps the air
    const crank = { x: 0.12, y: 0.5, z: 12 };
    turnParts(crank, { twist: 180 }, () =>
      addCog(shapes, crank, { radius: 0.15, thickness: 0.06, toothCount: 7, colour: INVENTOR.brass }),
    );
    startShape();
    addBox(0.04, 0.56, 13, 0.1, 0.62, 15, INVENTOR.darkIron);
    startShape();
    addBall({ x: 0.03, y: 0.59, z: 14 }, { x: 0.05, y: 0.05, z: 1.6 }, INVENTOR.red);

    // A jar of soap on top, with a tube to the horn
    startShape();
    addCylinder(0.66, 0.26, 0.1, 17, 23, '#f7a8c4', { bevel: 0.03 });
    startShape();
    addCylinder(0.66, 0.26, 0.07, 23, 25, INVENTOR.brass);
    startShape();
    addBox(0.52, 0.3, 19, 0.6, 0.42, 20.6, INVENTOR.steel);

    // The horn that the bubbles come out of
    startShape();
    addCylinder(0.46, 0.5, 0.1, 17, 22, INVENTOR.darkBrass);
    startShape();
    addCylinder(0.46, 0.5, 0.11, 22, 32, INVENTOR.brass, { taper: -0.2 });
    startShape();
    addCylinder(0.46, 0.5, 0.27, 32, 32.6, '#c9f2ff');
    startShape();
    addCylinder(0.46, 0.5, 0.285, 31, 32, INVENTOR.paleBrass);
  },
} satisfies SolidDefinition;
