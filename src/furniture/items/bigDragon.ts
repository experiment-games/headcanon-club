import { shadeColour } from '../../drawing/colour';
import type { Point3D, Vector } from '../../types';
import type { ShapeBuilder, SolidDefinition } from '../definition';

const SCALES = '#3f9c8c';
const BELLY = '#f3e2b3';
const WING = '#b79be8';
const WING_BONE = '#7a5cc0';
const HORN = '#fff3d9';
const DARK = '#2a2740';

const SOFT = { squareness: 2.4 };

/** How much higher her back is, per frame, because she breathes. */
const BREATHS = [0, 1, 2, 1];

/** A point along something long and round, and how thick it is there in tiles. */
interface Bend extends Point3D {
  size: number;
}

const BALLS_PER_BEND = 4;

/** From her shoulders down to her head, which lies on the floor. */
const NECK: Bend[] = [
  { x: 1.4, y: 1.3, z: 17, size: 0.56 },
  { x: 1.75, y: 1.08, z: 13, size: 0.48 },
  { x: 2.1, y: 1, z: 9, size: 0.42 },
];

/** From her hips around to her front paws. */
const TAIL: Bend[] = [
  { x: 1.15, y: 3.3, z: 9, size: 0.56 },
  { x: 1.7, y: 3.58, z: 7, size: 0.42 },
  { x: 2.25, y: 3.5, z: 6, size: 0.34 },
  { x: 2.62, y: 3.18, z: 5, size: 0.27 },
  { x: 2.74, y: 2.78, z: 4, size: 0.21 },
  { x: 2.72, y: 2.42, z: 3, size: 0.15 },
  { x: 2.66, y: 2.12, z: 2, size: 0.08 },
];

/** The plates on her belly, from her chest to her hips: where each is along her body, and how far it sticks out. */
const BELLY_PLATES: Vector[] = [
  [1.55, 0.6],
  [1.95, 0.72],
  [2.35, 0.72],
  [2.75, 0.6],
];

/** The spikes along her spine, from her neck to her tail: x, y, the height where each starts, and its size. */
const SPIKES = [
  [1.72, 1.1, 22, 5],
  [1.38, 1.3, 28, 6],
  [1.14, 1.7, 30, 7],
  [1.1, 2.2, 31, 7],
  [1.1, 2.7, 29, 7],
  [1.14, 3.15, 23, 6],
  [1.4, 3.5, 15, 5],
];

/**
 * A wing lies flat before it is tilted: every point is how far it is along her body towards her tail, and how far
 * down her side, in tiles from the shoulder.
 */
const WING_WRIST: Vector = [0.15, -0.3];
const WING_ELBOW: Vector = [0.05, 0.15];
const FINGER_TIPS: Vector[] = [
  [1.95, -0.2],
  [1.8, 0.6],
  [1.2, 1.1],
  [0.3, 1.05],
];

/** How far the edge between two fingers is pulled towards the wrist, which gives the wing its scallops. */
const SCALLOP = 0.24;
const BONE_WIDTH = 0.05;

interface WingPlace {
  shoulder: Point3D;
  /** 1 for the side that she lies on with her belly, -1 for the other. */
  side: number;
  /** How far the wing hangs down, in degrees from level. A wing that stands up has a negative slope. */
  slope: number;
  /** Compared to the measures above. */
  size: number;
}

const HEAD: Point3D = { x: 2.25, y: 1, z: 9 };

/** Adds balls that flow into each other, as one shape. */
function addBends({ startShape, addBall }: ShapeBuilder, bends: Bend[], colour: string): void {
  startShape();

  for (let i = 0; i < bends.length - 1; i++) {
    for (let step = 0; step <= BALLS_PER_BEND; step++) {
      const amount = step / BALLS_PER_BEND;
      const mix = (key: keyof Bend) => bends[i][key] + (bends[i + 1][key] - bends[i][key]) * amount;
      const size = mix('size');
      addBall({ x: mix('x'), y: mix('y'), z: mix('z') }, { x: size, y: size, z: size * 18 }, colour, { minZ: 0 });
    }
  }
}

