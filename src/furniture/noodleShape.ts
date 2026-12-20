import { shadeColour } from '../drawing/colour';
import { COLOURS } from '../drawing/palette';
import type { Point3D } from '../types';
import { type BowlContents, NOODLES, SOUPS, type ToppingId, TOPPINGS } from './bowlContents';
import { addCounter } from './counterShape';
import type { ShapeBuilder, SolidDefinition } from './definition';

// What the workstations of a noodle stand are made of.

/** The front of everything that belongs to a noodle stand. */
const LACQUER = '#a83f3f';

const BOWL = '#f6efe2';
const POT = '#5b5f7d';
const COUNTER_TOP = 18;

export function addNoodleCounter(shapes: ShapeBuilder): void {
  addCounter(shapes, LACQUER);
}

/** Adds a slice of something on top of the noodles. */
export function addTopping(
  { startShape, addCylinder, addBall, addMark }: ShapeBuilder,
  id: ToppingId,
  { x, y, z }: Point3D,
): void {
  const { colour, middle } = TOPPINGS[id];
  startShape();

  if (id === 'mushroom') {
    addCylinder(x, y, 0.045, z, z + 2, middle);
    addBall({ x, y, z: z + 2 }, { x: 0.11, y: 0.11, z: 2.6 }, colour, { minZ: z + 2 });

    return;
  }

  addCylinder(x, y, 0.12, z, z + 1.4, colour);

  if (id === 'egg') {
    addBall({ x, y, z: z + 1.4 }, { x: 0.065, y: 0.065, z: 1.2 }, middle);
  } else {
    addMark({ x, y, z: z + 1.4 }, 3, 1, middle);
    addMark({ x, y, z: z + 1.4 }, 1, 2, middle);
  }
}

/** Adds a bowl with whatever is in it. Its bottom is at the point. */
export function addBowl(shapes: ShapeBuilder, { x, y, z }: Point3D, { soup, noodles, topping }: BowlContents): void {
  const { startShape, addCylinder, addBall } = shapes;
  startShape();
  addCylinder(x, y, 0.12, z, z + 1, shadeColour(BOWL, -0.3));
  startShape();
  addCylinder(x, y, 0.15, z + 1, z + 7, BOWL, { taper: -0.13 });
  addCylinder(x, y, 0.262, z + 4, z + 5, LACQUER, { taper: -0.016 });
  startShape();
  addCylinder(x, y, 0.24, z + 6, z + 7.2, soup ? SOUPS[soup].colour : shadeColour(BOWL, -0.24));

  if (noodles) {
    const { colour } = NOODLES[noodles];
    const size = noodles === 'thick' ? 0.09 : 0.06;

    for (let i = 0; i < 5; i++) {
      const angle = i * 1.26;
      const place = { x: x + Math.cos(angle) * 0.12, y: y + Math.sin(angle) * 0.12, z: z + 7.4 };
      startShape();
      addBall(place, { x: size, y: size, z: 1.4 }, i % 2 ? colour : shadeColour(colour, -0.1));
    }
  }

  if (topping) {
    addTopping(shapes, topping, { x: x + 0.07, y: y - 0.04, z: z + 8 });
  }
}

const WORK_SEARCH = 'noodle stand ramen soup city food';

/** What all workstations of the stand have in common. */
export const NOODLE_STATION = {
  category: 'work',
  searchWords: WORK_SEARCH,
  width: 1,
  depth: 1,
  isCounter: true,
} as const satisfies Partial<SolidDefinition>;

