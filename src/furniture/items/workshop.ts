import { shadeColour } from '../../drawing/colour';
import {
  addDoor,
  addLantern,
  addPanel,
  addSign,
  addWalls,
  addWindow,
  createDoorLight,
  getNightVariant,
  type Walls,
} from '../buildingShape';
import type { ShapeBuilder, SolidDefinition } from '../definition';
import { addCog, addGauge, addPipe, INVENTOR } from '../inventorShape';

const WALLS: Walls = { minX: 0.3, minY: 0.3, maxX: 3.5, maxY: 5.7 };
const WALL_TOP = 62;
const MIDDLE = 2.5;
const BRICK = '#c8684a';

/** The roof goes up and down like the teeth of a saw, with glass on the steep sides. */
const TEETH = [0.3, 2.1, 3.9];
const TOOTH_LENGTH = 1.8;
const TOOTH_HEIGHT = 24;

function addBricks({ startShape, addMark }: ShapeBuilder): void {
  startShape();

  for (let row = 0; row < 8; row++) {
    for (let i = 0; i < 6; i++) {
      const y = WALLS.minY + 0.3 + i * 0.9 + (row % 2) * 0.4;
      const z = 10 + row * 6;

      if (y < WALLS.maxY - 0.1) {
        addMark({ x: WALLS.maxX, y, z }, 4, 1, shadeColour(BRICK, (row + i) % 3 ? -0.16 : 0.14));
      }
    }
  }
}

function addRoof(shapes: ShapeBuilder, isLit: boolean): void {
  const { startShape, addPrism, addBox } = shapes;
  const { minX, maxX } = WALLS;

  for (const start of TEETH) {
    const end = start + TOOTH_LENGTH;

    // The side with glass looks to +y, where people can see it
    startShape();
    addPrism(
      [
        [minX - 0.1, start],
        [maxX + 0.12, start],
        [maxX + 0.12, end],
        [minX - 0.1, end],
      ],
      [
        [minX - 0.1, end - 0.16],
        [maxX + 0.12, end - 0.16],
        [maxX + 0.12, end],
        [minX - 0.1, end],
      ],
      WALL_TOP,
      WALL_TOP + TOOTH_HEIGHT,
      '#5f7f8f',
    );

    for (let i = 0; i < 4; i++) {
      const x = minX + 0.1 + i * 0.8;
      startShape();
      addBox(x, end, WALL_TOP + 4, x + 0.66, end + 0.03, WALL_TOP + TOOTH_HEIGHT - 4, isLit ? '#ffe08a' : '#a9dcee', {
        isGlowing: isLit,
      });
    }

    startShape();
    addBox(
      minX - 0.12,
      end - 0.2,
      WALL_TOP + TOOTH_HEIGHT,
      maxX + 0.16,
      end + 0.06,
      WALL_TOP + TOOTH_HEIGHT + 2,
      INVENTOR.brass,
    );
  }
}

export default {
  name: 'Workshop',
  category: 'scenery',
  width: 4,
  depth: 6,
  height: 128,
  entrance: [4, 2],
  getVariant: getNightVariant,
  getLight: (_furniture, { isDark }) => (isDark ? createDoorLight([4.2, MIDDLE]) : null),
  build(shapes, variant) {
    const { startShape, addBox, addCylinder } = shapes;
    const isLit = variant === 1;
    addWalls(shapes, WALLS, 0, WALL_TOP, { wall: BRICK, trim: INVENTOR.cream });
    addBricks(shapes);
    addRoof(shapes, isLit);
    addDoor(shapes, WALLS, MIDDLE, INVENTOR.teal, isLit);
    addSign(shapes, WALLS, 1, 34, 'wrench', INVENTOR.darkIron);
    addLantern(shapes, WALLS, MIDDLE + 0.85, 38, isLit);
    addWindow(shapes, WALLS, { face: 'right', middle: 1.3, bottom: 22, width: 1, height: 24 }, isLit);
    addWindow(shapes, WALLS, { face: 'right', middle: 2.7, bottom: 22, width: 1, height: 24 }, isLit);

    // Three cogs that turn each other, and a pipe past a gauge
    const front = WALLS.maxX + 0.08;
    addCog(
      shapes,
      { x: front, y: 4.1, z: 42 },
      { radius: 0.58, thickness: 0.12, toothCount: 12, colour: INVENTOR.brass },
    );
    addCog(
      shapes,
      { x: front, y: 5.02, z: 54 },
      { radius: 0.36, thickness: 0.12, toothCount: 8, colour: INVENTOR.copper, angle: 12 },
    );
    addCog(
      shapes,
      { x: front, y: 4.94, z: 27 },
      { radius: 0.3, thickness: 0.12, toothCount: 7, colour: INVENTOR.steel, angle: 8 },
    );
    addPipe(
      shapes,
      [
        { x: front, y: 3.6, z: 6 },
        { x: front, y: 3.6, z: 18 },
        { x: front, y: 5.5, z: 18 },
        { x: front, y: 5.5, z: 60 },
      ],
      0.08,
      INVENTOR.copper,
    );
    addGauge(shapes, { x: front + 0.08, y: 4.2, z: 18 }, 0.24, 0.6);

    // Two chimneys of metal
    for (const { x, y, top } of [
      { x: 1, y: 1, top: 112 },
      { x: 1, y: 1.8, top: 102 },
    ]) {
      startShape();
      addCylinder(x, y, 0.22, WALL_TOP + 4, top, INVENTOR.iron);
      startShape();
      addCylinder(x, y, 0.28, top - 8, top - 5, INVENTOR.brass);
      startShape();
      addCylinder(x, y, 0.3, top, top + 4, INVENTOR.darkIron, { taper: 0.1 });
    }

    startShape();
    addPanel(shapes, WALLS, { face: 'front', start: 1.6, end: 3.4, bottom: 53, top: 56, depth: 0.5 }, INVENTOR.teal);
    startShape();
    addBox(WALLS.maxX + 0.05, 0.45, 6, WALLS.maxX + 0.35, 1.5, 17, '#c98a4f', { bevel: 0.02 });
  },
} satisfies SolidDefinition;
