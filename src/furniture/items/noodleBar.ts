import { shadeColour } from '../../drawing/colour';
import { ICON_SIZE, type IconName, listIconPixels } from '../../drawing/icons';
import { COLOURS } from '../../drawing/palette';
import { createRandom } from '../../random';
import type { Point3D } from '../../types';
import { addHangingRope } from '../beamShape';
import { addPanel, type Walls } from '../buildingShape';
import { addBladeSign, addCityWindows, addNeonSign, addNeonTube, addRoofMachines, CONCRETE, NEON } from '../cityShape';
import type { ShapeBuilder, SolidDefinition } from '../definition';

// A kitchen with a stack of homes on top of it, full of signs, pipes and cables. The counters of the noodle stand are in
// front of it.

const LENGTH = 8;
const METAL = '#34324f';
const STEEL = '#8d96b3';
const LANTERN = '#ff6b5a';

const KITCHEN: Walls = { minX: 0.15, minY: 0.1, maxX: 2.2, maxY: 7.9 };
const KITCHEN_TOP = 54;

/** The open front of the kitchen. */
const OPENING = { start: 0.5, end: 7.5, bottom: 18, top: 42 };
/** The screens with the menu stand along the edge of the canopy. */
const MENU = { x: 2.5, bottom: 58, top: 72 };
const MENU_COLOURS = ['#2b4a7a', '#4a2a6b', '#4a2a6b', '#2b4a7a'];
const MENU_ICONS: IconName[] = ['redThinEggBowl', 'greenThickMushroomBowl', 'redThickFishCakeBowl', 'greenThinEggBowl'];
const BOWLS = ['#ee5a5a', '#f6efe2', '#4fd1b8', '#ffc94d'];

const CANOPY = { reach: 0.66, bottom: 53, top: 57 };

const HOMES: { walls: Walls; bottom: number; top: number; colour: string }[] = [
  { walls: { minX: 0.3, minY: 0.35, maxX: 1.9, maxY: 5.3 }, bottom: 58, top: 100, colour: CONCRETE.plum },
  { walls: { minX: 0.25, minY: 1.1, maxX: 1.75, maxY: 4.3 }, bottom: 104, top: 130, colour: CONCRETE.teal },
  { walls: { minX: 0.45, minY: 1.4, maxX: 1.4, maxY: 2.9 }, bottom: 134, top: 154, colour: CONCRETE.navy },
];

const BOWL: Point3D = { x: 1.35, y: 6.45, z: 92 };

/** Adds shelves of bowls behind the opening, under warm light, with a hood of steel in the middle. */
function addKitchen(shapes: ShapeBuilder): void {
  const { startShape, addBox } = shapes;
  const { minX, minY, maxX, maxY } = KITCHEN;
  startShape();
  addBox(minX, minY, 0, maxX, maxY, KITCHEN_TOP, shadeColour(METAL, 0.12));

  // Ribs of metal on the wall below the opening and on the side
  for (let y = minY + 0.2; y < maxY - 0.1; y += 0.25) {
    addBox(maxX, y, 2, maxX + 0.02, y + 0.06, OPENING.bottom - 3, METAL);
  }

  for (let x = minX + 0.2; x < maxX - 0.1; x += 0.25) {
    addBox(x, maxY, 2, x + 0.06, maxY + 0.02, KITCHEN_TOP - 4, METAL);
  }

  startShape();
  addPanel(shapes, KITCHEN, { face: 'front', ...OPENING, depth: 0.02 }, '#ffcf7d', { isGlowing: true });

  for (const [row, z] of [19, 29].entries()) {
    startShape();
    const board = { start: OPENING.start, end: OPENING.end, bottom: z, top: z + 1.5 };
    addPanel(shapes, KITCHEN, { face: 'front', ...board, depth: 0.14 }, STEEL);

    for (let i = 0; i < 17; i++) {
      const start = OPENING.start + 0.12 + i * 0.41;
      const colour = BOWLS[(i * 3 + row) % BOWLS.length];
      const bowl = { start, end: start + 0.22, bottom: z + 1.5, top: z + 5 };
      startShape();
      addPanel(shapes, KITCHEN, { face: 'front', ...bowl, depth: 0.12 }, colour);
      addPanel(shapes, KITCHEN, { face: 'front', ...bowl, bottom: z + 4, depth: 0.13 }, shadeColour(colour, 0.3));
    }
  }

  // Hood above the soup
  startShape();
  addBox(maxX, 3.2, 35, maxX + 0.24, 4.8, 42, STEEL, { taper: [0.06, 0.2] });
  addBox(maxX + 0.2, 3.24, 35, maxX + 0.25, 4.76, 36.5, NEON.amber, { isGlowing: true });

  startShape();
  const counter = { start: 0.35, end: 7.65, bottom: OPENING.bottom - 3, top: OPENING.bottom };
  addPanel(shapes, KITCHEN, { face: 'front', ...counter, depth: 0.2 }, STEEL);
  addNeonTube(shapes, KITCHEN, { start: 0.4, end: 7.6, bottom: OPENING.bottom - 6 }, NEON.pink);
}

