import { shadeColour } from '../../drawing/colour';
import { COLOURS } from '../../drawing/palette';
import type { Point3D, Vector } from '../../types';
import { addHangingRope, addPole, addRope } from '../beamShape';
import { CRAB, CRAB_COLOURS } from '../crabPicture';
import type { ShapeBuilder, SolidDefinition } from '../definition';
import {
  addHullSides,
  addPlanks,
  createHullOutline,
  getHullHalfWidth,
  getInnerLevel,
  type HullLevel,
  type HullRange,
} from '../hullShape';
import { addRing } from '../ringShape';
import { addSail, getSailFront, type Sail } from '../sailShape';

const WOOD = '#a8693f';
const CABIN_WOOD = '#c08552';
const DECK_WOOD = '#d7a56c';
const PAINT = '#2f8f8a';
const GOLD = COLOURS.mustard;
const CANVAS = '#fbf3e4';
const ROPE = '#e3cd9d';
const RIGGING = '#6f5040';
const GLASS = '#7fb8d8';
const LIT_GLASS = '#ffe08a';

const MIDDLE_Y = 2;
const HALF_WIDTH = 1.72;

/** Below this height the hull is round, in pixels. */
const BILGE = 18;

/** The height of the deck in the middle of the ship, and of the top of the wall around it. */
const DECK = 30;
const RAIL = 36;
const WALL = 0.12;

/** The high deck at the stern, with the cabin below it. */
const CASTLE = { maxX: 3, deck: 50, rail: 56 };

/** The small deck at the bow. */
const BOW_DECK = { minX: 6.9, deck: 40, rail: 45 };

const WAIST: HullRange = { minX: CASTLE.maxX - 0.02, maxX: BOW_DECK.minX + 0.02 };

/** How high every row of planks on the outside reaches. */
const PLANKS = [6, 12, 18, 24, DECK];

/** Where the middle of the door of the cabin is along y. */
const DOOR = 2.78;

/** The stairs to the high deck: where they are along y, and how many steps. */
const STAIRS = { minY: 0.6, maxY: 1.3, steps: 4 };

const MAST = { x: 4.8, y: MIDDLE_Y, top: 166 };
const NEST = 114;

/** How far the sails are turned to catch the wind, in degrees. At this angle their edges are neat lines. */
const SAIL_TWIST = (Math.atan(1 / 3) / Math.PI) * 180;

/** How far the flag is turned from upright, in degrees. */
const FLAG_TURN = -72;

const MAIN_SAIL: Sail = { x: MAST.x + 0.17, y: MIDDLE_Y, halfWidth: 1.6, bottom: 60, top: 110, belly: 0.3 };
const TOP_SAIL: Sail = { x: MAST.x + 0.15, y: MIDDLE_Y, halfWidth: 1.05, bottom: 128, top: 148, belly: 0.18 };

/** The size of one pixel of the crab on the sail: in tiles across, and in pixels high. */
const CRAB_PIXEL = { width: 0.1976, height: 3 };

/** The pole at the bow, and where the ropes from the top of the mast go. */
const BOWSPRIT: [Point3D, Point3D] = [
  { x: 7.5, y: MIDDLE_Y, z: 43 },
  { x: 10.3, y: MIDDLE_Y, z: 62 },
];
const STAY_TOP: Point3D = { x: MAST.x, y: MIDDLE_Y, z: 160 };

/** The sail at the bow: how high it reaches, where its back corner is along x, and how high a stripe is. */
const JIB = { bottom: 66, top: 116, back: 6.75, stripe: 5 };

/** The outside of the ship at a height: round below, and longer towards the top. */
function getLevel(z: number): HullLevel {
  const roundness = Math.sqrt(1 - (1 - Math.min(z, BILGE) / BILGE) ** 2);

  return {
    stern: 0.9 - 0.62 * Math.min(1, z / DECK) ** 0.6 - 0.004 * Math.max(0, z - DECK),
    bow: 7.1 + 1.6 * (Math.min(z, 46) / 46) ** 0.75,
    halfWidth: HALF_WIDTH * (0.58 + 0.42 * roundness),
  };
}

/** Where the outside of the hull is along y, on the side in a direction (-1 or 1). */
function getSide(x: number, z: number, direction: number): number {
  return MIDDLE_Y + direction * getHullHalfWidth(getLevel(z), x);
}

/** Adds a solid part of the hull between two heights. */
function addBand(shapes: ShapeBuilder, [minZ, maxZ]: Vector, colour: string, range?: HullRange): void {
  const [bottom, top] = [minZ, maxZ].map((z) => createHullOutline(getLevel(z), MIDDLE_Y, range));
  shapes.startShape();
  shapes.addPrism(bottom, top, minZ, maxZ, colour);
}

