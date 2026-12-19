import { addFlipper, getPointOnBall } from '../../avatar/turtle';
import { shadeColour } from '../../drawing/colour';
import type { BallForm, FloorLimits } from '../../drawing/solids';
import { TILE_LENGTH } from '../../config';
import type { Point3D, Vector } from '../../types';
import type { ShapeBuilder, SolidDefinition } from '../definition';

const SKIN = '#7cbf6b';
const BELLY = '#f3e2b3';
const SHELL = '#3f9c8c';
const SEAM = shadeColour(SHELL, -0.14);
const DARK = '#2a2740';
const WHITE = '#fffdf6';
const CHEEK = '#f7a8c4';
const STARFISH = '#f58f7c';

const SOFT: BallForm = { squareness: 2.4 };
const DOME: BallForm = { squareness: 2.2 };

/** The middle of her shell, at the height where it is widest. */
const SHELL_CENTRE: Point3D = { x: 0.74, y: 1, z: 6 };
const SHELL_RADII: Point3D = { x: 0.6, y: 0.56, z: 13.5 };
const RIM_RADII: Point3D = { x: 0.68, y: 0.64, z: 2.6 };
const RIM_PLATE_COUNT = 18;

/**
 * The plates on her shell: where the middle of each is, and half its size, as parts of the shell. The first four are
 * along her spine.
 */
const PLATES = [
  { x: 0.66, y: 0, halfX: 0.15, halfY: 0.22 },
  { x: 0.23, y: 0, halfX: 0.2, halfY: 0.27 },
  { x: -0.23, y: 0, halfX: 0.2, halfY: 0.27 },
  { x: -0.66, y: 0, halfX: 0.15, halfY: 0.22 },
  ...[-1, 1].flatMap((side) => [
    { x: 0.46, y: side * 0.6, halfX: 0.2, halfY: 0.25 },
    { x: 0, y: side * 0.66, halfX: 0.2, halfY: 0.3 },
    { x: -0.46, y: side * 0.6, halfX: 0.2, halfY: 0.25 },
  ]),
];

/** How much smaller the light middle of a plate is than the plate. */
const PLATE_MIDDLE = 0.55;

/** The arms of the starfish on her shell, in tiles from its middle: how far the tips are, and the dips in between. */
const STARFISH_REACH = 0.2;
const STARFISH_DIP = 0.055;

const NECK_STEPS = 4;

/** How far her smile goes around her beak on both sides, in degrees. */
const MOUTH_REACH = 96;
const BEAK_RADII: Point3D = { x: 0.18, y: 0.19, z: 4.6 };
const HEAD_RADII: Point3D = { x: 0.24, y: 0.25, z: 7.6 };

/** The darker spots on top of her head, compared to its middle. */
const HEAD_SPOTS = [
  [-0.04, 0.09, 7.6],
  [0.05, -0.08, 7.6],
  [-0.12, -0.11, 7],
  [0.11, 0.03, 7.2],
];

/** How she moves: slowly, with her eyes closed now and then. One front flipper pats the sand. */
const FRAMES = [
  { headLift: 0, isBlinking: false, pat: 0 },
  { headLift: 0, isBlinking: false, pat: 0 },
  { headLift: 1, isBlinking: false, pat: 0 },
  { headLift: 2, isBlinking: false, pat: 8 },
  { headLift: 2, isBlinking: true, pat: 0 },
  { headLift: 2, isBlinking: false, pat: 8 },
  { headLift: 1, isBlinking: false, pat: 0 },
  { headLift: 0, isBlinking: true, pat: 0 },
];

function getPlateLimits(plate: (typeof PLATES)[number], size: number): FloorLimits {
  return {
    minX: SHELL_CENTRE.x + (plate.x - plate.halfX * size) * SHELL_RADII.x,
    maxX: SHELL_CENTRE.x + (plate.x + plate.halfX * size) * SHELL_RADII.x,
    minY: SHELL_CENTRE.y + (plate.y - plate.halfY * size) * SHELL_RADII.y,
    maxY: SHELL_CENTRE.y + (plate.y + plate.halfY * size) * SHELL_RADII.y,
  };
}

function swell(radii: Point3D, amount: number): Point3D {
  return { x: radii.x * amount, y: radii.y * amount, z: radii.z * amount };
}

