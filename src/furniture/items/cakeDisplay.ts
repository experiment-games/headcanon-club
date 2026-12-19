import { COLOURS } from '../../drawing/palette';
import { addCounter } from '../counterShape';
import type { SolidDefinition } from '../definition';

export default {
  name: 'Cake display',
  category: 'work',
  searchWords: 'cafe food',
  width: 1,
  depth: 1,
  isCounter: true,
  build(shapes) {
    const { startShape, addBox, addCylinder, addBall, addGlass } = shapes;
    addCounter(shapes);
    startShape();
    addBox(0.12, 0.1, 18, 0.76, 0.9, 19, COLOURS.cream);

    // Chocolate cake with a cherry
    startShape();
    addCylinder(0.44, 0.31, 0.15, 19, 22, '#8a5230');
    addCylinder(0.44, 0.31, 0.15, 22, 24, '#f7c6d9', { bevel: 0.03 });
    startShape();
    addBall({ x: 0.44, y: 0.31, z: 25 }, { x: 0.05, y: 0.05, z: 1.5 }, '#e0433d');

    // Lemon cake
    startShape();
    addCylinder(0.44, 0.69, 0.14, 19, 22, COLOURS.mustard);
    addCylinder(0.44, 0.69, 0.14, 22, 23, '#fffdf6');

    startShape();
    addGlass(0.14, 0.12, 19, 0.74, 0.88, 29, '#c8ecfa', 0.28);
  },
} satisfies SolidDefinition;
