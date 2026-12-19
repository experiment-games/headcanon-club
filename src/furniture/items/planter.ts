import { shadeColour } from '../../drawing/colour';
import { COLOURS } from '../../drawing/palette';
import { playBlip } from '../../sound';
import type { Point3D, Vector } from '../../types';
import type { ShapeBuilder, SolidDefinition } from '../definition';

const SOIL = '#5b3a2c';
const SOIL_HEIGHT = 11;

/** Where plants grow, from back to front. */
const PLANTS: Vector[] = [
  [0.3, 0.3],
  [0.3, 0.7],
  [0.5, 0.5],
  [0.7, 0.3],
  [0.7, 0.7],
];

const TULIP_COLOURS = ['#f2637e', '#ffc94d', '#ff8a5c', '#f2637e', '#ffc94d'];

/** In pixels. There are fewer sunflowers than other plants, because they are larger. */
const SUNFLOWER_HEIGHTS = [26, 17, 8, 20];

type AddPlant = (shapes: ShapeBuilder, place: Vector, i: number) => void;

/** Adds two leaves that grow out of a point in opposite directions. */
function addLeafPair({ addLeaf }: ShapeBuilder, stem: Point3D, length: number, rise: number, angle: number): void {
  for (const side of [0, Math.PI]) {
    const tip = {
      x: stem.x + Math.cos(angle + side) * length,
      y: stem.y + Math.sin(angle + side) * length,
      z: stem.z + rise,
    };
    addLeaf(stem, tip, length * 0.8, side ? COLOURS.leaf : COLOURS.lightLeaf);
  }
}

function addSprout(shapes: ShapeBuilder, [x, y]: Vector, i: number): void {
  shapes.startShape();
  shapes.addCylinder(x, y, 0.025, SOIL_HEIGHT, SOIL_HEIGHT + 3, COLOURS.lightLeaf);
  addLeafPair(shapes, { x, y, z: SOIL_HEIGHT + 3 }, 0.13, 3, i * 1.1 + 0.4);
}

function addBud(shapes: ShapeBuilder, [x, y]: Vector, i: number): void {
  const height = SOIL_HEIGHT + 9 + (i % 2) * 2;
  shapes.startShape();
  shapes.addCylinder(x, y, 0.025, SOIL_HEIGHT, height, COLOURS.leaf);
  addLeafPair(shapes, { x, y, z: SOIL_HEIGHT + 1 }, 0.18, 5, i * 1.1 + 0.4);
  shapes.startShape();
  shapes.addBall({ x, y, z: height + 1.5 }, { x: 0.06, y: 0.06, z: 2.4 }, '#9ad67c');
}

function addTulip(shapes: ShapeBuilder, [x, y]: Vector, i: number): void {
  const height = SOIL_HEIGHT + 11 + (i % 2) * 3;
  const colour = TULIP_COLOURS[i];
  shapes.startShape();
  shapes.addCylinder(x, y, 0.025, SOIL_HEIGHT, height, COLOURS.leaf);
  addLeafPair(shapes, { x, y, z: SOIL_HEIGHT }, 0.17, 8, i * 1.1 + 0.4);
  shapes.startShape();
  shapes.addCylinder(x, y, 0.07, height, height + 5, colour, { taper: -0.035 });
  shapes.addCylinder(x, y, 0.06, height + 5, height + 7, shadeColour(colour, 0.12), { taper: 0.03 });
}

function addSunflower(shapes: ShapeBuilder, [x, y]: Vector, i: number): void {
  const stemHeight = SUNFLOWER_HEIGHTS.at(i);

  if (stemHeight === undefined) {
    return;
  }

  const height = SOIL_HEIGHT + stemHeight;
  shapes.startShape();
  shapes.addCylinder(x, y, 0.03, SOIL_HEIGHT, height, COLOURS.leaf);
  addLeafPair(shapes, { x, y, z: SOIL_HEIGHT + 3 }, 0.18, 4, i * 1.1 + 0.4);

  shapes.startShape();
  shapes.addBall({ x, y, z: height + 3 }, { x: 0.19, y: 0.19, z: 4.2 }, '#ffc22e');

  // A heart for every side that the bed can be looked at from. The flower itself hides the other three.
  for (const stepX of [-0.07, 0.07]) {
    for (const stepY of [-0.07, 0.07]) {
      shapes.addMark({ x: x + stepX, y: y + stepY, z: height + 4 }, 4, 4, '#6b3d1f');
    }
  }
}

function addLavender(shapes: ShapeBuilder, [x, y]: Vector, i: number): void {
  [
    [-0.08, 0.04, 0],
    [0.07, -0.06, 2],
    [0.03, 0.09, -2],
  ].forEach(([stepX, stepY, rise], j) => {
    const height = SOIL_HEIGHT + 9 + rise + (i % 2);
    const colour = shadeColour('#8f6fe0', j * 0.12 - 0.04);
    shapes.startShape();
    shapes.addCylinder(x + stepX, y + stepY, 0.02, SOIL_HEIGHT, height, '#6fae6a');
    shapes.startShape();
    shapes.addBall({ x: x + stepX, y: y + stepY, z: height + 3 }, { x: 0.052, y: 0.052, z: 4.4 }, colour);
  });
}

/** What grows in each state, after the first one in which there is only soil. */
const GROWTH: AddPlant[] = [addSprout, addBud, addTulip, addSunflower, addLavender];
const STATE_COUNT = GROWTH.length + 1;

export default {
  name: 'Flower bed',
  category: 'garden',
  searchWords: 'planter plant tulip sunflower lavender grow',
  width: 1,
  depth: 1,
  stateCount: STATE_COUNT,
  initialState: 3,
  growthNeeds: ['seeds', 'water', 'compost'],
  interaction: {
    use({ furniture }) {
      furniture.state = (furniture.state + 1) % STATE_COUNT;
      playBlip(520 + furniture.state * 60);
    },
  },
  build(shapes, growth) {
    const { startShape, addBox, addBall, addMark } = shapes;

    // Two planks high, with posts in the corners
    startShape();
    addBox(0.09, 0.09, 0, 0.91, 0.91, 5, shadeColour(COLOURS.wood, -0.1));
    startShape();
    addBox(0.09, 0.09, 5, 0.91, 0.91, 10, COLOURS.wood);

    for (const x of [0.05, 0.85]) {
      for (const y of [0.05, 0.85]) {
        startShape();
        addBox(x, y, 0, x + 0.1, y + 0.1, 12, COLOURS.darkWood, { bevel: 0.02 });
      }
    }

    startShape();
    addBox(0.13, 0.13, 10, 0.87, 0.87, SOIL_HEIGHT, SOIL);

    if (growth) {
      PLANTS.forEach((place, i) => GROWTH[growth - 1](shapes, place, i));

      return;
    }

    // Small heaps where the seeds go, and a sign with a flower
    for (const [x, y] of PLANTS) {
      startShape();
      addBall({ x, y, z: SOIL_HEIGHT }, { x: 0.1, y: 0.1, z: 1.8 }, shadeColour(SOIL, 0.1), { minZ: SOIL_HEIGHT });
    }

    startShape();
    addBox(0.76, 0.47, SOIL_HEIGHT, 0.79, 0.53, 16, COLOURS.cream);
    startShape();
    addBox(0.75, 0.39, 15, 0.8, 0.61, 20, '#fffdf6');
    addMark({ x: 0.8, y: 0.5, z: 17.5 }, 2, 2, '#f2637e');
  },
} satisfies SolidDefinition;
