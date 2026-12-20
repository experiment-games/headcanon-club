import { shadeColour } from '../../drawing/colour';
import { createRandom } from '../../random';
import { addPole, addRope } from '../beamShape';
import { addPanel, type Walls } from '../buildingShape';
import {
  addAerial,
  addBlock,
  addCable,
  addCooler,
  addDisc,
  addHoop,
  addIconBoard,
  addPicture,
  addRailing,
  addSpeckles,
  addVent,
  addWallLamp,
  addWallPipe,
  COPPER,
  type Face,
  METAL,
  PIXEL,
  STEEL,
} from '../cityHouseShape';
import { addBladeSign, addCityWindows, addNeonTube, createNeonLight, NEON } from '../cityShape';
import type { ShapeBuilder, SolidDefinition } from '../definition';

// An old house of brick among the neon: a shop front of stone, the office above it behind blinds, a water tower on
// the roof, and a magnifying glass as large as a door on the terrace.

const MIDDLE = 2.5;

const GROUND: Walls = { minX: 0.3, minY: 0.3, maxX: 3.5, maxY: 4.7 };
const GROUND_TOP = 50;
const BELT_TOP = 54;

/** The high part with the office, and the low part beside it with the terrace on top. */
const OFFICE: Walls = { minX: 0.3, minY: 0.3, maxX: 3.4, maxY: 3.1 };
const OFFICE_TOP = 114;
const ANNEX: Walls = { minX: 0.3, minY: 3.1, maxX: 3.4, maxY: 4.7 };
const ANNEX_TOP = 80;

/** How much higher than the top of a block its roof and its rim are. */
const ROOF = 3;
const RIM = 6;

const STONE = '#4b4868';
const TRIM = '#2f2b47';
const BRICK = '#8a5a5c';
const BRICKS = ['#734a50', '#9c6a66', '#7d5057'];
const WOOD = '#6b4037';
const LAMP_LIGHT = '#ffd98a';
const BLIND = '#c9965c';
const SHADE_GREEN = '#59d6b4';
const AWNING = ['#2e6b5c', '#e9dfc4'];

const LENS = { x: 3.18, y: 4, z: 113, radius: 0.62 };
const TANK = { x: 1.45, y: 1.6, bottom: OFFICE_TOP + ROOF };

/** What is seen against the light: a hat on a stand with a coat under it, the lamp on the desk, and a cat. */
const HAT_STAND = ['.kkk.', 'kkkkk', '..k..', '.kkk.', '.kkk.', '.kkk.', '.kkk.', '..k..', '..k..', '.kkk.'];
const DESK_LAMP = ['.ggg.', 'ggggg', '..k..', '..k..', '.kkk.'];
const CAT = ['k.k...', 'kkk...', 'kkk..k', '.kkk.k', '.kkkk.', '.kkkk.', 'kkkkk.'];
const FOOTPRINT = ['.kk..', 'kkkk.', 'kkkk.', '.kkk.', '.....', '.kk..', '.kk..'];
const INK = { k: '#2a2140', g: SHADE_GREEN };

interface Opening {
  face: Face;
  start: number;
  end: number;
  bottom: number;
  top: number;
}

/** Adds a window with the light on behind blinds, and a sill under it. The blinds come down to a height. */
function addBlindWindow(
  shapes: ShapeBuilder,
  walls: Walls,
  opening: Opening,
  blindBottom = opening.bottom,
  paintInside?: () => void,
): void {
  const { start, end, bottom, top } = opening;
  shapes.startShape();
  addPanel(shapes, walls, { ...opening, depth: 0.04 }, METAL);
  const pane = { ...opening, start: start + PIXEL, end: end - PIXEL, bottom: bottom + 1, top: top - 1 };
  addPanel(shapes, walls, { ...pane, depth: 0.05 }, LAMP_LIGHT, { isGlowing: true });

  for (let z = top - 3; z > blindBottom; z -= 3) {
    addPanel(shapes, walls, { ...pane, bottom: z, top: z + 1, depth: 0.055 }, BLIND);
  }

  paintInside?.();
  shapes.startShape();
  const sill = { ...opening, start: start - 0.05, end: end + 0.05, bottom: bottom - 2, top: bottom };
  addPanel(shapes, walls, { ...sill, depth: 0.1 }, TRIM);
}