/** Adds a bone that gets thinner towards its end. It sticks out above the skin of the wing. */
function addBone(
  { addPrism }: ShapeBuilder,
  toFloor: (point: Vector) => Vector,
  [startAlong, startDown]: Vector,
  [endAlong, endDown]: Vector,
  height: number,
): void {
  const length = Math.hypot(endAlong - startAlong, endDown - startDown);
  const acrossAlong = (-(endDown - startDown) / length) * BONE_WIDTH;
  const acrossDown = ((endAlong - startAlong) / length) * BONE_WIDTH;

  const outline = [
    [startAlong - acrossAlong, startDown - acrossDown],
    [startAlong + acrossAlong, startDown + acrossDown],
    [endAlong + acrossAlong / 3, endDown + acrossDown / 3],
    [endAlong - acrossAlong / 3, endDown - acrossDown / 3],
  ].map(([along, down]) => toFloor([along, down]));
  addPrism(outline, outline, height - 2, height + 2, WING_BONE);
}

/** Adds a half folded wing: an arm up to the wrist, and fingers from there with skin between them. */
function addWing(shapes: ShapeBuilder, { shoulder, side, slope, size }: WingPlace): void {
  const { startShape, addPrism, turnParts } = shapes;
  const toFloor = ([along, down]: Vector): Vector => [shoulder.x + side * down * size, shoulder.y + along * size];

  startShape();
  turnParts(shoulder, { forward: -side * slope }, () => {
    for (let i = 0; i < FINGER_TIPS.length - 1; i++) {
      const [tip, nextTip] = [FINGER_TIPS[i], FINGER_TIPS[i + 1]];
      const pull = (edge: number, wrist: number) => edge + (wrist - edge) * SCALLOP;

      const dip: Vector = [
        pull((tip[0] + nextTip[0]) / 2, WING_WRIST[0]),
        pull((tip[1] + nextTip[1]) / 2, WING_WRIST[1]),
      ];

      for (const [first, second] of [
        [tip, dip],
        [dip, nextTip],
      ]) {
        const skin = [WING_WRIST, first, second].map(toFloor);
        addPrism(skin, skin, shoulder.z - 1, shoulder.z + 1, shadeColour(WING, i % 2 ? 0.08 : 0));
      }
    }

    addBone(shapes, toFloor, WING_ELBOW, WING_WRIST, shoulder.z);

    for (const tip of FINGER_TIPS) {
      addBone(shapes, toFloor, WING_WRIST, tip, shoulder.z);
    }
  });
}

/** Adds a paw that lies on the floor and points to the front, with three claws. */
function addPaw({ startShape, addBall, addMark }: ShapeBuilder, x: number, y: number): void {
  startShape();
  addBall({ x, y, z: 3 }, { x: 0.36, y: 0.24, z: 5 }, shadeColour(SCALES, -0.06), { minZ: 0 }, SOFT);

  for (const side of [-1, 0, 1]) {
    addMark({ x: x + 0.34, y: y + side * 0.13, z: 2 }, 2, 2, HORN);
  }
}

function addEye({ addMark }: ShapeBuilder, eye: Point3D, isAwake: boolean): void {
  if (isAwake) {
    addMark(eye, 4, 4, '#fffdf6');
    addMark(eye, 2, 3, DARK);

    return;
  }

  // A closed eye curves up at both ends, like a smile
  addMark(eye, 5, 1, DARK);
  addMark(eye, 1, 1, DARK, [-3, -1]);
  addMark(eye, 1, 1, DARK, [3, -1]);
}