/** Adds a wall along the edge of a deck, with a golden rail on it. */
function addBulwark(shapes: ShapeBuilder, [minZ, maxZ]: Vector, range?: HullRange): void {
  const getLevels = (from: number, to: number): [HullLevel, HullLevel] => [getLevel(from), getLevel(to)];
  shapes.startShape();
  addHullSides(shapes, MIDDLE_Y, getLevels(minZ, maxZ - 2), [minZ, maxZ - 2], WALL, PAINT, range);
  shapes.startShape();
  addHullSides(shapes, MIDDLE_Y, getLevels(maxZ - 2, maxZ), [maxZ - 2, maxZ], WALL + 0.03, GOLD, range);
}

function addDeck(shapes: ShapeBuilder, z: number, range?: HullRange): void {
  shapes.startShape();
  addPlanks(shapes, createHullOutline(getInnerLevel(getLevel(z), WALL / 2), MIDDLE_Y, range), z, DECK_WOOD);
}

function addHull(shapes: ShapeBuilder): void {
  const { startShape, addBox, addCylinder, turnParts } = shapes;

  PLANKS.forEach((top, i) => {
    const bottom = PLANKS[i - 1] ?? 0;
    addBand(shapes, [bottom, top], shadeColour(WOOD, i ? (i % 2 ? 0.05 : -0.06) : -0.22));
  });

  // A painted band along the whole ship, which is the wall around the deck in the middle
  const castle: HullRange = { maxX: CASTLE.maxX };
  const bow: HullRange = { minX: BOW_DECK.minX };

  for (const range of [castle, bow]) {
    addBand(shapes, [DECK, RAIL - 2], PAINT, range);
    addBand(shapes, [RAIL - 2, RAIL], GOLD, range);
  }

  addDeck(shapes, DECK - 1);
  addBulwark(shapes, [DECK, RAIL], WAIST);

  addBand(shapes, [RAIL, CASTLE.deck], CABIN_WOOD, castle);
  addDeck(shapes, CASTLE.deck - 1, castle);
  addBulwark(shapes, [CASTLE.deck, CASTLE.rail], castle);

  addBand(shapes, [RAIL, BOW_DECK.deck], CABIN_WOOD, bow);
  addDeck(shapes, BOW_DECK.deck - 1, bow);
  addBulwark(shapes, [BOW_DECK.deck, BOW_DECK.rail], bow);

  for (const direction of [-1, 1]) {
    // Round windows
    for (const x of [3.7, 4.7, 5.7]) {
      const y = getSide(x, 21, direction);
      startShape();
      turnParts({ x, y, z: 21 }, { sideways: -90 * direction }, () => {
        addCylinder(x, y, 0.21, 20, 22.4, GOLD);
        addCylinder(x, y, 0.13, 22.4, 23, '#39456e');
      });
    }

    // Beams that keep it upright
    for (const x of [2.3, 5.2]) {
      const foot = { x, y: MIDDLE_Y + direction * 1.97, z: 0 };
      startShape();
      addPole(shapes, [foot, { x, y: getSide(x, 22, direction) - direction * 0.05, z: 22 }], 0.07, COLOURS.darkWood);
    }
  }

  // Rudder
  startShape();
  addBox(0.22, MIDDLE_Y - 0.05, 2, 0.95, MIDDLE_Y + 0.05, 28, shadeColour(WOOD, -0.15), { taper: [0.12, 0] });

  // Ornament on the bow
  const stem = getLevel(BOW_DECK.rail).bow;
  startShape();
  addBox(stem - 0.3, MIDDLE_Y - 0.13, BOW_DECK.rail - 3, stem + 0.02, MIDDLE_Y + 0.13, BOW_DECK.rail + 4, GOLD, {
    chamfer: 0.06,
    bevel: 0.04,
  });
}

/** Adds a window in the side of the cabin, which follows the bend of the hull. */
function addSideWindow(shapes: ShapeBuilder, x: number, direction: number, isLit: boolean): void {
  const { startShape, addBox, turnParts } = shapes;
  const bottom = RAIL + 3;
  const y = getSide(x, bottom, direction);
  const bend = Math.atan((getSide(x + 0.2, bottom, direction) - getSide(x - 0.2, bottom, direction)) / 0.4);
  const getSpan = (out: number): number[] => [y - direction * 0.1, y + direction * out].toSorted();

  turnParts({ x, y, z: bottom }, { twist: (bend / Math.PI) * 180 }, () => {
    const [frameMin, frameMax] = getSpan(0.03);
    const [glassMin, glassMax] = getSpan(0.045);
    startShape();
    addBox(x - 0.27, frameMin, bottom - 1, x + 0.27, frameMax, bottom + 9, GOLD);
    startShape();
    addBox(x - 0.2, glassMin, bottom, x + 0.2, glassMax, bottom + 8, isLit ? LIT_GLASS : GLASS, { isGlowing: isLit });
  });
}

