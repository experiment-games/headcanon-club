import { shadeColour } from '../../drawing/colour';
import { addPole } from '../beamShape';
import { addPanel, type Walls } from '../buildingShape';
import {
  addAerial,
  addBlock,
  addCooler,
  addDisc,
  addPicture,
  addRailing,
  addWallPipe,
  BOARD,
  type Face,
  METAL,
  PIXEL,
  STEEL,
} from '../cityHouseShape';
import { addNeonSign, addRoofMachines, CONCRETE, createNeonLight, NEON } from '../cityShape';
import type { ShapeBuilder, SolidDefinition } from '../definition';
import { addSlantedSlab } from '../monorailShape';

// A slender tower with a lift of glass up its front, and a deck on top with a skate as large as a car. Around its
// foot is a low hall with skates in the windows and a ramp on the roof.

const MIDDLE = 2.5;

const HALL: Walls = { minX: 0.3, minY: 0.3, maxX: 3.2, maxY: 4.7 };
const HALL_TOP = 42;
const HALL_ROOF = HALL_TOP + 3;

const TOWER: Walls = { minX: 1.7, minY: 1.55, maxX: 3.2, maxY: 3.45 };
const TOWER_TOP = 148;

/** The glass tube that the lift goes up in, and where the lift is. */
const TUBE = { minX: 3.2, maxX: 3.95, minY: 1.95, maxY: 3.05 };
const CABIN = { bottom: 3, top: 46 };

/** The deck at the top, where people step out. */
const DECK = { minX: 0.7, minY: 0.75, maxX: 4, maxY: 4.25, top: TOWER_TOP + 5 };

const WALL = CONCRETE.teal;
const PALE = '#d5e4ea';
const RAMP = '#c98a4f';
const BOOT = '#ff6fae';
const WHEEL = '#ffe95e';

/** How many arrows point up each side of the tower, and how far apart they are, in pixels. */
const ARROWS = { count: 7, bottom: 60, step: 12, reach: 4 };

/** Skates on a shelf: each letter is a pixel, and the capital ones are the boot. */
const SHELF_SKATES = ['.B..', '.BB.', 'BBBB', 'w..w'];
const BOOTS = [BOOT, NEON.cyan, WHEEL, '#fffdf6', NEON.violet, '#ee5a5a'];

/** Adds a window of the shop, with skates on two shelves behind it. */
function addShopWindow(shapes: ShapeBuilder, face: Face, [start, end]: [number, number], first: number): void {
  const window = { face, start, end, bottom: 13, top: 37 };
  shapes.startShape();
  addPanel(shapes, HALL, { ...window, depth: 0.04 }, METAL);
  const pane = { face, start: start + PIXEL, end: end - PIXEL, bottom: 14, top: 36 };
  addPanel(shapes, HALL, { ...pane, depth: 0.05 }, '#ffe9b8', { isGlowing: true });
  const count = Math.floor((end - start - 0.2) / 0.36);

  for (const [row, z] of [15, 26].entries()) {
    addPanel(shapes, HALL, { ...pane, bottom: z, top: z + 1, depth: 0.055 }, shadeColour(PALE, -0.3));

    for (let i = 0; i < count; i++) {
      const along = start + 0.3 + i * 0.36;
      const colours = { B: BOOTS[(first + i + row * 2) % BOOTS.length], w: '#2a2748' };
      addPicture(shapes, HALL, { face, along, z: z + 5 }, SHELF_SKATES, colours);
    }
  }
}