/** Adds screens along the edge of the canopy, with a picture of what there is to eat. */
function addMenu({ startShape, addBox, addMark }: ShapeBuilder): void {
  const { x, bottom, top } = MENU;

  MENU_ICONS.forEach((icon, i) => {
    const start = 5.35 + (i % 2) * 1.25;
    const z = bottom + Math.floor(i / 2) * (top - bottom + 1);
    startShape();
    addBox(x, start, z, x + 0.08, start + 1.18, z + top - bottom, METAL);
    startShape();
    addBox(x + 0.08, start + 0.05, z + 1, x + 0.09, start + 1.13, z + top - bottom - 1, MENU_COLOURS[i], {
      isGlowing: true,
    });

    for (const { x: column, y: row, colour } of listIconPixels(icon)) {
      addMark({ x: x + 0.09, y: start + 0.42 - column / 16 + 0.25, z: z + 11 - row }, 1, 1, colour);
    }

    // Peppers: the more, the spicier
    for (let pepper = 0; pepper <= i % 3; pepper++) {
      addMark({ x: x + 0.09, y: start + 0.95, z: z + 4 + pepper * 3 }, 2, 2, '#ff6b5a');
    }
  });

  // What holds them up from behind
  for (const y of [5.5, 7.7]) {
    startShape();
    addBox(x - 0.08, y, CANOPY.top, x, y + 0.08, bottom + 26, STEEL);
  }
}

/** Adds what is on a side of the kitchen: pipes, a fan behind bars, a lit box with a picture, and gas for the stoves. */
function addKitchenSide({ startShape, addBox, addCylinder, addBall, addMark }: ShapeBuilder, side: -1 | 1): void {
  const wall = side < 0 ? KITCHEN.minY : KITCHEN.maxY;
  const getRange = (near: number, far: number): [number, number] =>
    side < 0 ? [wall - far, wall - near] : [wall + near, wall + far];
  const addPart = (
    x: number,
    width: number,
    bottom: number,
    top: number,
    depth: number,
    colour: string,
    glow = false,
  ) => {
    const [minY, maxY] = getRange(0, depth);
    addBox(x, minY, bottom, x + width, maxY, top, colour, { isGlowing: glow });
  };

  for (const [x, colour] of [
    [0.32, STEEL],
    [0.46, '#b5653f'],
    [0.6, STEEL],
  ] as const) {
    startShape();
    addPart(x, 0.1, 0, KITCHEN_TOP - 1, 0.08, colour);

    for (const z of [10, 28, 44]) {
      addPart(x - 0.02, 0.14, z, z + 2, 0.095, METAL);
    }
  }

  // Fan
  startShape();
  addPart(0.84, 0.56, 30, 44, 0.06, STEEL);
  addPart(0.89, 0.46, 31.5, 42.5, 0.065, '#1b1730');

  for (const z of [33, 36, 39]) {
    addPart(0.89, 0.46, z, z + 1, 0.07, METAL);
  }

  // Picture of a bowl
  startShape();
  addPart(1.5, 0.58, 22, 46, 0.06, NEON.pink, true);
  startShape();
  addPart(1.54, 0.5, 23, 45, 0.07, '#1d1938');
  const face = side < 0 ? wall - 0.07 : wall + 0.07;

  for (const { x: column, y: row, colour } of listIconPixels('noodles')) {
    const along = side < 0 ? column : ICON_SIZE - 1 - column;
    addMark({ x: 1.79 + (Math.floor(ICON_SIZE / 2) - along) / 16, y: face, z: 39 - row }, 1, 1, colour);
  }

  // Bottles and a crate at the foot of the wall
  for (const [x, colour] of [
    [1, '#4fa59b'],
    [1.24, '#e8b23a'],
  ] as const) {
    const y = wall + side * 0.12;
    startShape();
    addCylinder(x, y, 0.1, 0, 13, colour);
    addBall({ x, y, z: 13 }, { x: 0.1, y: 0.1, z: 2.4 }, colour);
    addCylinder(x, y, 0.04, 15, 18, STEEL);
  }
}