/** How high the shell is above a point on the floor, in pixels. */
function getShellHeight(x: number, y: number): number {
  const { squareness } = DOME;
  const distance =
    Math.abs((x - SHELL_CENTRE.x) / SHELL_RADII.x) ** squareness +
    Math.abs((y - SHELL_CENTRE.y) / SHELL_RADII.y) ** squareness;

  return SHELL_CENTRE.z + SHELL_RADII.z * Math.max(0, 1 - distance) ** (1 / squareness);
}

/** Adds her belly, a rim of small plates, and a dome with large plates that have a light middle. */
function addShell({ startShape, addBall, addMark }: ShapeBuilder): void {
  const { z } = SHELL_CENTRE;
  startShape();
  addBall({ ...SHELL_CENTRE, z: z - 1 }, { x: 0.58, y: 0.54, z: 4.5 }, BELLY, { minZ: 0 });

  startShape();
  addBall(SHELL_CENTRE, RIM_RADII, shadeColour(SHELL, 0.14), {}, SOFT);

  for (let i = 0; i < RIM_PLATE_COUNT; i++) {
    const seam = getPointOnBall(SHELL_CENTRE, RIM_RADII, SOFT, ((i + 0.5) / RIM_PLATE_COUNT) * 360, z);
    addMark(seam, 1, 3, shadeColour(SHELL, -0.32));
  }

  startShape();
  addBall(SHELL_CENTRE, SHELL_RADII, SEAM, { minZ: z }, DOME);

  PLATES.forEach((plate, i) => {
    const colour = shadeColour(SHELL, i < 4 ? 0.08 : 0);
    startShape();
    addBall(
      SHELL_CENTRE,
      swell(SHELL_RADII, 1.03),
      colour,
      { minZ: z + 1, getLimits: () => getPlateLimits(plate, 1) },
      DOME,
    );
    addBall(
      SHELL_CENTRE,
      swell(SHELL_RADII, 1.04),
      shadeColour(colour, 0.12),
      {
        minZ: z + 2,
        getLimits: () => getPlateLimits(plate, PLATE_MIDDLE),
      },
      DOME,
    );
  });
}

/** How steep something is in degrees, from how many pixels it rises over a part of a tile. */
function getSlope(rise: number, run: number): number {
  return (Math.atan(rise / TILE_LENGTH / run) * 180) / Math.PI;
}

/** Adds a starfish that has made itself at home on her shell. It lies flat against it. */
function addStarfish({ startShape, addPrism, addMark, turnParts }: ShapeBuilder, x: number, y: number): void {
  const z = getShellHeight(x, y) - 0.5;
  const reach = STARFISH_REACH;

  const getCorner = (step: number, distance: number): Vector => {
    const angle = (step / 10) * Math.PI * 2 + 0.3;

    return [x + Math.cos(angle) * distance, y + Math.sin(angle) * distance];
  };

  const turn = {
    forward: getSlope(getShellHeight(x + reach, y) - getShellHeight(x - reach, y), reach * 2),
    sideways: getSlope(getShellHeight(x, y + reach) - getShellHeight(x, y - reach), reach * 2),
  };
  startShape();
  turnParts({ x, y, z }, turn, () => {
    for (let arm = 0; arm < 5; arm++) {
      const outline: Vector[] = [
        [x, y],
        getCorner(arm * 2 - 1, STARFISH_DIP),
        getCorner(arm * 2, reach),
        getCorner(arm * 2 + 1, STARFISH_DIP),
      ];
      addPrism(outline, outline, z, z + 1.6, STARFISH);
    }

    addMark({ x, y, z: z + 1.6 }, 2, 2, shadeColour(STARFISH, 0.35));
  });
}

function addEye({ addMark }: ShapeBuilder, eye: Point3D, isBlinking: boolean): void {
  if (isBlinking) {
    // A closed eye curves up at both ends, like a smile
    addMark(eye, 2, 1, DARK, [-1, 1]);
    addMark(eye, 1, 1, DARK, [-2, 0]);
    addMark(eye, 1, 1, DARK, [1, 0]);
    addMark(eye, 1, 1, DARK, [-3, -1]);
    addMark(eye, 1, 1, DARK, [2, -1]);

    return;
  }

  addMark(eye, 3, 4, DARK, [-1, -2]);
  addMark(eye, 1, 1, WHITE, [-1, -1]);

  // A heavy eyelid makes her look calm
  addMark(eye, 5, 1, shadeColour(SKIN, -0.34), [-2, -3]);
}