function addCabin(shapes: ShapeBuilder, isLit: boolean): void {
  const { startShape, addBox, addCylinder, addMark } = shapes;
  const front = CASTLE.maxX;
  const glass = isLit ? LIT_GLASS : GLASS;

  // Door to the deck, with a window next to it
  startShape();
  addBox(front, DOOR - 0.36, DECK, front + 0.05, DOOR + 0.36, DECK + 17, GOLD);
  startShape();
  addBox(front, DOOR - 0.29, DECK, front + 0.07, DOOR + 0.29, DECK + 16, shadeColour(PAINT, -0.12));
  addMark({ x: front + 0.08, y: DOOR + 0.18, z: DECK + 7 }, 1, 2, GOLD);
  startShape();
  addBox(front, DOOR - 0.12, DECK + 9, front + 0.08, DOOR + 0.12, DECK + 14, glass, { isGlowing: isLit });
  startShape();
  addBox(front, 1.5, DECK + 6, front + 0.05, 2.14, DECK + 16, GOLD);
  startShape();
  addBox(front, 1.57, DECK + 7, front + 0.07, 2.07, DECK + 15, glass, { isGlowing: isLit });

  for (const direction of [-1, 1]) {
    for (const x of [1.05, 1.95]) {
      addSideWindow(shapes, x, direction, isLit);
    }
  }

  // Windows in the stern
  for (const y of [1.35, 2, 2.65]) {
    const back = getLevel(RAIL + 4).stern;
    startShape();
    addBox(back - 0.06, y - 0.24, RAIL + 2, back + 0.1, y + 0.24, RAIL + 11, GOLD);
    startShape();
    addBox(back - 0.08, y - 0.17, RAIL + 3, back + 0.1, y + 0.17, RAIL + 10, glass, { isGlowing: isLit });
  }

  const stepHeight = (CASTLE.deck - DECK) / STAIRS.steps;

  for (let i = 0; i < STAIRS.steps; i++) {
    const length = (STAIRS.steps - i) * 0.2;
    startShape();
    addBox(front, STAIRS.minY, DECK + i * stepHeight, front + length, STAIRS.maxY, DECK + (i + 1) * stepHeight, WOOD);
  }

  // Wall along the front of the high deck, which is open at the stairs
  const wallEnd = getSide(front, CASTLE.deck, 1) - WALL;
  startShape();
  addBox(front - 0.12, STAIRS.maxY + 0.1, CASTLE.deck, front, wallEnd, CASTLE.rail - 2, PAINT);
  startShape();
  addBox(front - 0.15, STAIRS.maxY + 0.07, CASTLE.rail - 2, front + 0.03, wallEnd, CASTLE.rail, GOLD);

  // Lantern at the stern
  startShape();
  addCylinder(0.6, MIDDLE_Y, 0.05, CASTLE.deck, CASTLE.rail + 9, COLOURS.darkWood);
  startShape();
  addCylinder(0.6, MIDDLE_Y, 0.15, CASTLE.rail + 9, CASTLE.rail + 16, isLit ? LIT_GLASS : '#d9c27a', {
    isGlowing: isLit,
  });
  startShape();
  addCylinder(0.6, MIDDLE_Y, 0.2, CASTLE.rail + 16, CASTLE.rail + 20, COLOURS.dark, { taper: 0.15 });
}

/** Adds the wheel that steers the ship, on the high deck. */
function addWheel(shapes: ShapeBuilder): void {
  const { startShape, addBox, addCylinder, turnParts } = shapes;
  const hub = { x: 2.2, y: MIDDLE_Y, z: CASTLE.deck + 9 };
  startShape();
  addBox(hub.x - 0.22, hub.y - 0.1, CASTLE.deck, hub.x - 0.05, hub.y + 0.1, hub.z + 1, WOOD, { taper: [0.02, 0.03] });

  turnParts(hub, { forward: -90 }, () => {
    startShape();
    addRing(shapes, hub, { radius: 0.31, thickness: 0.08, height: 1.6, segments: 12 }, COLOURS.darkWood);

    for (const twist of [0, 45, 90, 135]) {
      turnParts(hub, { twist }, () =>
        addBox(hub.x - 0.4, hub.y - 0.025, hub.z + 0.2, hub.x + 0.4, hub.y + 0.025, hub.z + 1.4, COLOURS.darkWood),
      );
    }

    startShape();
    addCylinder(hub.x, hub.y, 0.1, hub.z, hub.z + 2.4, GOLD);
  });
}