/** Adds the hall around the foot of the tower. */
function addHall(shapes: ShapeBuilder): void {
  const { startShape, addBox } = shapes;
  const { minX, minY, maxX, maxY } = HALL;
  startShape();
  addBox(minX - 0.05, minY - 0.05, 0, maxX + 0.05, maxY + 0.05, 7, METAL);
  addBlock(shapes, HALL, [7, HALL_TOP], WALL);
  addBox(minX - 0.004, minY - 0.004, 9, maxX + 0.004, maxY + 0.004, 10, shadeColour(WALL, -0.16));

  startShape();
  addBox(maxX + 0.06, minY, HALL_TOP + 0.5, maxX + 0.08, TUBE.minY - 0.1, HALL_TOP + 2, NEON.lime, { isGlowing: true });
  addBox(maxX + 0.06, TUBE.maxY + 0.1, HALL_TOP + 0.5, maxX + 0.08, maxY, HALL_TOP + 2, NEON.lime, {
    isGlowing: true,
  });

  addShopWindow(shapes, 'front', [0.5, 1.75], 0);
  addShopWindow(shapes, 'front', [3.25, 4.5], 3);
  addShopWindow(shapes, 'right', [1.5, 2.95], 1);
  addShopWindow(shapes, 'left', [1.5, 2.95], 4);

  for (const face of ['left', 'right'] as const) {
    addWallPipe(shapes, HALL, { face, along: 0.5, z: 0 }, HALL_TOP, STEEL);
    addWallPipe(shapes, HALL, { face, along: 0.66, z: 0 }, HALL_TOP, NEON.lime, 0.035);
    addCooler(shapes, HALL, { face, along: 1.05, z: 24 });
  }
}

/** Adds what is on the roof of the hall: a ramp on one side, and cones to skate around on the other. */
function addSkatePark(shapes: ShapeBuilder): void {
  const { startShape, addBox, addCylinder } = shapes;
  const parts = 6;
  const [low, high, rise] = [2.6, 0.95, 18];
  const [start, end] = [3.62, 4.56];

  /** A point on the bend of the ramp, from 0 at the top to 1 where it meets the roof. */
  const getPoint = (part: number) => {
    const angle = (part * Math.PI) / 2;

    return { x: high + (low - high) * Math.sin(angle), z: HALL_ROOF + 0.5 + rise * (1 - Math.sin(angle)) ** 1.6 };
  };

  // What holds the ramp up is a bit narrower than the boards that people skate on.
  startShape();

  for (let i = 0; i < parts * 2; i++) {
    const { x, z } = getPoint((i + 1) / (parts * 2));
    addBox(getPoint(i / (parts * 2)).x, start + 0.04, HALL_ROOF, x, end - 0.04, z, shadeColour(RAMP, -0.2));
  }

  startShape();

  for (let i = 0; i < parts; i++) {
    addSlantedSlab(shapes, [getPoint(i / parts), getPoint((i + 1) / parts)], [start, end], 1.5, RAMP);
  }

  startShape();
  addBox(0.44, start, HALL_ROOF, high, end, HALL_ROOF + rise + 0.5, shadeColour(RAMP, 0.16));
  startShape();
  addBox(high - 0.04, start - 0.02, HALL_ROOF + rise, high + 0.04, end + 0.02, HALL_ROOF + rise + 1.5, STEEL);
  addRailing(shapes, {
    corners: [
      [0.46, 4.56],
      [0.46, 3.62],
    ],
    z: HALL_ROOF + rise + 0.5,
    height: 7,
    rail: NEON.lime,
    isGlowing: true,
  });

  for (const [x, y] of [
    [2.9, 0.7],
    [2.45, 1.25],
    [1.9, 0.75],
    [1.35, 1.25],
  ]) {
    startShape();
    addBox(x - 0.1, y - 0.1, HALL_ROOF, x + 0.1, y + 0.1, HALL_ROOF + 1, '#ee8a3c');
    addCylinder(x, y, 0.08, HALL_ROOF + 1, HALL_ROOF + 7, '#ee8a3c', { taper: 0.06 });
    addCylinder(x, y, 0.062, HALL_ROOF + 3, HALL_ROOF + 4.5, '#fffdf6', { taper: 0.012 });
  }

  addRoofMachines(shapes, [1.2, 0.72], HALL_ROOF);
}

