import { shadeColour } from '../../drawing/colour';
import type { Point3D, Vector } from '../../types';
import { addPole, addRope } from '../beamShape';
import {
  addGableRoof,
  addLantern,
  addPanel,
  addShutters,
  addWindow,
  getNightVariant,
  type Walls,
} from '../buildingShape';
import type { ShapeBuilder, SolidDefinition } from '../definition';
import { addCog, addCrate, addGauge, addPipe, INVENTOR } from '../inventorShape';

// A house on the legs of a bird, made of metal. Somebody is still working on it: one of its legs is in two halves, and
// crates hold up that corner for now.

const FLOOR = 50;
const DECK = { minX: 0.8, minY: 0.8, maxX: 3.5, maxY: 3.2 };
const WALLS: Walls = { minX: 0.95, minY: 0.95, maxX: 2.85, maxY: 3.05 };
const WALL_TOP = 90;
const ROOF_HEIGHT = 24;
const MIDDLE = 2;

const WOOD = '#c98a4f';
const DARK_WOOD = '#8a5230';
const ROOF = '#5f7fe0';
const FIRE = '#ffb347';

interface Leg {
  hip: Point3D;
  knee: Point3D;
  foot: Vector;
  /** Whether its lower half hangs on the knee already. */
  isWhole: boolean;
}

const LEGS: Leg[] = [
  { hip: { x: 2.9, y: 1.1, z: 42 }, knee: { x: 3.56, y: 0.4, z: 60 }, foot: [3.3, 0.52], isWhole: true },
  { hip: { x: 1.1, y: 1.1, z: 42 }, knee: { x: 0.44, y: 0.4, z: 60 }, foot: [0.66, 0.52], isWhole: true },
  { hip: { x: 1.1, y: 2.9, z: 42 }, knee: { x: 0.44, y: 3.6, z: 60 }, foot: [0.66, 3.48], isWhole: true },
  { hip: { x: 2.9, y: 2.9, z: 42 }, knee: { x: 3.56, y: 3.6, z: 60 }, foot: [3.36, 3.52], isWhole: false },
];

const ANKLE = 9;

/** How high the lower half of the leg that isn't whole reaches, in pixels. */
const STUMP_TOP = 27;

function getPointBetween(from: Point3D, to: Point3D, share: number): Point3D {
  return {
    x: from.x + (to.x - from.x) * share,
    y: from.y + (to.y - from.y) * share,
    z: from.z + (to.z - from.z) * share,
  };
}

/** A foot with three toes to the front and a spur at the back. */
function addFoot({ startShape, addBox, addBall, addCylinder, turnParts }: ShapeBuilder, [x, y]: Vector): void {
  const pivot = { x, y, z: 0 };

  for (const twist of [-38, 0, 38, 180]) {
    const reach = twist === 180 ? 0.4 : 0.56;

    turnParts(pivot, { twist }, () => {
      startShape();
      addBox(x + 0.1, y - 0.1, 0, x + reach, y + 0.1, 5, INVENTOR.iron, { taper: [0.04, 0.03] });
      startShape();
      addBox(x + reach - 0.03, y - 0.08, 0, x + reach + 0.1, y + 0.08, 3, INVENTOR.paleBrass, { taper: [0.03, 0.03] });
    });
  }

  startShape();
  addCylinder(x, y, 0.3, 0, 7, INVENTOR.darkIron, { taper: 0.06, bevel: 0.03 });
  startShape();
  addBall({ x, y, z: ANKLE }, { x: 0.2, y: 0.2, z: 4 }, INVENTOR.steel);
}

/** The joint of a leg, with a band around it. */
function addKnee({ startShape, addBall, addCylinder }: ShapeBuilder, knee: Point3D): void {
  startShape();
  addBall(knee, { x: 0.29, y: 0.29, z: 5.8 }, INVENTOR.steel);
  startShape();
  addCylinder(knee.x, knee.y, 0.305, knee.z - 1.4, knee.z + 1.4, INVENTOR.darkBrass);
}