/** Adds the shop front: stone with grooves, on a dark foot, with a ledge on top. */
function addGroundFloor(shapes: ShapeBuilder): void {
  const { startShape, addBox } = shapes;
  const { minX, minY, maxX, maxY } = GROUND;
  startShape();
  addBox(minX - 0.05, minY - 0.05, 0, maxX + 0.05, maxY + 0.05, 6, METAL);
  startShape();
  addBox(minX, minY, 6, maxX, maxY, GROUND_TOP, STONE);

  for (let z = 14; z < GROUND_TOP - 4; z += 9) {
    addBox(minX - 0.004, minY - 0.004, z, maxX + 0.004, maxY + 0.004, z + 1, shadeColour(STONE, -0.2));
  }

  startShape();
  addBox(minX - 0.08, minY - 0.08, GROUND_TOP, maxX + 0.08, maxY + 0.08, BELT_TOP, TRIM, { bevel: 0.03 });
  addNeonTube(shapes, { ...GROUND, maxX: maxX + 0.03 }, { start: 0.4, end: 1.6, bottom: GROUND_TOP + 1 }, NEON.amber);
  addNeonTube(shapes, { ...GROUND, maxX: maxX + 0.03 }, { start: 3.4, end: 4.6, bottom: GROUND_TOP + 1 }, NEON.amber);

  addBlindWindow(shapes, GROUND, { face: 'front', start: 0.5, end: 1.4, bottom: 16, top: 40 }, 30, () =>
    addPicture(shapes, GROUND, { face: 'front', along: 0.95, z: 23 }, CAT, INK),
  );
  addBlindWindow(shapes, GROUND, { face: 'front', start: 3.6, end: 4.5, bottom: 16, top: 40 });
  addBlindWindow(shapes, GROUND, { face: 'right', start: 2.3, end: 3.1, bottom: 16, top: 38 }, 24);
  addBlindWindow(shapes, GROUND, { face: 'left', start: 2.3, end: 3.1, bottom: 16, top: 38 }, 28);
}