/** Her head lies on the floor, with her eyes closed until someone needs her. */
function addHead(shapes: ShapeBuilder, isAwake: boolean): void {
  const { startShape, addBall, addBox, addMark, turnParts } = shapes;
  const { x, y, z } = HEAD;

  for (const side of [-1, 1]) {
    const horn = { x: x - 0.16, y: y + side * 0.27, z: z + 7 };
    startShape();
    turnParts(horn, { forward: 30, sideways: -side * 24 }, () =>
      addBox(horn.x - 0.1, horn.y - 0.1, horn.z, horn.x + 0.1, horn.y + 0.1, horn.z + 13, HORN, { taper: 0.08 }),
    );
  }

  startShape();
  addBall(HEAD, { x: 0.5, y: 0.54, z: 11 }, shadeColour(SCALES, 0.06), { minZ: 0 }, SOFT);

  for (const side of [-1, 1]) {
    addEye(shapes, { x: x + 0.42, y: y + side * 0.27, z: z + 4 }, isAwake);
  }

  startShape();
  addBall({ x: x + 0.42, y, z: 5.5 }, { x: 0.36, y: 0.4, z: 6 }, shadeColour(SCALES, 0.22), { minZ: 0 }, SOFT);

  for (const side of [-1, 1]) {
    addMark({ x: x + 0.74, y: y + side * 0.13, z: 8 }, 2, 1, DARK);
  }
}

function addBody(shapes: ShapeBuilder, lift: number): void {
  const { startShape, addBall } = shapes;
  startShape();
  addBall({ x: 1.15, y: 2.2, z: 13 }, { x: 0.9, y: 1.3, z: 18 + lift }, SCALES, { minZ: 0 }, SOFT);

  for (const [y, reach] of BELLY_PLATES) {
    startShape();
    addBall({ x: 1.15 + reach, y, z: 5 }, { x: 0.42, y: 0.3, z: 8 }, BELLY, { minZ: 0 });
  }

  // Her hind leg, folded against her belly
  startShape();
  addBall({ x: 1.6, y: 3.05, z: 8 }, { x: 0.6, y: 0.48, z: 12 + lift / 2 }, shadeColour(SCALES, 0.07), { minZ: 0 });
  addPaw(shapes, 2.2, 2.95);
}

export default {
  name: 'Big dragon',
  category: 'scenery',
  width: 3,
  depth: 4,
  stateCount: 2,
  isAlive: true,
  useTile: [3, 1],
  frameCount: BREATHS.length,
  framesPerSecond: 1.6,
  getLight: ({ state }) => (state ? { z: 10, position: [3, 1], radius: 70, colour: '#ff9a3c', intensity: 0.9 } : null),
  build(shapes, state, frame) {
    const { startShape, addBox, addCylinder } = shapes;
    const lift = BREATHS[frame];
    const isAwake = state === 1;

    addWing(shapes, { shoulder: { x: 0.55, y: 1.4, z: 22 + lift }, side: -1, slope: -78, size: 1 });
    addBody(shapes, lift);
    addBends(shapes, TAIL, SCALES);
    addBends(shapes, NECK, SCALES);
    addWing(shapes, { shoulder: { x: 1.7, y: 1.35, z: 28 + lift }, side: 1, slope: 45, size: 1 });

    for (const [x, y, z, size] of SPIKES) {
      startShape();
      addBox(x - 0.1, y - 0.1, z + lift, x + 0.1, y + 0.1, z + lift + size, HORN, { taper: 0.085 });
    }

    addPaw(shapes, 2.4, 0.4);
    addPaw(shapes, 2.38, 1.62);
    addHead(shapes, isAwake);

    if (isAwake) {
      // Just enough fire for a mug of cocoa
      startShape();
      addCylinder(2.94, 1, 0.05, 4, 8 + lift, '#ffc94d', { taper: -0.06, isGlowing: true });
      startShape();
      addCylinder(2.94, 1, 0.12, 8 + lift, 13 + lift * 2, '#ff9a3c', { taper: 0.11, isGlowing: true });
    }
  },
} satisfies SolidDefinition;