function addShin(shapes: ShapeBuilder, top: Point3D, ankle: Point3D): void {
  const { startShape } = shapes;
  startShape();
  addPole(shapes, [top, ankle], 0.16, INVENTOR.brass, 0.03);
  startShape();
  addPole(shapes, [getPointBetween(top, ankle, 0.72), getPointBetween(top, ankle, 0.94)], 0.19, INVENTOR.darkBrass);
}

function addLeg(shapes: ShapeBuilder, { hip, knee, foot, isWhole }: Leg): void {
  const { startShape, addBall, addCylinder, addMark } = shapes;
  const ankle = { x: foot[0], y: foot[1], z: ANKLE };
  addFoot(shapes, foot);

  startShape();
  addPole(shapes, [hip, knee], 0.19, INVENTOR.copper);

  for (const share of [0.3, 0.62]) {
    startShape();
    addPole(shapes, [getPointBetween(hip, knee, share), getPointBetween(hip, knee, share + 0.1)], 0.22, INVENTOR.brass);
  }

  if (isWhole) {
    addShin(shapes, knee, ankle);

    // The rod that pulls the leg up
    const rodTop = { ...getPointBetween(hip, knee, 0.45), z: hip.z + 1 };
    const rodBottom = getPointBetween(knee, ankle, 0.5);
    startShape();
    addPole(shapes, [rodTop, rodBottom], 0.045, INVENTOR.steel);
    startShape();
    addPole(shapes, [rodTop, getPointBetween(rodTop, rodBottom, 0.5)], 0.08, INVENTOR.darkIron);
  } else {
    // The lower half stands ready under the knee, with a socket on top and wires that hang out of the knee
    addShin(shapes, { ...getPointBetween(knee, ankle, 0.62), z: STUMP_TOP }, ankle);
    const stump = getPointBetween(knee, ankle, 0.62);
    startShape();
    addCylinder(stump.x, stump.y, 0.2, STUMP_TOP - 1, STUMP_TOP + 3, INVENTOR.steel);
    startShape();
    addCylinder(stump.x, stump.y, 0.12, STUMP_TOP + 3, STUMP_TOP + 4, INVENTOR.darkIron);

    for (const [offset, length, colour] of [
      [-0.09, 11, INVENTOR.red],
      [0.02, 8, INVENTOR.teal],
      [0.1, 13, INVENTOR.paleBrass],
    ] as const) {
      startShape();
      addCylinder(knee.x + offset, knee.y - offset, 0.035, knee.z - 5 - length, knee.z - 3, colour);
    }

    startShape();
    addBall({ ...knee, z: knee.z - 5 }, { x: 0.16, y: 0.16, z: 2 }, INVENTOR.darkIron);
    addMark({ ...knee, z: knee.z - 5 }, 2, 1, INVENTOR.steel);
  }

  addKnee(shapes, knee);
  startShape();
  addBall(hip, { x: 0.22, y: 0.22, z: 4.4 }, INVENTOR.darkIron);
}

/** What holds up the corner whose leg isn't whole: two crates, a block and a jack. */
function addProps(shapes: ShapeBuilder): void {
  const { startShape, addBox, addCylinder } = shapes;
  addCrate(shapes, { x: 2.84, y: 2.84, z: 0 }, { halfWidth: 0.42, height: 20, colour: WOOD });
  addCrate(shapes, { x: 2.9, y: 2.8, z: 20 }, { halfWidth: 0.33, height: 16, colour: '#dba765' });
  startShape();
  addBox(2.72, 2.62, 36, 3.08, 2.98, 39, INVENTOR.iron, { chamfer: 0.04 });
  startShape();
  addCylinder(2.9, 2.8, 0.09, 39, FLOOR - 5, INVENTOR.steel);
  startShape();
  addCylinder(2.9, 2.8, 0.15, FLOOR - 6, FLOOR - 4, INVENTOR.red);

  // A pot of paint and a brush, left on the ground
  startShape();
  addCylinder(3.62, 2.6, 0.13, 0, 6, INVENTOR.steel);
  startShape();
  addCylinder(3.62, 2.6, 0.11, 6, 6.6, ROOF);
}

