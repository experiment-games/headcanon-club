import { shadeColour } from '../../drawing/colour';
import { COLOURS } from '../../drawing/palette';
import { createRandom } from '../../random';
import { addDoor, addLantern, addSign, createDoorLight, getNightVariant, type Walls } from '../buildingShape';
import { CASTLE_STONE } from '../castleShape';
import type { Point3D } from '../../types';
import type { ShapeBuilder, SolidDefinition } from '../definition';

// A house in the shape of an egg that stands in a nest, with a crack around its top.

const MIDDLE = { x: 1.95, y: 2.5 };
const SHELL = '#8fd6c4';
const SPOT = '#58b3a0';
const CRACK_COLOUR = '#2f6b60';
const STRAW = '#dcb35c';

/** The egg is widest at its middle, and goes up further than down. */
const EGG = { middle: 34, radii: { x: 1.5, y: 1.75 }, below: 36, above: 68 };

/** The crack goes up and down between these heights, around the side that is seen. */
const CRACK = { low: 70, high: 79, first: -50, last: 140, teeth: 11 };

const PORCH: Walls = { minX: 2.6, minY: 1.7, maxX: 3.5, maxY: 3.3 };
const PORCH_TOP = 60;

/** Where the spots are: how far around the egg in degrees, the height, and the size in pixels. */
const SPOTS = [
  [-30, 88, 4],
  [40, 92, 4],
  [95, 86, 5],
  [-52, 34, 6],
  [-62, 60, 5],
  [40, 72, 5],
  [60, 26, 6],
  [112, 60, 5],
  [116, 30, 6],
];

/** A point on the shell. */
function getShellPoint(degrees: number, z: number): Point3D {
  const angle = (degrees / 180) * Math.PI;
  const reach = z > EGG.middle ? EGG.above : EGG.below;
  const width = Math.sqrt(Math.max(0, 1 - ((z - EGG.middle) / reach) ** 2));

  return {
    x: MIDDLE.x + Math.cos(angle) * EGG.radii.x * width,
    y: MIDDLE.y + Math.sin(angle) * EGG.radii.y * width,
    z,
  };
}

function addNest({ startShape, addBox, addCylinder, turnParts }: ShapeBuilder): void {
  const random = createRandom(17);
  startShape();
  addCylinder(MIDDLE.x, MIDDLE.y, 1.82, 0, 8, shadeColour(STRAW, -0.2), { taper: -0.06 });

  for (let i = 0; i < 34; i++) {
    const angle = (i / 34) * Math.PI * 2;
    const x = MIDDLE.x + Math.cos(angle) * 1.78;
    const y = MIDDLE.y + Math.sin(angle) * 1.78;
    const z = 2 + random() * 7;
    startShape();
    turnParts({ x, y, z }, { sideways: random() * 70 - 35, twist: (angle * 180) / Math.PI }, () =>
      addBox(x - 0.05, y - 0.26, z, x + 0.05, y + 0.26, z + 2, shadeColour(STRAW, random() * 0.4 - 0.2)),
    );
  }
}

function addCrack({ addMark }: ShapeBuilder): void {
  const { low, high, first, last, teeth } = CRACK;
  const stepCount = teeth * (high - low);

  for (let i = 0; i <= stepCount; i++) {
    const amount = (i / (high - low)) % 2;
    const height = low + (high - low) * (amount > 1 ? 2 - amount : amount);
    addMark(getShellPoint(first + ((last - first) * i) / stepCount, height), 2, 1, CRACK_COLOUR);
  }
}

function addEgg(shapes: ShapeBuilder): void {
  const { startShape, addBall, addMark } = shapes;
  const { middle, radii, below, above } = EGG;
  const centre = { ...MIDDLE, z: middle };
  startShape();
  addBall(centre, { ...radii, z: below }, SHELL, { minZ: 4, maxZ: middle });
  addBall(centre, { ...radii, z: above }, SHELL, { minZ: middle });

  for (const [degrees, z, size] of SPOTS) {
    addMark(getShellPoint(degrees, z), size, size - 1, SPOT);
    addMark(getShellPoint(degrees, z), size - 2, size + 1, SPOT);
  }

  addCrack(shapes);
}

export default {
  name: 'Dragon house',
  category: 'scenery',
  width: 4,
  depth: 5,
  height: 110,
  entrance: [4, 2],
  getVariant: getNightVariant,
  getLight: (_furniture, { isDark }) => (isDark ? createDoorLight([4.1, 2.5]) : null),
  build(shapes, variant) {
    const { startShape, addBox } = shapes;
    const isLit = variant === 1;
    addNest(shapes);
    addEgg(shapes);

    startShape();
    addBox(PORCH.minX, PORCH.minY, 0, PORCH.maxX, PORCH.maxY, PORCH_TOP, CASTLE_STONE);
    startShape();
    addBox(PORCH.minX, PORCH.minY - 0.12, PORCH_TOP, PORCH.maxX + 0.12, PORCH.maxY + 0.12, PORCH_TOP + 4, '#6a4fb3', {
      bevel: 0.04,
    });
    addBox(PORCH.minX, PORCH.minY + 0.05, PORCH_TOP + 4, PORCH.maxX, PORCH.maxY - 0.05, PORCH_TOP + 12, '#7c62c4', {
      taper: [0.05, 0.4],
    });
    addDoor(shapes, PORCH, 2.5, COLOURS.coral, isLit);
    addSign(shapes, PORCH, 2.5, 47, 'dragon', COLOURS.navy);
    addLantern(shapes, PORCH, 1.72, 26, isLit);
    addLantern(shapes, PORCH, 3.28, 26, isLit);
  },
} satisfies SolidDefinition;