/** Adds what stands on the canopy next to the homes: tanks, vents and a grating to walk on. */
function addRoofClutter({ startShape, addBox, addCylinder }: ShapeBuilder): void {
  startShape();

  for (let y = 0.2; y < 7.8; y += 0.3) {
    addBox(1.98, y, CANOPY.top, 2.4, y + 0.12, CANOPY.top + 0.8, shadeColour(METAL, 0.22));
  }

  for (const y of [0.55, 2.35, 4.3]) {
    startShape();
    addBox(2.08, y, CANOPY.top, 2.38, y + 0.46, CANOPY.top + 7, STEEL, { bevel: 0.03 });
    addBox(2.38, y + 0.06, CANOPY.top + 1.5, 2.39, y + 0.4, CANOPY.top + 5.5, METAL);
  }

  startShape();
  addCylinder(0.55, 7.35, 0.34, CANOPY.top, CANOPY.top + 20, '#b5653f', { bevel: 0.04 });

  for (const z of [5, 13]) {
    addCylinder(0.55, 7.35, 0.355, CANOPY.top + z, CANOPY.top + z + 1.5, shadeColour('#b5653f', -0.3));
  }
}

/** Adds a roof of metal over the counters, lit from below, with lanterns along its edge. */
function addCanopy(shapes: ShapeBuilder): void {
  const { startShape, addBox, addBall } = shapes;
  const edge = KITCHEN.maxX + CANOPY.reach;
  startShape();
  addBox(KITCHEN.minX - 0.06, 0.02, CANOPY.bottom, edge, LENGTH - 0.02, CANOPY.top, METAL, { bevel: 0.03 });
  addBox(edge, 0.08, CANOPY.bottom + 1, edge + 0.02, LENGTH - 0.08, CANOPY.bottom + 3, NEON.cyan, { isGlowing: true });
  startShape();
  addBox(KITCHEN.maxX + 0.1, 0.3, CANOPY.bottom - 1, edge - 0.1, LENGTH - 0.3, CANOPY.bottom, '#ffe9b8', {
    isGlowing: true,
  });

  for (const y of [0.5, 1.5, 2.5, 5.5, 6.5, 7.5]) {
    const x = edge - 0.1;
    startShape();
    addBox(x - 0.02, y - 0.02, 48, x + 0.02, y + 0.02, CANOPY.bottom, COLOURS.dark);
    startShape();
    addBall({ x, y, z: 44 }, { x: 0.15, y: 0.15, z: 4.4 }, LANTERN);
    addBox(x - 0.09, y - 0.09, 47.6, x + 0.09, y + 0.09, 49, COLOURS.dark);
    addBox(x - 0.09, y - 0.09, 39, x + 0.09, y + 0.09, 40.4, COLOURS.mustard);
  }
}