/** Adds what stands on the deck. */
function addCargo(shapes: ShapeBuilder): void {
  const { startShape, addBox, addCylinder } = shapes;

  // Hatch with a grating
  startShape();
  addBox(5.55, 1.5, DECK, 6.45, 2.5, DECK + 3, COLOURS.wood);
  startShape();
  addBox(5.65, 1.6, DECK + 3, 6.35, 2.4, DECK + 3.5, COLOURS.darkWood);

  for (const along of [5.78, 6, 6.22]) {
    startShape();
    addBox(along - 0.04, 1.6, DECK + 3.5, along + 0.04, 2.4, DECK + 4.5, COLOURS.wood);
  }

  for (const [x, y] of [
    [5.05, 3.12],
    [5.5, 2.92],
  ]) {
    startShape();
    addCylinder(x, y, 0.2, DECK, DECK + 6, COLOURS.wood, { taper: -0.03 });
    addCylinder(x, y, 0.23, DECK + 6, DECK + 12, COLOURS.wood, { taper: 0.03 });
    startShape();
    addCylinder(x, y, 0.235, DECK + 5, DECK + 7, COLOURS.metal);
  }

  startShape();
  addRing(shapes, { x: 4.1, y: 1.1, z: DECK }, { radius: 0.27, thickness: 0.12, height: 3, segments: 12 }, ROPE);

  // Step to the deck at the bow
  startShape();
  addBox(BOW_DECK.minX - 0.3, 1.55, DECK, BOW_DECK.minX, 2.45, DECK + 5, WOOD);
}

/** Paints the crab on the flat middle of a sail. Start the shape of the sail first. */
function addCrab({ addBox }: ShapeBuilder, sail: Sail): void {
  const front = getSailFront(sail);
  const middle = (sail.bottom + sail.top) / 2;

  CRAB.forEach((row, rowIndex) => {
    const rowTop = Math.round(middle + (CRAB.length / 2 - rowIndex) * CRAB_PIXEL.height);

    [...row].forEach((letter, i) => {
      if (CRAB_COLOURS[letter]) {
        const left = sail.y - (row.length / 2 - i) * CRAB_PIXEL.width;
        const right = left + CRAB_PIXEL.width;
        addBox(front - 0.02, left, rowTop - CRAB_PIXEL.height, front + 0.02, right, rowTop, CRAB_COLOURS[letter]);
      }
    });
  });
}

function addMast(shapes: ShapeBuilder): void {
  const { startShape, addBox, addCylinder, turnParts } = shapes;
  const { x, y, top } = MAST;
  startShape();
  addCylinder(x, y, 0.19, DECK, DECK + 4, GOLD, { bevel: 0.03 });
  startShape();
  addCylinder(x, y, 0.14, DECK + 4, top, COLOURS.darkWood, { taper: 0.07 });

  turnParts({ x, y, z: 0 }, { twist: SAIL_TWIST }, () => {
    for (const sail of [MAIN_SAIL, TOP_SAIL]) {
      const reach = sail.halfWidth + 0.16;
      startShape();
      addBox(x + 0.04, y - reach, sail.top - 1, x + 0.2, y + reach, sail.top + 2, COLOURS.darkWood);
      startShape();
      addSail(shapes, sail, CANVAS);

      if (sail === MAIN_SAIL) {
        addCrab(shapes, sail);
      }
    }
  });

  // Lookout
  startShape();
  addCylinder(x, y, 0.24, NEST, NEST + 6, WOOD, { taper: -0.08 });
  startShape();
  addCylinder(x, y, 0.34, NEST + 6, NEST + 8, GOLD);

  // Flag that blows towards the bow, and up so far that it is level on the screen
  turnParts({ x, y, z: top - 5 }, { forward: FLAG_TURN }, () => {
    startShape();
    addBox(x - 0.22, y - 0.03, top - 5, x + 0.22, y + 0.03, top + 17, COLOURS.coral, { taper: [0.19, 0] });
  });
}