/** Adds an arrow of light that points up, on a side of the tower. */
function addArrow(shapes: ShapeBuilder, face: Face, z: number, colour: string): void {
  const middle = (TOWER.minX + TOWER.maxX) / 2;

  for (let i = -ARROWS.reach; i <= ARROWS.reach; i++) {
    const start = middle + (i - 0.5) * PIXEL;
    const bottom = z + ARROWS.reach - Math.abs(i);
    addPanel(shapes, TOWER, { face, start, end: start + PIXEL, bottom, top: bottom + 2.5, depth: 0.05 }, colour, {
      isGlowing: true,
    });
  }
}

/** Adds the tower. The arrows on its sides light up in turn, from the lowest to the highest. */
function addTower(shapes: ShapeBuilder, frame: number): void {
  const { startShape, addBox } = shapes;
  const { minX, minY, maxX, maxY } = TOWER;
  const middle = (minX + maxX) / 2;
  startShape();
  addBox(minX, minY, HALL_ROOF, maxX, maxY, TOWER_TOP, WALL);

  for (let z = HALL_ROOF + 23; z < TOWER_TOP - 8; z += 24) {
    addBox(minX - 0.004, minY - 0.004, z, maxX + 0.004, maxY + 0.004, z + 1, shadeColour(WALL, -0.16));
  }

  startShape();
  addBox(minX - 0.06, minY - 0.06, HALL_ROOF, maxX + 0.02, maxY + 0.06, HALL_ROOF + 5, shadeColour(WALL, -0.24));

  for (const face of ['left', 'right'] as const) {
    const board = { face, start: middle - 0.42, end: middle + 0.42, bottom: ARROWS.bottom - 5, top: TOWER_TOP - 5 };
    startShape();
    addPanel(shapes, TOWER, { ...board, depth: 0.04 }, BOARD);
    startShape();

    for (let i = 0; i < ARROWS.count; i++) {
      const colour = i % 3 === frame ? NEON.lime : shadeColour(NEON.lime, -0.45);
      addArrow(shapes, face, ARROWS.bottom + i * ARROWS.step, colour);
    }

    addWallPipe(shapes, TOWER, { face, along: minX + 0.14, z: HALL_ROOF + 5 }, TOWER_TOP - 2, STEEL, 0.04);
  }

  // A strip of light up each side of the tube
  for (const y of [minY + 0.14, maxY - 0.2]) {
    startShape();
    addBox(maxX, y, HALL_ROOF + 8, maxX + 0.03, y + 0.06, TOWER_TOP - 4, NEON.lime, { isGlowing: true });
  }
}

/** Adds the tube of glass, with the lift at the bottom and its light on. */
function addLift({ startShape, addBox, addGlass }: ShapeBuilder): void {
  const { minX, maxX, minY, maxY } = TUBE;
  const top = TOWER_TOP;
  startShape();
  addBox(minX, minY - 0.08, 0, maxX + 0.04, maxY + 0.08, 3, METAL);
  addBox(maxX + 0.02, minY, 1, maxX + 0.05, maxY, 2.4, NEON.lime, { isGlowing: true });

  startShape();
  addBox(minX + 0.02, minY + 0.06, CABIN.bottom, minX + 0.1, maxY - 0.06, CABIN.top, '#fff0c0', { isGlowing: true });
  addBox(minX + 0.1, minY + 0.12, 24, minX + 0.12, maxY - 0.12, 25.5, STEEL);
  startShape();
  addBox(minX + 0.02, minY + 0.06, CABIN.bottom, maxX - 0.06, maxY - 0.06, CABIN.bottom + 1.5, PALE);
  startShape();
  addBox(minX + 0.02, minY + 0.06, CABIN.top, maxX - 0.06, maxY - 0.06, CABIN.top + 4, PALE, { bevel: 0.03 });
  addBox(maxX - 0.06, minY + 0.2, CABIN.top + 1, maxX - 0.04, maxY - 0.2, CABIN.top + 3, NEON.lime, {
    isGlowing: true,
  });

  // The rail that the lift goes up along
  startShape();
  addBox(minX + 0.04, MIDDLE - 0.05, CABIN.top + 4, minX + 0.12, MIDDLE + 0.05, top, METAL);

  addGlass(minX, minY, 3, maxX, maxY, top, '#aee9ff', 0.2);

  for (const y of [minY, maxY - 0.05]) {
    startShape();
    addBox(maxX - 0.05, y, 3, maxX, y + 0.05, top, METAL);
  }

  // Hoops around the glass: only their outside, so that the tube stays empty.
  for (let z = CABIN.top + 5; z < top - 10; z += 24) {
    startShape();
    addBox(maxX, minY - 0.02, z, maxX + 0.02, maxY + 0.02, z + 2, METAL);
    addBox(minX, minY - 0.02, z, maxX + 0.02, minY, z + 2, METAL);
    addBox(minX, maxY, z, maxX + 0.02, maxY + 0.02, z + 2, METAL);
  }
}