function addLadder(shapes: ShapeBuilder): void {
  const { startShape, addBox } = shapes;
  const foot = { x: 3.94, y: MIDDLE, z: 0 };
  const top = { x: DECK.maxX + 0.04, y: MIDDLE, z: FLOOR + 5 };
  startShape();

  for (const side of [-0.2, 0.2]) {
    addRope(shapes, { ...foot, y: MIDDLE + side }, { ...top, y: MIDDLE + side }, 0.07, '#dba765');
  }

  for (let i = 1; i < 9; i++) {
    const { x, z } = getPointBetween(foot, top, i / 9.5);
    addBox(x - 0.03, MIDDLE - 0.2, z, x + 0.03, MIDDLE + 0.2, z + 1.6, WOOD);
  }
}

/** The machine under the floor: a boiler with a fire in it, cogs that turn the legs, and pipes. */
function addEngine(shapes: ShapeBuilder): void {
  const { startShape, addBox, addCylinder, addMark, turnParts } = shapes;
  startShape();
  addBox(1.25, 1.2, 28, 2.6, 2.75, FLOOR - 4, INVENTOR.iron, { chamfer: 0.14, taper: -0.08 });
  startShape();
  addBox(1.4, 1.35, 24, 2.45, 2.6, 28, INVENTOR.darkIron, { chamfer: 0.12 });

  // The little door of the fire
  startShape();
  addBox(2.66, 1.76, 31, 2.71, 2.24, 42, INVENTOR.darkBrass);
  addBox(2.71, 1.82, 33, 2.73, 2.18, 40, FIRE, { isGlowing: true });

  for (const y of [1.91, 2, 2.09]) {
    addMark({ x: 2.73, y, z: 36.5 }, 1, 7, INVENTOR.darkIron);
  }

  addCog(
    shapes,
    { x: 2.72, y: 1.38, z: 36 },
    { radius: 0.3, thickness: 0.12, toothCount: 8, colour: INVENTOR.brass, angle: 10 },
  );

  // Cogs on the sides, which look that way
  for (const [y, twist] of [
    [2.82, 90],
    [1.14, -90],
  ]) {
    const large = { x: 1.9, y, z: 36 };
    const small = { x: 1.34, y, z: 32 };
    turnParts(large, { twist }, () =>
      addCog(shapes, large, { radius: 0.34, thickness: 0.12, toothCount: 9, colour: INVENTOR.copper }),
    );
    turnParts(small, { twist }, () =>
      addCog(shapes, small, { radius: 0.2, thickness: 0.1, toothCount: 6, colour: INVENTOR.paleBrass, angle: 20 }),
    );
  }

  // A tank at the back
  startShape();
  addCylinder(1.02, 2, 0.34, 26, 44, INVENTOR.teal, { bevel: 0.05 });

  for (const z of [29, 39]) {
    startShape();
    addCylinder(1.02, 2, 0.36, z, z + 2, INVENTOR.brass);
  }
}

