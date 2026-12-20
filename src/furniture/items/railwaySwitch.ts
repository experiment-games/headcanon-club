import { playBlip } from '../../sound';
import type { SolidDefinition } from '../definition';
import { addPlinth, INVENTOR, WAY_COLOURS } from '../inventorShape';

/** How high the middle of the board on top is, in pixels. */
const BOARD = 42;

/** How high the middle of the lamps is, in pixels. */
const LAMP = 25;

/** Sends the first spark one way, and the next one the other way. */
export default {
  name: 'Railway switch',
  category: 'machines',
  searchWords: 'wire spark points train left right turn',
  width: 1,
  depth: 1,
  stateCount: 2,
  sendsTwoWays: true,
  interaction: {
    use({ furniture }) {
      furniture.state = furniture.state ? 0 : 1;
      playBlip(furniture.state ? 380 : 320);
    },
  },
  onSpark({ furniture }) {
    const way = furniture.state ? 1 : 0;
    furniture.state = way ? 0 : 1;

    return { way };
  },
  build(shapes, way) {
    const { startShape, addBox, addCylinder, addPrism, addBall, turnParts } = shapes;
    addPlinth(shapes, '#6b4a3a');

    // Two rails that part
    for (const { y, bend } of [
      { y: 0.36, bend: -0.1 },
      { y: 0.58, bend: 0.1 },
    ]) {
      const outline: [number, number][] = [
        [0.2, y],
        [0.8, y + bend],
        [0.8, y + bend + 0.06],
        [0.2, y + 0.06],
      ];
      startShape();
      addPrism(outline, outline, 5, 7, INVENTOR.steel);
    }

    startShape();
    addCylinder(0.5, 0.5, 0.07, 5, BOARD, INVENTOR.darkIron);
    startShape();
    addCylinder(0.5, 0.5, 0.11, 5, 8, INVENTOR.brass, { taper: 0.03 });

    // A lamp on each side, in the colour of its wires. Only the one of the next spark is on.
    startShape();
    addBox(0.46, 0.2, LAMP - 1, 0.54, 0.8, LAMP + 1, INVENTOR.darkIron);

    WAY_COLOURS.forEach((colour, i) => {
      const isLit = i === way;
      const y = i ? 0.82 : 0.18;
      startShape();
      addBall({ x: 0.5, y, z: LAMP }, { x: 0.17, y: 0.17, z: 3.8 }, isLit ? colour : INVENTOR.lampOff);
      startShape();
      addCylinder(0.5, y, 0.12, LAMP + 3, LAMP + 4.4, INVENTOR.darkIron);
    });

    // The round board on top has the colour of the wires that the next spark takes
    const board = { x: 0.5, y: 0.5, z: BOARD };
    turnParts(board, { forward: -90 }, () => {
      startShape();
      addCylinder(board.x, board.y, 0.33, board.z - 1, board.z + 1, INVENTOR.darkIron);

      for (const [bottom, top] of [
        [board.z + 1, board.z + 1.6],
        [board.z - 1.6, board.z - 1],
      ]) {
        startShape();
        addCylinder(board.x, board.y, 0.26, bottom, top, WAY_COLOURS[way], { isGlowing: true });
      }
    });
  },
} satisfies SolidDefinition;