/** Adds a rope ladder from the rail to the lookout, on the side in a direction (-1 or 1). */
function addShrouds(shapes: ShapeBuilder, direction: number): void {
  const top = { x: MAST.x - 0.05, y: MIDDLE_Y + direction * 0.26, z: NEST + 2 };
  const feet = [3.55, 4.3].map((x) => ({ x, y: getSide(x, RAIL, direction) - direction * 0.08, z: RAIL }));
  const getPoint = (foot: Point3D, part: number): Point3D => ({
    x: foot.x + (top.x - foot.x) * part,
    y: foot.y + (top.y - foot.y) * part,
    z: foot.z + (top.z - foot.z) * part,
  });
  shapes.startShape();
  feet.forEach((foot) => addRope(shapes, foot, top, 0.05, ROPE));

  for (const part of [0.14, 0.3, 0.46, 0.62]) {
    addRope(shapes, getPoint(feet[0], part), getPoint(feet[1], part), 0.05, ROPE);
  }
}

/** Adds the sail at the bow, which hangs from the rope to the top of the mast. */
function addJib({ startShape, addPrism }: ShapeBuilder): void {
  const tip = BOWSPRIT[1];
  const getStay = (z: number) => STAY_TOP.x + ((tip.x - STAY_TOP.x) * (STAY_TOP.z - z)) / (STAY_TOP.z - tip.z);

  const getOutline = (z: number): Vector[] => {
    const back = JIB.back + ((getStay(JIB.top) - 0.12 - JIB.back) * (z - JIB.bottom)) / (JIB.top - JIB.bottom);
    const front = Math.max(back + 0.02, getStay(z) - 0.1);

    return [
      [back, MIDDLE_Y - 0.025],
      [front, MIDDLE_Y - 0.025],
      [front, MIDDLE_Y + 0.025],
      [back, MIDDLE_Y + 0.025],
    ];
  };

  startShape();

  for (let z = JIB.bottom, i = 0; z < JIB.top; z += JIB.stripe, i++) {
    addPrism(getOutline(z), getOutline(z + JIB.stripe), z, z + JIB.stripe, i % 2 ? COLOURS.coral : CANVAS);
  }
}

/** Adds the pole at the bow, and the ropes that hold the mast and the sails. */
function addRigging(shapes: ShapeBuilder): void {
  const { startShape } = shapes;
  const tip = BOWSPRIT[1];
  startShape();
  addPole(shapes, BOWSPRIT, 0.1, COLOURS.darkWood, 0.04);
  startShape();
  addRope(shapes, STAY_TOP, tip, 0.05, RIGGING);
  startShape();
  addRope(shapes, STAY_TOP, { x: getLevel(CASTLE.rail).stern + 0.1, y: MIDDLE_Y, z: CASTLE.rail }, 0.05, RIGGING);
  addShrouds(shapes, -1);
  addShrouds(shapes, 1);
  addJib(shapes);
  const cleat = { x: 7.15, y: getSide(7.15, BOW_DECK.rail, 1) - 0.1, z: BOW_DECK.rail };
  startShape();
  addHangingRope(shapes, [{ x: JIB.back, y: MIDDLE_Y, z: JIB.bottom }, cleat], 2, 0.05, ROPE);
}

/** Adds the rope ladder that hangs down the side. */
function addLadder(shapes: ShapeBuilder): void {
  const { startShape, addBox } = shapes;
  const getPoint = (x: number, z: number): Point3D => ({ x, y: getSide(x, z, 1) + 0.05, z });

  for (const x of [6.08, 6.5]) {
    startShape();
    addRope(shapes, getPoint(x, 0), getPoint(x, BILGE), 0.05, ROPE);
    addRope(shapes, getPoint(x, BILGE), getPoint(x, RAIL + 1), 0.05, ROPE);
  }

  for (let z = 3; z < RAIL - 2; z += 7) {
    const y = getSide(6.3, z + 1, 1);
    startShape();
    addBox(6.02, y, z, 6.56, y + 0.1, z + 2, COLOURS.wood);
  }
}

/** Which version to draw when its lights are on. */
const LIT = 1;

const LANTERN: Vector = [3.5, 2.7];

export default {
  name: 'Pirate ship',
  category: 'scenery',
  width: 9,
  depth: 4,
  height: 132,
  isBuilding: true,
  getVariant: (_state, { isDark }) => (isDark ? LIT : 0),
  getLight: (_furniture, { isDark }) =>
    isDark ? { z: 46, position: LANTERN, radius: 84, colour: '#ffc46b', intensity: 0.8 } : null,
  build(shapes, variant) {
    addHull(shapes);
    addCabin(shapes, variant === LIT);
    addWheel(shapes);
    addCargo(shapes);
    addMast(shapes);
    addRigging(shapes);
    addLadder(shapes);
  },
} satisfies SolidDefinition;