/** Adds the deck on top of the tower, with a railing of light and the gate that the lift comes up in. */
function addDeck(shapes: ShapeBuilder): void {
  const { startShape, addBox } = shapes;
  const { minX, minY, maxX, maxY, top } = DECK;

  for (const [x, y] of [
    [minX + 0.3, minY + 0.3],
    [minX + 0.3, maxY - 0.3],
    [maxX - 0.5, minY + 0.3],
    [maxX - 0.5, maxY - 0.3],
  ]) {
    const from = {
      x: x < MIDDLE ? TOWER.minX : TOWER.maxX,
      y: y < MIDDLE ? TOWER.minY : TOWER.maxY,
      z: TOWER_TOP - 26,
    };
    startShape();
    addPole(shapes, [from, { x, y, z: TOWER_TOP - 1 }], 0.045, STEEL);
  }

  startShape();
  addBox(minX + 0.2, minY + 0.2, TOWER_TOP - 2, maxX - 0.2, maxY - 0.2, TOWER_TOP, '#eaffb8', {
    isGlowing: true,
    chamfer: 0.3,
  });
  startShape();
  addBox(minX, minY, TOWER_TOP, maxX, maxY, top, shadeColour(WALL, 0.12), { chamfer: 0.4, bevel: 0.03 });
  addBox(minX - 0.004, minY - 0.004, TOWER_TOP + 1.5, maxX + 0.004, maxY + 0.004, TOWER_TOP + 3, NEON.lime, {
    chamfer: 0.4,
    isGlowing: true,
  });
  addRailing(shapes, {
    corners: [
      [maxX - 0.06, TUBE.minY - 0.1],
      [maxX - 0.06, minY + 0.42],
      [maxX - 0.42, minY + 0.06],
      [minX + 0.42, minY + 0.06],
      [minX + 0.06, minY + 0.42],
      [minX + 0.06, maxY - 0.42],
      [minX + 0.42, maxY - 0.06],
      [maxX - 0.42, maxY - 0.06],
      [maxX - 0.06, maxY - 0.42],
      [maxX - 0.06, TUBE.maxY + 0.1],
    ],
    z: top,
    height: 8,
    rail: PALE,
  });

  for (const y of [TUBE.minY - 0.1, TUBE.maxY + 0.04]) {
    startShape();
    addBox(maxX - 0.1, y, top, maxX - 0.03, y + 0.06, top + 17, METAL);
  }

  startShape();
  addBox(maxX - 0.11, TUBE.minY - 0.12, top + 17, maxX - 0.02, TUBE.maxY + 0.12, top + 19.5, NEON.lime, {
    isGlowing: true,
  });
}