/** Adds a wrinkled neck and a round head with a blunt beak, kind eyes and a smile. */
function addHead(shapes: ShapeBuilder, headLift: number, isBlinking: boolean): void {
  const { startShape, addBall, addMark } = shapes;
  const { x, y } = SHELL_CENTRE;
  const head = { x: x + 0.84, y, z: 13 + headLift };
  const beak = { x: head.x + 0.19, y, z: head.z - 2.5 };
  const fold = shadeColour(SKIN, -0.2);
  const line = shadeColour(SKIN, -0.62);

  startShape();

  for (let step = 0; step <= NECK_STEPS; step++) {
    const amount = step / NECK_STEPS;
    const centre = { x: x + 0.45 + amount * 0.27, y, z: 7 + amount * (4 + headLift) };
    addBall(centre, { x: 0.2, y: 0.21 - amount * 0.02, z: 5.5 }, SKIN, { minZ: 0 });

    if (step % 2) {
      for (const side of [-1, 1]) {
        addMark({ x: centre.x, y: y + side * 0.2, z: centre.z }, 1, 4, fold);
      }
    }
  }

  startShape();
  addBall(head, HEAD_RADII, SKIN, {}, SOFT);
  addBall(beak, BEAK_RADII, SKIN, {}, SOFT);

  for (const side of [-1, 1]) {
    addEye(shapes, getPointOnBall(head, HEAD_RADII, SOFT, side * 54, head.z + 2), isBlinking);
    addMark(getPointOnBall(head, HEAD_RADII, SOFT, side * 72, head.z - 2.5), 3, 1, CHEEK);
    addMark(getPointOnBall(beak, BEAK_RADII, SOFT, side * 16, beak.z + 2.5), 1, 1, line);
  }

  for (let angle = -MOUTH_REACH; angle <= MOUTH_REACH; angle += 8) {
    // The corners of her mouth go up
    const height = beak.z + Math.max(0, Math.abs(angle) - MOUTH_REACH + 16) / 8;
    addMark(getPointOnBall(beak, BEAK_RADII, SOFT, angle, height), 1, 1, line);
  }

  for (const [spotX, spotY, spotZ] of HEAD_SPOTS) {
    addMark({ x: head.x + spotX, y: y + spotY, z: head.z + spotZ }, 2, 1, fold);
  }
}

function addLimbs(shapes: ShapeBuilder, pat: number): void {
  const { startShape, addPrism } = shapes;
  const { x, y } = SHELL_CENTRE;

  for (const side of [-1, 1]) {
    addFlipper(shapes, {
      shoulder: { x: x + 0.36, y: y + side * 0.4, z: 0 },
      side,
      length: 0.6,
      width: 0.34,
      thickness: 2.8,
      sweep: 30 - (side > 0 ? pat : 0),
      lift: side > 0 ? pat : 0,
      colour: SKIN,
      spots: [
        [0.3, 0.1],
        [0.48, -0.12],
        [0.66, 0.06],
      ],
    });
    addFlipper(shapes, {
      shoulder: { x: x - 0.42, y: y + side * 0.36, z: 0 },
      side,
      length: 0.36,
      width: 0.26,
      thickness: 2.4,
      sweep: 58,
      lift: 0,
      colour: SKIN,
      spots: [
        [0.4, 0.08],
        [0.62, -0.06],
      ],
    });
  }

  const tail: Vector[] = [
    [x - 0.6, y - 0.09],
    [x - 0.6, y + 0.09],
    [x - 0.74, y],
  ];
  startShape();
  addPrism(tail, tail, 1, 4, SKIN);
}

export default {
  name: 'Big turtle',
  category: 'scenery',
  width: 2,
  depth: 2,
  isAlive: true,
  frameCount: FRAMES.length,
  framesPerSecond: 1.4,
  build(shapes, _state, frame) {
    const { headLift, isBlinking, pat } = FRAMES[frame];
    addLimbs(shapes, pat);
    addShell(shapes);
    addStarfish(shapes, SHELL_CENTRE.x + 0.02, SHELL_CENTRE.y + 0.3);
    addHead(shapes, headLift, isBlinking);
  },
} satisfies SolidDefinition;