/** Adds the way in: two doors of wood with glass in them, under an awning with stripes. */
function addDoor(shapes: ShapeBuilder): void {
  const { startShape, addBox, addPrism, addMark } = shapes;
  const { maxX } = GROUND;
  startShape();
  addBox(maxX, MIDDLE - 0.8, 0, maxX + 0.3, MIDDLE + 0.8, 2, shadeColour(STONE, 0.3), { bevel: 0.02 });
  startShape();
  addBox(maxX + 0.04, MIDDLE - 0.5, 2, maxX + 0.28, MIDDLE + 0.5, 2.5, '#a8424f');
  startShape();
  const frame = { face: 'front' as const, start: MIDDLE - 0.64, end: MIDDLE + 0.64, bottom: 2, top: 45 };
  addPanel(shapes, GROUND, { ...frame, depth: 0.06 }, TRIM);

  for (const side of [-1, 1]) {
    const inner = MIDDLE + side * 0.03;
    const outer = MIDDLE + side * 0.56;
    const leaf = { face: 'front' as const, start: Math.min(inner, outer), end: Math.max(inner, outer) };
    startShape();
    addPanel(shapes, GROUND, { ...leaf, bottom: 3, top: 39, depth: 0.08 }, WOOD);
    addMark({ x: maxX + 0.08, y: inner + side * 0.1, z: 20 }, 1, 3, NEON.amber);
    addMark({ x: maxX + 0.08, y: (inner + outer) / 2, z: 6 }, 6, 2, COPPER);
    startShape();
    const glass = { ...leaf, start: leaf.start + PIXEL, end: leaf.end - PIXEL, bottom: 15, top: 37 };
    addPanel(shapes, GROUND, { ...glass, depth: 0.09 }, '#ffe2a0', { isGlowing: true });
    addPanel(shapes, GROUND, { ...glass, bottom: 25, top: 26, depth: 0.095 }, WOOD);
  }

  startShape();
  const light = { face: 'front' as const, start: MIDDLE - 0.56, end: MIDDLE + 0.56, bottom: 40, top: 43.5 };
  addPanel(shapes, GROUND, { ...light, depth: 0.09 }, NEON.amber, { isGlowing: true });

  for (const y of [MIDDLE - 0.86, MIDDLE + 0.86]) {
    addWallLamp(shapes, GROUND, { face: 'front', along: y, z: 33 }, LAMP_LIGHT);
  }

  // The cloth slants down from the ledge, and ends in a flap that hangs straight.
  const stripeWidth = 0.2;
  const [start, end] = [MIDDLE - 0.8, MIDDLE + 0.8];
  startShape();

  for (let i = 0; i < Math.round((end - start) / stripeWidth); i++) {
    const y = start + i * stripeWidth;
    const colour = AWNING[i % 2];
    addPrism(
      [
        [maxX, y],
        [maxX + 0.47, y],
        [maxX + 0.47, y + stripeWidth],
        [maxX, y + stripeWidth],
      ],
      [
        [maxX, y],
        [maxX + 0.1, y],
        [maxX + 0.1, y + stripeWidth],
        [maxX, y + stripeWidth],
      ],
      46,
      GROUND_TOP + 1,
      colour,
    );
    addBox(maxX + 0.45, y, 43, maxX + 0.47, y + stripeWidth, 46, shadeColour(colour, -0.12));
  }
}

/** Adds the two parts of brick on top of the shop, with their windows. */
function addUpperFloors(shapes: ShapeBuilder): void {
  const { addBox, addMark } = shapes;
  const random = createRandom(12);
  const bricks = { rowHeight: 3, width: 2, share: 0.42, colours: BRICKS };
  addBlock(shapes, ANNEX, [BELT_TOP, ANNEX_TOP], BRICK, TRIM);
  addSpeckles(shapes, ANNEX, { ...bricks, faces: ['front', 'right'], bottom: BELT_TOP, top: ANNEX_TOP - 2 }, random);
  addBlock(shapes, OFFICE, [BELT_TOP, OFFICE_TOP], BRICK, TRIM);

  // A row of stones that stick out under the rim
  for (let along = 0.4; along < 3.05; along += 0.19) {
    addMark({ x: OFFICE.maxX + 0.06, y: along, z: OFFICE_TOP + 0.5 }, 2, 2, shadeColour(BRICK, 0.2));
  }

  addBox(
    OFFICE.minX - 0.03,
    OFFICE.minY - 0.03,
    OFFICE_TOP - 6,
    OFFICE.maxX + 0.03,
    OFFICE.maxY + 0.03,
    OFFICE_TOP - 4,
    shadeColour(BRICK, 0.14),
  );
  addSpeckles(
    shapes,
    OFFICE,
    { ...bricks, faces: ['front', 'left', 'right'], bottom: BELT_TOP, top: OFFICE_TOP - 8 },
    random,
  );

  // The office, where somebody works late
  const office = { face: 'front' as const, start: 0.75, end: 2.7, bottom: 62, top: 85 };
  addBlindWindow(shapes, OFFICE, office, 76, () => {
    addPicture(shapes, OFFICE, { face: 'front', along: 2.3, z: 73 }, HAT_STAND, INK);
    addPicture(shapes, OFFICE, { face: 'front', along: 1.2, z: 68 }, DESK_LAMP, INK);
    addPanel(shapes, OFFICE, { ...office, start: 1.7, end: 1.7 + PIXEL, depth: 0.06 }, METAL);
  });

  addCityWindows(
    shapes,
    OFFICE,
    { face: 'front', bottom: 92, height: 13, middles: [0.95, 1.72, 2.5], width: 0.5 },
    random,
  );
  addCityWindows(shapes, ANNEX, { face: 'front', bottom: 61, height: 13, middles: [3.9], width: 0.8 }, () => 0.5);
  addCityWindows(shapes, ANNEX, { face: 'right', bottom: 61, height: 13, middles: [1.05, 2.75], width: 0.6 }, random);
  addCooler(shapes, ANNEX, { face: 'right', along: 1.9, z: 59 });

  for (const bottom of [61, 92]) {
    addCityWindows(shapes, OFFICE, { face: 'left', bottom, height: 13, middles: [1.15, 2.55], width: 0.6 }, random);
  }
}