/** Adds the homes on top, each smaller than the one below it, with what people hang on their walls. */
function addHomes(shapes: ShapeBuilder): void {
  const { startShape, addBox, addCylinder } = shapes;
  const random = createRandom(63);

  for (const { walls, bottom, top, colour } of HOMES) {
    const { minX, minY, maxX, maxY } = walls;
    startShape();
    addBox(minX, minY, bottom - 1, maxX, maxY, top, colour);
    startShape();
    addBox(minX - 0.06, minY - 0.06, top, maxX + 0.06, maxY + 0.06, top + 4, shadeColour(colour, -0.28));
    const sideMiddles = [minX + 0.4, maxX - 0.4];
    addCityWindows(
      shapes,
      walls,
      { face: 'right', bottom: bottom + 9, height: 13, middles: sideMiddles, width: 0.5 },
      random,
    );
    addCityWindows(
      shapes,
      walls,
      { face: 'left', bottom: bottom + 9, height: 13, middles: sideMiddles, width: 0.5 },
      random,
    );
  }

  const [{ walls: lower }, { walls: upper }, { walls: highest }] = HOMES;
  addCityWindows(shapes, lower, { face: 'front', bottom: 67, height: 14, middles: [0.85, 4.6], width: 0.7 }, () => 0.9);
  addCityWindows(
    shapes,
    upper,
    { face: 'front', bottom: 110, height: 14, middles: [1.6, 3.85], width: 0.6 },
    () => 0.5,
  );
  addCityWindows(
    shapes,
    highest,
    { face: 'front', bottom: 139, height: 10, middles: [1.8, 2.5], width: 0.5 },
    () => 0.9,
  );
  addNeonTube(shapes, upper, { start: 1.2, end: 4.2, bottom: 127 }, NEON.cyan);
  addNeonTube(shapes, highest, { start: 1.5, end: 2.8, bottom: 151 }, NEON.pink);
  addNeonTube(shapes, lower, { start: 0.45, end: 5, bottom: 97 }, NEON.violet);

  // Boxes that keep the homes cool, under the windows
  for (const { walls, y, z } of [
    { walls: lower, y: 0.55, z: 59 },
    { walls: lower, y: 4.3, z: 59 },
    { walls: upper, y: 3.6, z: 104 },
  ]) {
    startShape();
    addBox(walls.maxX, y, z, walls.maxX + 0.22, y + 0.56, z + 6, STEEL, { bevel: 0.02 });
    addBox(walls.maxX + 0.22, y + 0.08, z + 1, walls.maxX + 0.23, y + 0.36, z + 5, METAL);
  }

  startShape();
  addCylinder(0.7, 5.5, 0.12, 57, 118, STEEL);
  addCylinder(0.7, 5.5, 0.17, 116, 121, METAL);
}

/** Adds a large screen between the windows. The steam above the bowl on it moves in whole steps. */
function addScreen(shapes: ShapeBuilder, frame: number): void {
  const [{ walls }] = HOMES;
  const { startShape, addBox } = shapes;
  const x = walls.maxX + 0.1;
  startShape();
  addPanel(shapes, walls, { face: 'front', start: 1.5, end: 3.95, bottom: 60, top: 88, depth: 0.08 }, METAL);
  startShape();
  addPanel(shapes, walls, { face: 'front', start: 1.58, end: 3.87, bottom: 61.5, top: 86.5, depth: 0.1 }, '#3b1d5e', {
    isGlowing: true,
  });

  const add = (start: number, end: number, bottom: number, top: number, colour: string) =>
    addBox(x, start, bottom, x + 0.01, end, top, colour, { isGlowing: true });

  // The bowl gets narrower in steps, like everything on a screen of large dots.
  for (const [start, end, bottom, top, colour] of [
    [1.95, 3.5, 72, 74, '#fffdf6'],
    [2.03, 3.42, 69, 72, NEON.pink],
    [2.17, 3.28, 66, 69, NEON.pink],
    [2.4, 3.05, 64, 66, '#c23f7c'],
    [2.1, 2.45, 74, 76, NEON.amber],
    [2.6, 2.95, 74, 76, NEON.amber],
    [3.05, 3.3, 74, 75.5, NEON.lime],
  ] as const) {
    add(start, end, bottom, top, colour);
  }

  for (const [i, y] of [2.25, 2.7, 3.15].entries()) {
    const shift = (frame + i) % 2 ? 0.08 : -0.08;
    add(y + shift, y + shift + 0.08, 78, 80, NEON.cyan);
    add(y - shift, y - shift + 0.08, 81, 83, NEON.cyan);
  }
}