/** Adds a large pot of soup with a ladle. Steam rises from it in whole steps. */
export function addSoupPot(shapes: ShapeBuilder, colour: string, frame: number): void {
  const { startShape, addCylinder, addBox, addBall, turnParts } = shapes;
  const [x, y] = [0.42, 0.5];
  addNoodleCounter(shapes);
  startShape();
  addCylinder(x, y, 0.2, COUNTER_TOP, COUNTER_TOP + 2, '#34324f');
  addCylinder(x, y, 0.16, COUNTER_TOP + 1, COUNTER_TOP + 2.2, '#ff9a4a', { isGlowing: true });
  startShape();
  addCylinder(x, y, 0.3, COUNTER_TOP + 2, COUNTER_TOP + 14, POT, { bevel: 0.02 });
  addCylinder(x, y, 0.315, COUNTER_TOP + 11, COUNTER_TOP + 12, shadeColour(POT, 0.35));
  startShape();
  addCylinder(x, y, 0.25, COUNTER_TOP + 14, COUNTER_TOP + 14.6, colour);
  addBall({ x: x - 0.08, y: y + 0.08, z: COUNTER_TOP + 14.6 }, { x: 0.05, y: 0.05, z: 0.9 }, shadeColour(colour, 0.3));

  for (const side of [-1, 1]) {
    startShape();
    addBox(
      x - 0.07,
      y + side * 0.33 - 0.05,
      COUNTER_TOP + 9,
      x + 0.07,
      y + side * 0.33 + 0.05,
      COUNTER_TOP + 11,
      '#34324f',
    );
  }

  turnParts({ x, y, z: COUNTER_TOP + 13 }, { sideways: 24 }, () => {
    startShape();
    addBox(x - 0.025, y - 0.025, COUNTER_TOP + 12, x + 0.025, y + 0.025, COUNTER_TOP + 26, COLOURS.wood);
  });

  for (let i = 0; i < 2; i++) {
    const rise = (frame + i * 2) % 4;
    startShape();
    addBall(
      { x: x - 0.05 + i * 0.1, y: y - 0.1 + i * 0.16, z: COUNTER_TOP + 18 + rise * 3 },
      { x: 0.07, y: 0.07, z: 1.6 - rise * 0.25 },
      '#e9e6f6',
    );
  }
}

/** Adds a box of bamboo with nests of noodles. */
export function addNoodleBox(shapes: ShapeBuilder, colour: string, strandSize: number): void {
  const { startShape, addBox, addBall } = shapes;
  addNoodleCounter(shapes);
  startShape();
  addBox(0.1, 0.08, COUNTER_TOP, 0.78, 0.92, COUNTER_TOP + 4, '#d8a95c', { bevel: 0.02 });
  addBox(0.15, 0.13, COUNTER_TOP + 3.5, 0.73, 0.87, COUNTER_TOP + 4.2, '#8a5230');

  for (const [i, [x, y]] of [
    [0.3, 0.3],
    [0.3, 0.7],
    [0.58, 0.3],
    [0.58, 0.7],
  ].entries()) {
    const nest = { x, y, z: COUNTER_TOP + 5 };
    startShape();
    addBall(nest, { x: 0.13, y: 0.15, z: 2.4 }, shadeColour(colour, -0.12));

    for (let strand = 0; strand < 4; strand++) {
      const angle = strand * 1.57 + i;
      addBall(
        { x: x + Math.cos(angle) * 0.07, y: y + Math.sin(angle) * 0.08, z: nest.z + 1.8 },
        { x: strandSize, y: strandSize, z: 1.2 },
        strand % 2 ? colour : shadeColour(colour, 0.16),
      );
    }
  }
}

/** Adds a tray with rows of a topping. */
export function addToppingTray(shapes: ShapeBuilder, id: ToppingId): void {
  const { startShape, addBox } = shapes;
  addNoodleCounter(shapes);
  startShape();
  addBox(0.1, 0.08, COUNTER_TOP, 0.78, 0.92, COUNTER_TOP + 2, '#34324f', { bevel: 0.02 });
  addBox(0.14, 0.12, COUNTER_TOP + 1.6, 0.74, 0.88, COUNTER_TOP + 2.2, '#6fb35c');

  for (const x of [0.29, 0.57]) {
    for (const y of [0.24, 0.5, 0.76]) {
      addTopping(shapes, id, { x, y, z: COUNTER_TOP + 2 });
    }
  }
}