/** Adds the side of the house that people walk past: a poster of the cake that is gone, pipes and a lamp. */
function addSideWall(shapes: ShapeBuilder): void {
  addIconBoard(shapes, GROUND, { face: 'right', along: 1.45, z: 17 }, 'cake', NEON.amber);
  addWallLamp(shapes, GROUND, { face: 'right', along: 1.45, z: 39 }, LAMP_LIGHT);
  addWallPipe(shapes, GROUND, { face: 'right', along: 0.5, z: 0 }, GROUND_TOP, COPPER);
  addWallPipe(shapes, GROUND, { face: 'right', along: 0.66, z: 0 }, GROUND_TOP, STEEL);
  addWallPipe(shapes, ANNEX, { face: 'right', along: 0.5, z: BELT_TOP }, ANNEX_TOP, COPPER);
}

/** Adds the magnifying glass that leans on the wall of the office, with a footprint in it. */
function addMagnifier(shapes: ShapeBuilder): void {
  const { startShape } = shapes;
  const { x, y, z, radius } = LENS;
  startShape();
  addPole(
    shapes,
    [
      { x, y: y - radius * 0.66, z: z - radius * 15 },
      { x, y: ANNEX.minY + 0.1, z: ANNEX_TOP + ROOF },
    ],
    0.1,
    '#c07a45',
  );
  startShape();
  addDisc(shapes, 'front', { x: x - 0.02, y, z }, radius - 0.03, 0.05, '#7fd6ff', { isGlowing: true });
  addPicture(shapes, { ...GROUND, maxX: x + 0.03 }, { face: 'front', along: y - 0.05, z: z + 3 }, FOOTPRINT, {
    k: '#2c5f9e',
  });
  shapes.addMark({ x: x + 0.03, y: y + 0.28, z: z + 6 }, 2, 3, '#ffffff');
  shapes.addMark({ x: x + 0.03, y: y + 0.2, z: z + 9 }, 2, 1, '#ffffff');
  startShape();
  addHoop(shapes, { centre: { x, y, z }, radius, arc: [0, 360], width: 0.16, thickness: 4 }, NEON.amber, {
    isGlowing: true,
  });
}