/** Adds a bowl as large as a car that floats in a beam of light above the kitchen. */
function addFloatingBowl({ startShape, addCylinder, addBox, addBall, turnParts }: ShapeBuilder): void {
  const { x, y, z } = BOWL;
  startShape();
  addCylinder(x, y, 0.62, 57, 60, METAL, { bevel: 0.04 });
  addCylinder(x, y, 0.5, 60, 61, NEON.cyan, { isGlowing: true });

  for (const [height, radius] of [
    [66, 0.28],
    [74, 0.34],
    [82, 0.4],
  ]) {
    startShape();
    addCylinder(x, y, radius, height, height + 0.8, NEON.cyan, { isGlowing: true });
  }

  startShape();
  addCylinder(x, y, 0.36, z, z + 14, '#ee5a5a', { taper: -0.42 });
  addCylinder(x, y, 0.665, z + 8, z + 10, '#fffdf6', { taper: -0.06 });
  startShape();
  addCylinder(x, y, 0.82, z + 14, z + 17, '#fffdf6');
  startShape();
  addCylinder(x, y, 0.72, z + 16, z + 17.6, '#f0a94a');

  for (let i = 0; i < 11; i++) {
    const angle = i * 2.4;
    const noodle = { x: x + Math.cos(angle) * 0.42, y: y + Math.sin(angle) * 0.42, z: z + 18 };
    startShape();
    addBall(noodle, { x: 0.2, y: 0.2, z: 2.8 }, i % 2 ? '#ffe08a' : '#ffd166');
  }

  startShape();
  addCylinder(x + 0.22, y - 0.16, 0.25, z + 19, z + 21, '#fffdf6');
  addBall({ x: x + 0.22, y: y - 0.16, z: z + 21 }, { x: 0.13, y: 0.13, z: 1.8 }, '#ffc94d');

  turnParts({ x, y, z: z + 18 }, { sideways: 34 }, () => {
    for (const offset of [-0.08, 0.08]) {
      startShape();
      addBox(x + offset - 0.035, y - 0.035, z + 14, x + offset + 0.035, y + 0.035, z + 46, COLOURS.wood);
    }
  });
}

export default {
  name: 'Noodle bar',
  category: 'scenery',
  width: 3,
  depth: LENGTH,
  height: 190,
  isBuilding: true,
  frameCount: 2,
  framesPerSecond: 1,
  getLight: () => ({ z: 24, position: [3.6, 4], radius: 128, colour: '#ffb36b', intensity: 0.85 }),
  build(shapes, _variant, frame) {
    const [lower, upper] = HOMES;
    addKitchen(shapes);
    addCanopy(shapes);
    addMenu(shapes);
    addKitchenSide(shapes, -1);
    addKitchenSide(shapes, 1);
    addRoofClutter(shapes);
    addHomes(shapes);
    addScreen(shapes, frame);
    addFloatingBowl(shapes);
    addNeonSign(shapes, upper.walls, { middle: 2.75, bottom: 108, icon: 'noodles', neon: NEON.pink });
    addBladeSign(shapes, {
      x: lower.walls.maxX,
      y: 0.45,
      bottom: 74,
      icons: ['noodles', 'slicedEgg', 'fishCake', 'mushroom'],
      neon: NEON.amber,
    });
    addRoofMachines(shapes, [1.1, 3.6], upper.top + 4);

    // Cables from the homes to the pipe, and down to the kitchen
    for (const [start, end, sag] of [
      [{ x: 1.4, y: 4.3, z: 124 }, { x: 0.75, y: 5.45, z: 116 }, 5],
      [{ x: 1.4, y: 4.3, z: 116 }, { x: 0.75, y: 5.45, z: 108 }, 8],
      [{ x: 0.75, y: 5.6, z: 112 }, { x: 0.55, y: 7.35, z: 78 }, 10],
    ] as const) {
      shapes.startShape();
      addHangingRope(shapes, [start, end], sag, 0.03, METAL);
    }
  },
} satisfies SolidDefinition;
