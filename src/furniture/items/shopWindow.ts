import { shadeColour } from '../../drawing/colour';
import type { Walls } from '../buildingShape';
import { addNeonTube, NEON } from '../cityShape';
import type { ShapeBuilder, SolidDefinition } from '../definition';

const WALLS: Walls = { minX: 0.16, minY: 0.08, maxX: 0.9, maxY: 3.92 };
const FRAME = '#34324f';

/** What the dolls in the window wear: everything that can be collected in the city. */
const DOLLS = [
  { y: 0.72, top: '#3a3658', light: '#ff8fc8', bottoms: '#2a2740', hat: null, coat: 0 },
  { y: 1.58, top: '#6b4a2f', light: '#ffc94d', bottoms: '#6b4a2f', hat: '#6b4a2f', coat: 8 },
  { y: 2.44, top: '#ee5a5a', light: '#ffc94d', bottoms: '#2a2740', hat: '#f6efe2', coat: 0 },
  { y: 3.3, top: '#2f376b', light: '#b5abff', bottoms: '#3a3658', hat: '#b5abff', coat: 0 },
];

function addDoll({ startShape, addBox, addBall, addCylinder }: ShapeBuilder, doll: (typeof DOLLS)[number]): void {
  const { y, top, light, bottoms, hat, coat } = doll;
  const x = 0.56;
  startShape();
  addCylinder(x, y, 0.2, 10, 12, '#e9e6f6');
  startShape();
  addBox(x - 0.1, y - 0.15, 12, x + 0.1, y + 0.15, 22, bottoms, { chamfer: 0.03 });
  startShape();
  addBox(x - 0.12, y - 0.18, 21 - coat, x + 0.12, y + 0.18, 33, top, { chamfer: 0.05 });
  addBox(x + 0.12, y - 0.03, 22, x + 0.13, y + 0.03, 32, light, { isGlowing: true });
  addBox(x - 0.07, y - 0.27, 23, x + 0.07, y - 0.18, 32, shadeColour(top, -0.1), { chamfer: 0.03 });
  addBox(x - 0.07, y + 0.18, 23, x + 0.07, y + 0.27, 32, shadeColour(top, -0.1), { chamfer: 0.03 });
  startShape();
  addBall({ x, y, z: 38 }, { x: 0.15, y: 0.16, z: 5 }, '#d9d3ea');

  if (hat) {
    startShape();
    addCylinder(x, y, coat ? 0.26 : 0.18, 40, 41, shadeColour(hat, -0.15));
    addCylinder(x, y, 0.16, 41, 45, hat, { bevel: 0.04 });
  }
}

export default {
  name: 'Shop window',
  category: 'scenery',
  width: 1,
  depth: 4,
  height: 66,
  isBuilding: true,
  getLight: () => ({ z: 28, position: [1.1, 2], radius: 82, colour: '#ffd6ea', intensity: 0.8 }),
  build(shapes) {
    const { startShape, addBox, addGlass } = shapes;
    const { minX, minY, maxX, maxY } = WALLS;
    startShape();
    addBox(minX, minY, 0, maxX, maxY, 10, FRAME);
    startShape();
    addBox(minX, minY, 10, minX + 0.08, maxY, 50, '#8d5f8f', { isGlowing: true });
    addBox(minX + 0.08, minY + 0.1, 12, minX + 0.09, maxY - 0.1, 48, '#c98fc0', { isGlowing: true });
    DOLLS.forEach((doll) => addDoll(shapes, doll));
    addGlass(minX + 0.08, minY + 0.06, 10, maxX, maxY - 0.06, 50, '#ffe3f4', 0.12);

    for (const y of [minY, maxY - 0.07]) {
      startShape();
      addBox(minX, y, 10, maxX, y + 0.07, 50, FRAME);
    }

    startShape();
    addBox(minX - 0.04, minY - 0.04, 50, maxX + 0.06, maxY + 0.04, 57, FRAME, { bevel: 0.03 });
    addNeonTube(shapes, { ...WALLS, maxX: maxX + 0.06 }, { start: 0.2, end: 3.8, bottom: 52 }, NEON.pink);
    addNeonTube(shapes, WALLS, { start: 0.2, end: 3.8, bottom: 6 }, NEON.cyan);
  },
} satisfies SolidDefinition;