/** Adds what is on the terrace: a door to the office, a telescope and a plant. */
function addTerrace(shapes: ShapeBuilder): void {
  const { startShape, addBox, addBall, addCylinder } = shapes;
  const floor = ANNEX_TOP + ROOF;
  startShape();
  addPanel(shapes, OFFICE, { face: 'right', start: 1.75, end: 2.4, bottom: floor, top: floor + 24, depth: 0.04 }, TRIM);
  addPanel(
    shapes,
    OFFICE,
    { face: 'right', start: 1.82, end: 2.33, bottom: floor, top: floor + 22, depth: 0.05 },
    LAMP_LIGHT,
    { isGlowing: true },
  );
  addCityWindows(
    shapes,
    OFFICE,
    { face: 'right', bottom: floor + 8, height: 13, middles: [0.95], width: 0.6 },
    () => 0.9,
  );
  addWallLamp(shapes, OFFICE, { face: 'right', along: 2.62, z: floor + 16 }, SHADE_GREEN);

  // The telescope, which looks out over the city
  const head = { x: 1.2, y: 4.05, z: floor + 12 };
  startShape();

  for (const [legX, legY] of [
    [-0.22, -0.16],
    [0.22, -0.16],
    [0, 0.24],
  ]) {
    addRope(shapes, { x: head.x + legX, y: head.y + legY, z: floor }, head, 0.035, METAL);
  }

  startShape();
  addPole(
    shapes,
    [
      { ...head, y: head.y - 0.3, z: head.z - 3 },
      { ...head, y: head.y + 0.5, z: head.z + 9 },
    ],
    0.07,
    '#eef1fa',
  );
  startShape();
  addPole(
    shapes,
    [
      { ...head, y: head.y + 0.42, z: head.z + 8 },
      { ...head, y: head.y + 0.56, z: head.z + 10 },
    ],
    0.09,
    COPPER,
  );

  startShape();
  addCylinder(1.95, 4.35, 0.14, floor, floor + 5, '#c4664a', { taper: -0.03 });
  startShape();
  addBall({ x: 1.95, y: 4.35, z: floor + 9 }, { x: 0.2, y: 0.2, z: 5 }, '#4f9d6b');
  addBall({ x: 2.02, y: 4.41, z: floor + 12 }, { x: 0.13, y: 0.13, z: 3.4 }, '#66b87e');

  startShape();
  addBox(0.6, 3.5, floor, 1.0, 3.9, floor + 6, '#7a5a48', { bevel: 0.02 });
}

/** Adds a string of small lamps over the back of the terrace, from the wall of the office to a post. */
function addStringOfLamps(shapes: ShapeBuilder): void {
  const { startShape, addBox } = shapes;
  const floor = ANNEX_TOP + ROOF;
  const from = { x: 0.55, y: OFFICE.maxY, z: floor + 27 };
  const to = { x: 0.55, y: ANNEX.maxY - 0.14, z: floor + 22 };
  const sag = 5;
  const count = 6;
  startShape();
  addBox(to.x - 0.03, to.y - 0.03, floor, to.x + 0.03, to.y + 0.03, to.z + 1, METAL);
  addCable(shapes, from, to, sag);
  startShape();

  for (let i = 1; i < count; i++) {
    const part = i / count;
    const y = from.y + (to.y - from.y) * part;
    const z = from.z + (to.z - from.z) * part - sag * 4 * part * (1 - part);
    addBox(to.x - 0.04, y - 0.04, z - 3, to.x + 0.04, y + 0.04, z - 0.5, i % 2 ? LAMP_LIGHT : SHADE_GREEN, {
      isGlowing: true,
    });
  }
}