/** The floor, which sticks out at the front as a porch with a fence. */
function addDeck({ startShape, addBox }: ShapeBuilder): void {
  startShape();
  addBox(DECK.minX, DECK.minY, FLOOR - 4, DECK.maxX, DECK.maxY, FLOOR, DARK_WOOD, { bevel: 0.03 });
  startShape();
  addBox(DECK.minX - 0.03, DECK.minY - 0.03, FLOOR - 3, DECK.maxX + 0.03, DECK.maxY + 0.03, FLOOR - 1, INVENTOR.brass);

  const railX = DECK.maxX - 0.08;
  const posts = [DECK.minY + 0.03, MIDDLE - 0.36, MIDDLE + 0.3, DECK.maxY - 0.09];
  startShape();

  for (const y of posts) {
    addBox(railX, y, FLOOR, railX + 0.06, y + 0.06, FLOOR + 12, INVENTOR.teal);
  }

  for (const [start, end] of [
    [posts[0], posts[1]],
    [posts[2], posts[3]],
  ]) {
    addBox(railX - 0.01, start, FLOOR + 10, railX + 0.07, end + 0.06, FLOOR + 12, INVENTOR.teal);
    addBox(railX + 0.01, start, FLOOR + 4, railX + 0.05, end + 0.06, FLOOR + 6, INVENTOR.teal);
  }

  for (const y of [posts[0], posts[3]]) {
    addBox(WALLS.maxX, y, FLOOR + 10, railX, y + 0.06, FLOOR + 12, INVENTOR.teal);
    addBox(WALLS.maxX, y + 0.01, FLOOR + 4, railX, y + 0.05, FLOOR + 6, INVENTOR.teal);
  }
}

/** The walls, with a part at the back of each side that has no paint yet. */
function addHouse(shapes: ShapeBuilder, isLit: boolean): void {
  const { startShape, addBox, addCylinder, addMark, turnParts } = shapes;
  const { minX, minY, maxX, maxY } = WALLS;
  startShape();
  addBox(minX, minY, FLOOR, maxX, maxY, WALL_TOP, INVENTOR.cream);

  // Boards without paint yet, in steps like the strokes of a brush
  for (const [reach, top] of [
    [0.7, FLOOR + 9],
    [0.48, FLOOR + 18],
    [0.24, FLOOR + 27],
  ]) {
    startShape();
    addBox(minX - 0.02, minY - 0.02, FLOOR, minX + reach, maxY + 0.02, top, WOOD);
  }

  for (const y of [minY - 0.02, maxY + 0.02]) {
    addMark({ x: minX + 0.12, y, z: FLOOR + 13 }, 1, 24, shadeColour(WOOD, -0.22));
    addMark({ x: minX + 0.36, y, z: FLOOR + 9 }, 1, 16, shadeColour(WOOD, -0.22));
  }

  for (const y of [1.3, 1.65, 2.35, 2.7]) {
    addMark({ x: minX - 0.02, y, z: FLOOR + 13 }, 1, 24, shadeColour(WOOD, -0.22));
  }

  // A window at the back, as round as the one under the ridge
  startShape();
  addBox(minX - 0.04, MIDDLE - 0.3, FLOOR + 14, minX, MIDDLE + 0.3, FLOOR + 31, INVENTOR.brass);
  startShape();
  addBox(minX - 0.06, MIDDLE - 0.2, FLOOR + 16, minX - 0.04, MIDDLE + 0.2, FLOOR + 28, isLit ? '#ffe08a' : '#8fcbe8', {
    isGlowing: isLit,
  });

  // The door, with a round window
  startShape();
  addPanel(
    shapes,
    WALLS,
    { face: 'front', start: MIDDLE - 0.36, end: MIDDLE + 0.36, bottom: FLOOR, top: FLOOR + 32, depth: 0.04 },
    INVENTOR.darkBrass,
  );
  startShape();
  addPanel(
    shapes,
    WALLS,
    { face: 'front', start: MIDDLE - 0.29, end: MIDDLE + 0.29, bottom: FLOOR, top: FLOOR + 30, depth: 0.07 },
    INVENTOR.red,
  );
  addMark({ x: maxX + 0.07, y: MIDDLE + 0.19, z: FLOOR + 13 }, 2, 2, INVENTOR.paleBrass);
  addMark({ x: maxX + 0.07, y: MIDDLE, z: FLOOR + 22 }, 4, 4, isLit ? '#ffe08a' : '#8fcbe8');
  addMark({ x: maxX + 0.07, y: MIDDLE, z: FLOOR + 22 }, 2, 6, isLit ? '#ffe08a' : '#8fcbe8');
  addLantern(shapes, WALLS, MIDDLE - 0.56, FLOOR + 22, isLit);

  const frontWindow = { face: 'front', middle: 2.66, bottom: FLOOR + 13, width: 0.4, height: 15 } as const;
  const sideWindow = { face: 'right', middle: 2.15, bottom: FLOOR + 13, width: 0.8, height: 17 } as const;
  const farWindow = { face: 'left', middle: 2.15, bottom: FLOOR + 13, width: 0.8, height: 17 } as const;
  addWindow(shapes, WALLS, frontWindow, isLit);
  addWindow(shapes, WALLS, { ...frontWindow, middle: 1.34 }, isLit);
  addWindow(shapes, WALLS, sideWindow, isLit);
  addShutters(shapes, WALLS, sideWindow, INVENTOR.teal);
  addWindow(shapes, WALLS, farWindow, isLit);
  addShutters(shapes, WALLS, farWindow, INVENTOR.teal);

  // A round window under the ridge
  const porthole = { x: maxX, y: MIDDLE, z: WALL_TOP + 7 };
  turnParts(porthole, { forward: -90 }, () => {
    startShape();
    addCylinder(porthole.x, porthole.y, 0.2, porthole.z, porthole.z + 1.4, INVENTOR.brass);
    startShape();
    addCylinder(porthole.x, porthole.y, 0.13, porthole.z + 1.4, porthole.z + 1.8, isLit ? '#ffe08a' : '#8fcbe8', {
      isGlowing: isLit,
    });
  });
}

