import { shadeColour } from '../../drawing/colour';
import type { ShapeBuilder, SolidDefinition } from '../definition';
import { addCog, INVENTOR } from '../inventorShape';
import { DARK_WOOD, WOOD } from '../scrapShape';

/** Where the wall is across its spot, in tiles. It goes from edge to edge along y, so that panels form one wall. */
const BACK = 0.4;
const FRONT = 0.52;
const MIDDLE = (BACK + FRONT) / 2;

/** Paints the same pixels on both sides of the wall. */
function addMarkOnBothSides({ addMark }: ShapeBuilder, y: number, z: number, size: [number, number], colour: string) {
  addMark({ x: FRONT, y, z }, size[0], size[1], colour);
  addMark({ x: BACK, y, z }, size[0], size[1], colour);
}

/** The beams that hold the boards, which stick out on both sides. */
function addBeams({ startShape, addBox }: ShapeBuilder, heights: number[]): void {
  for (const z of heights) {
    startShape();
    addBox(BACK - 0.04, 0, z, FRONT + 0.04, 1, z + 3, DARK_WOOD);
  }
}

/** Boards of different lengths and paints, next to each other. */
function addBoards(shapes: ShapeBuilder, boards: [colour: string, height: number][]): void {
  const step = 1 / boards.length;

  boards.forEach(([colour, height], i) => {
    shapes.startShape();
    shapes.addBox(BACK, i * step + 0.01, 0, FRONT, (i + 1) * step - 0.01, height, colour, { taper: [0, 0.015] });

    for (const z of [11.5, 31.5]) {
      addMarkOnBothSides(shapes, (i + 0.5) * step, z, [1, 1], shadeColour(colour, -0.35));
    }
  });
}

function buildBoards(shapes: ShapeBuilder): void {
  addBeams(shapes, [10, 30]);
  addBoards(shapes, [
    [WOOD, 40],
    [INVENTOR.teal, 44],
    ['#b9733f', 38],
    [INVENTOR.brass, 42],
  ]);
}

/** A sheet with waves in it, and a patch over a hole. */
function buildWavySheet(shapes: ShapeBuilder): void {
  const { startShape, addBox } = shapes;
  const waves = 8;
  startShape();

  for (let i = 0; i < waves; i++) {
    const out = i % 2 ? 0.015 : 0;
    addBox(BACK - out, i / waves, 0, FRONT + out, (i + 1) / waves, 41, i % 2 ? INVENTOR.copper : INVENTOR.rust);
  }

  startShape();
  addBox(BACK - 0.03, 0, 41, FRONT + 0.03, 1, 43, INVENTOR.darkBrass);
  startShape();
  addBox(BACK - 0.03, 0.3, 14, FRONT + 0.03, 0.76, 27, INVENTOR.steel);

  for (const y of [0.36, 0.7]) {
    for (const z of [16, 25]) {
      addMarkOnBothSides(shapes, y, z, [1, 1], INVENTOR.darkIron);
    }
  }
}

/** A painted sheet with a round window, like the side of an old machine. */
function buildWindowSheet(shapes: ShapeBuilder): void {
  const { startShape, addBox, addCylinder, turnParts } = shapes;
  const window = { x: MIDDLE, y: 0.5, z: 28 };
  startShape();
  addBox(BACK, 0.01, 0, FRONT, 0.99, 44, INVENTOR.teal, { bevel: 0.02 });
  addBox(BACK - 0.01, 0.01, 0, FRONT + 0.01, 0.99, 6, INVENTOR.brass);

  for (const y of [0.1, 0.9]) {
    for (const z of [10, 40]) {
      addMarkOnBothSides(shapes, y, z, [1, 1], INVENTOR.paleBrass);
    }
  }

  turnParts(window, { forward: -90 }, () => {
    startShape();
    addCylinder(window.x, window.y, 0.3, window.z - 2, window.z + 2, INVENTOR.brass);
    startShape();
    addCylinder(window.x, window.y, 0.21, window.z - 2.4, window.z + 2.4, '#bfefff');
  });
  addMarkOnBothSides(shapes, 0.44, 30, [2, 1], '#ffffff');
}

/** Boards with a cog on them, for good luck. */
function buildCogBoards(shapes: ShapeBuilder): void {
  addBeams(shapes, [8, 34]);
  addBoards(shapes, [
    [INVENTOR.cream, 42],
    [WOOD, 45],
    [INVENTOR.red, 40],
  ]);
  addCog(
    shapes,
    { x: MIDDLE, y: 0.5, z: 22 },
    { radius: 0.3, thickness: 0.2, toothCount: 8, colour: INVENTOR.brass, angle: 8, isTwoSided: true },
  );
}

const BUILDERS = [buildBoards, buildWavySheet, buildWindowSheet, buildCogBoards];

/** A high piece of wall from boards and sheets that were left over. Its states are different pieces. */
export default {
  category: 'scenery',
  isBuilding: true,
  width: 1,
  depth: 1,
  stateCount: BUILDERS.length,
  build(shapes, variant) {
    BUILDERS[variant](shapes);
  },
} satisfies SolidDefinition;