/** Adds the skate that stands on the deck, on a round foot. Its toe points to the right of the door. */
function addGiantSkate(shapes: ShapeBuilder): void {
  const { startShape, addBox, addCylinder, addBall, addMark } = shapes;
  const [x, toe, heel] = [2.05, 1.5, 3.5];
  const [back, front] = [x - 0.3, x + 0.3];
  const floor = DECK.top;
  startShape();
  addCylinder(x, MIDDLE, 1.12, floor, floor + 1.5, NEON.lime, { isGlowing: true });
  addCylinder(x, MIDDLE, 1.04, floor + 1.5, floor + 3, METAL, { bevel: 0.04 });
  const axle = floor + 9;

  for (const y of [toe + 0.42, heel - 0.42]) {
    startShape();
    addBox(x - 0.1, y - 0.12, axle, x + 0.1, y + 0.12, axle + 7, STEEL);

    for (const wheelX of [back - 0.06, front - 0.1]) {
      startShape();
      addDisc(shapes, 'front', { x: wheelX, y, z: axle }, 0.32, 0.16, WHEEL, { isGlowing: true });
      startShape();
      addDisc(shapes, 'front', { x: wheelX + 0.16, y, z: axle }, 0.12, 0.01, '#3b3862');
    }
  }

  startShape();
  addBall({ x, y: toe + 0.04, z: axle + 2 }, { x: 0.16, y: 0.16, z: 3.4 }, NEON.cyan);
  startShape();
  addBox(back + 0.06, toe + 0.1, axle + 6, front - 0.06, heel - 0.1, axle + 8, STEEL);
  startShape();
  addBox(back, toe, axle + 8, front, heel, axle + 10.5, '#fffdf6', { chamfer: 0.1 });

  const sole = axle + 10.5;
  startShape();
  addBox(back + 0.02, toe + 0.03, sole, front - 0.02, heel - 0.03, sole + 8, BOOT, { chamfer: 0.12, bevel: 0.05 });
  addBox(back + 0.02, toe + 0.03, sole, front - 0.02, toe + 0.5, sole + 6, '#fffdf6', { chamfer: 0.12, bevel: 0.05 });
  addBox(back + 0.04, heel - 0.92, sole + 8, front - 0.04, heel - 0.03, sole + 23, BOOT, { chamfer: 0.1 });
  addBox(back + 0.08, heel - 1.3, sole + 8, front - 0.08, heel - 0.9, sole + 16, shadeColour(BOOT, 0.2), {
    taper: [0, 0.14],
  });

  // Laces, and a stripe along the side
  for (let z = sole + 10; z < sole + 22; z += 3) {
    addMark({ x: front - 0.04, y: heel - 0.86, z }, 3, 1, '#fffdf6');
  }

  addBox(front - 0.02, toe + 0.6, sole + 2.5, front - 0.01, heel - 0.2, sole + 4, '#fffdf6');
  startShape();
  addBox(back + 0.01, heel - 0.95, sole + 23, front - 0.01, heel, sole + 26, '#fffdf6', { chamfer: 0.1, bevel: 0.03 });
}

/** The way up to the rooftops. */
export default {
  name: 'Rooftop lift',
  category: 'scenery',
  width: 4,
  depth: 5,
  height: 200,
  isBuilding: true,
  useTile: [4, 2],
  frameCount: 3,
  framesPerSecond: 1.5,
  getLight: () => createNeonLight([4.4, MIDDLE], NEON.lime),
  build(shapes, _variant, frame) {
    addHall(shapes);
    addSkatePark(shapes);
    addTower(shapes, frame);
    addLift(shapes);
    addDeck(shapes);
    addGiantSkate(shapes);
    addNeonSign(shapes, HALL, { middle: 3.95, bottom: 50, icon: 'skates', neon: NEON.lime });

    for (const y of [3.57, 4.33]) {
      shapes.startShape();
      shapes.addBox(HALL.maxX + 0.06, y - 0.03, HALL_ROOF + 3, HALL.maxX + 0.12, y + 0.03, 50, METAL);
    }

    addAerial(shapes, [1.0, 3.9], [DECK.top, DECK.top + 34], NEON.lime);
  },
} satisfies SolidDefinition;