/** A pipe of a stove that goes up in bends, with a hat on it. */
function addStovePipe(shapes: ShapeBuilder): void {
  const { startShape, addCylinder } = shapes;
  const bottom = WALL_TOP + 8;
  addPipe(
    shapes,
    [
      { x: 1.5, y: 1.45, z: bottom },
      { x: 1.5, y: 1.45, z: bottom + 20 },
      { x: 1.38, y: 1.2, z: bottom + 30 },
      { x: 1.38, y: 1.2, z: bottom + 44 },
    ],
    0.13,
    INVENTOR.copper,
  );
  startShape();
  addCylinder(1.5, 1.45, 0.2, bottom + 2, bottom + 6, INVENTOR.darkBrass);
  startShape();
  addCylinder(1.38, 1.2, 0.27, bottom + 44, bottom + 50, INVENTOR.darkIron, { taper: 0.22 });
}

export default {
  name: 'Walking house',
  category: 'scenery',
  isBuilding: true,
  width: 4,
  depth: 4,
  height: 150,
  getVariant: getNightVariant,
  getLight: (_furniture, { isDark }) =>
    isDark ? { z: 64, position: [3.3, 2], radius: 88, colour: '#ffd98a', intensity: 0.75 } : null,
  build(shapes, variant) {
    const isLit = variant === 1;
    LEGS.forEach((leg) => addLeg(shapes, leg));
    addEngine(shapes);
    addProps(shapes);
    addDeck(shapes);
    addHouse(shapes, isLit);
    addGableRoof(shapes, WALLS, WALL_TOP, ROOF_HEIGHT, { roof: ROOF, wall: INVENTOR.cream, trim: INVENTOR.brass });
    addStovePipe(shapes);
    addLadder(shapes);

    // A pipe from the gutter to the boiler, past a dial
    const drop: Point3D[] = [
      { x: 1.3, y: WALLS.maxY + 0.1, z: WALL_TOP - 4 },
      { x: 1.3, y: WALLS.maxY + 0.1, z: FLOOR + 8 },
      { x: 1.62, y: WALLS.maxY + 0.1, z: FLOOR + 8 },
      { x: 1.62, y: WALLS.maxY + 0.1, z: FLOOR - 10 },
    ];
    addPipe(shapes, drop, 0.06, INVENTOR.steel);
    addGauge(shapes, { x: WALLS.maxX + 0.04, y: 2.66, z: FLOOR + 6 }, 0.12, 0.7);
  },
} satisfies SolidDefinition;