/** Adds the roof of the office: a water tower of wood on legs, the hut of the stairs, and what else stands there. */
function addRoof(shapes: ShapeBuilder): void {
  const { startShape, addBox, addCylinder, addMark } = shapes;
  const { x, y, bottom } = TANK;
  const reach = 0.46;
  startShape();

  for (const [legX, legY] of [
    [-reach, -reach],
    [reach, -reach],
    [-reach, reach],
    [reach, reach],
  ]) {
    addBox(x + legX - 0.04, y + legY - 0.04, bottom, x + legX + 0.04, y + legY + 0.04, bottom + 13, METAL);
  }

  addRope(
    shapes,
    { x: x + reach, y: y - reach, z: bottom + 1 },
    { x: x + reach, y: y + reach, z: bottom + 12 },
    0.03,
    METAL,
  );
  addRope(
    shapes,
    { x: x - reach, y: y + reach, z: bottom + 1 },
    { x: x + reach, y: y + reach, z: bottom + 12 },
    0.03,
    METAL,
  );
  startShape();
  addCylinder(x, y, 0.78, bottom + 13, bottom + 15, METAL);
  startShape();
  addCylinder(x, y, 0.7, bottom + 15, bottom + 39, '#9a6a4c');

  // The planks that the tank is made of
  for (let i = 0; i < 16; i++) {
    const angle = (i / 16) * Math.PI * 2;
    addMark({ x: x + Math.cos(angle) * 0.7, y: y + Math.sin(angle) * 0.7, z: bottom + 27 }, 1, 23, '#7d5440');
  }

  for (const z of [bottom + 20, bottom + 32]) {
    addCylinder(x, y, 0.72, z, z + 1.5, METAL);
  }

  startShape();
  addCylinder(x, y, 0.82, bottom + 39, bottom + 51, '#3d3960', { taper: 0.76 });
  startShape();
  addCylinder(x, y, 0.04, bottom + 51, bottom + 55, METAL);

  // The hut where the stairs come out
  startShape();
  addBox(2.5, 0.5, bottom, 3.2, 1.3, bottom + 15, shadeColour(BRICK, -0.12));
  addBox(2.44, 0.44, bottom + 15, 3.26, 1.36, bottom + 17, TRIM, { bevel: 0.03 });
  startShape();
  addBox(2.66, 1.3, bottom, 3.04, 1.32, bottom + 12, LAMP_LIGHT, { isGlowing: true });

  addVent(shapes, [2.95, 2.35], bottom);
  addVent(shapes, [2.6, 2.7], bottom, 4);
  addAerial(shapes, [3.15, 2.85], [bottom, bottom + 30], NEON.amber);
  addCable(shapes, { x: 3.15, y: 2.85, z: bottom + 22 }, { x: 2.85, y: 0.9, z: bottom + 17 }, 5);
  addCable(shapes, { x: 3.15, y: 2.85, z: bottom + 18 }, { x: 3.3, y: 4.6, z: ANNEX_TOP + RIM }, 8);
}

/** Adds the stairs of iron at the side, which go down from the roof past both floors. */
function addFireEscape(shapes: ShapeBuilder): void {
  const { startShape, addBox } = shapes;
  const [inside, outside] = [OFFICE.minY, 0.04];
  const landings = [BELT_TOP + 1, 86];

  for (const z of landings) {
    startShape();
    addBox(0.7, outside, z, 3.1, inside, z + 1.5, '#4a4770');
    addRailing(shapes, {
      corners: [
        [0.7, inside],
        [0.7, outside],
        [3.1, outside],
        [3.1, inside],
      ],
      z: z + 1.5,
      height: 9,
      rail: METAL,
    });
  }

  // The stairs between them, and the ladder that reaches the last part of the way down
  const [low, high] = landings;
  const count = 9;
  startShape();
  addRope(shapes, { x: 2.9, y: 0.1, z: low + 1 }, { x: 1.1, y: 0.1, z: high + 1 }, 0.04, METAL);

  for (let i = 0; i < count; i++) {
    const x = 2.8 - (i * 1.7) / count;
    const z = low + 3 + (i * (high - low)) / count;
    addBox(x - 0.1, 0.08, z, x + 0.1, 0.26, z + 1, '#5d5a86');
  }

  startShape();

  for (const x of [0.86, 1.06]) {
    addBox(x - 0.015, 0.14, 16, x + 0.015, 0.17, low, METAL);
  }

  for (let z = 19; z < low; z += 4) {
    addBox(0.86, 0.14, z, 1.06, 0.17, z + 1, METAL);
  }
}

export default {
  name: 'Detective agency',
  category: 'scenery',
  width: 4,
  depth: 5,
  height: 180,
  entrance: [4, 2],
  getLight: () => createNeonLight([4.4, MIDDLE], NEON.amber),
  build(shapes) {
    addGroundFloor(shapes);
    addDoor(shapes);
    addUpperFloors(shapes);
    addSideWall(shapes);
    addTerrace(shapes);
    addStringOfLamps(shapes);
    addMagnifier(shapes);
    addRoof(shapes);
    addFireEscape(shapes);
    addBladeSign(shapes, { x: OFFICE.maxX, y: 0.5, bottom: 60, icons: ['magnifier', 'cake'], neon: NEON.amber });
  },
} satisfies SolidDefinition;
