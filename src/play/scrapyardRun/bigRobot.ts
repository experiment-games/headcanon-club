import { TILE_LENGTH } from '../../config';
import { shadeColour } from '../../drawing/colour';
import { type BallForm, getBallWidth, type Sculptor } from '../../drawing/solids';
import type { Turn } from '../../drawing/turns';
import { addPole } from '../../furniture/beamShape';
import { INVENTOR, WAY_COLOURS } from '../../furniture/inventorShape';
import type { Point3D, Vector } from '../../types';
import { addLooseBolt, addTightBolt, reachOut } from './bolts';
import { addPuff, addStar, addStarRing } from './effects';
import { addEyeMarks, type Eye } from './robotEyes';

// The big robot at the end of a run: a round boiler on two short legs, with a furnace window in its belly, goggles on
// its dome and a chimney on its back. Its wires are crossed like those of the little ones.

export type BigPose = 'idle' | 'windUp' | 'stomp' | 'dizzy' | 'jolt' | 'happy';

export const BIG_FRAME_COUNTS: Record<BigPose, number> = {
  // It breathes in and out, while a puff of steam goes up
  idle: 4,
  // It stands on its toes with both arms high, and shakes
  windUp: 2,
  // The arms come down, and dust goes up
  stomp: 2,
  dizzy: 4,
  // A bolt is tightened: it squashes, springs up, and settles
  jolt: 3,
  // A jump: it crouches, leaps, throws its arms up and lands
  happy: 4,
};

export const MOST_BIG_LOOSE_BOLTS = 5;

export interface BigStance {
  pose: BigPose;
  frame: number;
  /**
   * From 0 to MOST_BIG_LOOSE_BOLTS. In the pose jolt, the bolt that was tightened is not counted any more, and
   * twinkles.
   */
  looseBolts: number;
  isBlinking: boolean;
}

interface Posture {
  lean: Turn;
  /** How high its feet are off the floor, in pixels. */
  jump: number;
  /** How much higher the boiler is above its feet than at rest, in pixels. Its legs get longer or shorter. */
  rise: number;
  /** How far the boiler sinks into itself, in pixels. It gets wider when it sinks, and thinner when it rises. */
  squash: number;
  /** How far each arm swings to the front, and is lifted to the side, in degrees. */
  arms: [Vector, Vector];
  /** How far each elbow bends, in degrees. */
  elbows: Vector;
  eye: Eye;
  pupil: Vector;
  /** The puffs above the chimney: how high each is above it, and its size, in pixels. */
  steam: Vector[];
  /** Which spark of the wires is lit: 0, 1, or 2 for both. */
  spark: number;
  /** How far the wires or the antenna lean to the back and to the side, in degrees. */
  trail: Vector;
  /** How far loose bolts are bent from where they stick out, in degrees. */
  boltWobble: number;
}

/** The sizes of the boiler, which depend on how far it is squashed. */
interface Boiler {
  bottom: number;
  top: number;
  /** In tiles, at its widest. */
  radius: number;
}

const MIDDLE = { x: 0.5, y: 0.5 };
const COPPER = INVENTOR.copper;
const DOME = INVENTOR.teal;
const MITT = INVENTOR.red;
const FIRE = '#ffb347';
const STEAM = '#f4f1ea';
const GLASS = '#bfefff';

const FOOT_HEIGHT = 5;
const BOILER_BOTTOM = 12;
const BOILER_TOP = 39;
const BOILER_RADIUS = 0.68;

/** A barrel: the middle part of a ball that is rather square. */
const BARREL: BallForm = { squareness: 3 };
const BARREL_STRETCH = 1.25;

const DOME_RADIUS = 0.5;
const DOME_HEIGHT = 15;
const DOME_FORM: BallForm = { squareness: 2.3 };
const GOGGLE_HEIGHT = 6;
const GOGGLE_RADIUS = 0.17;

const UPPER_ARM = 10;
const FOREARM = 8;
const BOLT_LENGTH = 0.26;

/** Where loose bolts stick out of the boiler: in degrees from the front, and how high from 0 to 1. */
const BOLT_SPOTS: Vector[] = [
  [-64, 0.3],
  [62, 0.7],
  [138, 0.32],
  [212, 0.68],
  [-118, 0.7],
];

const REST_ARMS: [Vector, Vector] = [
  [0, 16],
  [0, 16],
];

function getPosture({ pose, frame }: BigStance): Posture {
  const rest: Posture = {
    lean: {},
    jump: 0,
    rise: 0,
    squash: 0,
    arms: REST_ARMS,
    elbows: [18, 18],
    eye: 'look',
    pupil: [0, 0],
    steam: [],
    spark: frame % 2,
    trail: [0, 0],
    boltWobble: 0,
  };
  const both = (forward: number, lift: number): [Vector, Vector] => [
    [forward, lift],
    [forward, lift],
  ];

  switch (pose) {
    case 'idle':
      return {
        ...rest,
        squash: [0, 0.6, 1.2, 0.6][frame],
        arms: [
          [[-5, 2, 5, 2][frame], [16, 18, 20, 18][frame]],
          [[5, -2, -5, -2][frame], [16, 18, 20, 18][frame]],
        ],
        pupil: [
          [-1, 0],
          [0, 0],
          [1, 0],
          [0, 1],
        ][frame] as Vector,
        steam: [[2 + frame * 3.5, 3.4 - frame * 0.5]],
        trail: [0, [5, 0, -5, 0][frame]],
      };
    case 'windUp':
      return {
        ...rest,
        lean: { forward: 7, sideways: frame ? 2 : -2 },
        rise: 3,
        squash: frame ? -2.5 : -2,
        arms: both(-16, frame ? 162 : 154),
        elbows: frame ? [34, 22] : [22, 34],
        eye: 'glow',
        steam: [
          [2 + frame * 2, 4],
          [8 + frame * 2, 3.4],
          [14 + frame * 2, 2.4],
        ],
        spark: 2,
        trail: [-10, frame ? 8 : -8],
        boltWobble: frame ? 10 : -10,
      };
    case 'stomp':
      return {
        ...rest,
        lean: { forward: frame ? -9 : -12 },
        rise: frame ? -2.5 : -4,
        squash: frame ? 2.5 : 5,
        arms: both(frame ? 60 : 66, 14),
        elbows: [-8, -8],
        eye: 'squint',
        steam: [[3 + frame * 4, 2.6]],
        spark: 2,
        trail: [frame ? 12 : 26, 0],
      };
    case 'dizzy':
      return {
        ...rest,
        lean: { forward: [4, -4, -4, 4][frame], sideways: [5, 5, -5, -5][frame] },
        rise: -1,
        squash: 2,
        arms: [
          [[14, -6, -14, 6][frame], 22],
          [[6, 14, -6, -14][frame], 22],
        ],
        elbows: [8, 8],
        eye: 'swirl',
        steam: [
          [2 + frame * 2, 2.4],
          [8 + ((frame + 2) % 4) * 2, 2],
        ],
        trail: [0, [-34, -40, 34, 40][frame]],
        boltWobble: frame % 2 ? 12 : -12,
      };
    case 'jolt':
      return {
        ...rest,
        rise: [-3, 2, 0][frame],
        squash: [5, -3, 1][frame],
        arms: both(0, [78, 132, 30][frame]),
        elbows: [
          [50, 50],
          [10, 10],
          [18, 18],
        ][frame] as Vector,
        eye: (['squint', 'wide', 'look'] as const)[frame],
        steam: frame === 1 ? [[3, 4]] : [],
        spark: 2,
        trail: [[20, -18, 6][frame], 0],
      };
    case 'happy':
      return {
        ...rest,
        jump: [0, 4, 6, 0][frame],
        rise: [-3, 2, 0, -2][frame],
        squash: [3, -2.5, 0, 3][frame],
        arms: [
          [-10, [30, 140, 166, 64][frame]],
          [-10, [30, 150, 150, 64][frame]],
        ],
        elbows: [
          [30, 30],
          [10, 10],
          [-24, 40],
          [-40, -40],
        ][frame] as Vector,
        eye: 'happy',
        steam: [[3 + frame * 3, [2.4, 3.6, 3, 2.4][frame]]],
        trail: [[14, -16, 0, 18][frame], 0],
      };
  }
}

/** Half the width of the boiler at a height, in tiles. */
function getBoilerRadius({ bottom, top, radius }: Boiler, z: number): number {
  const middle = (bottom + top) / 2;

  return radius * getBallWidth(BARREL, (z - middle) / (((top - bottom) / 2) * BARREL_STRETCH));
}

/** A spot on the outside of the boiler: around it in degrees from the front, and how high from 0 to 1. */
function getBoilerPoint(boiler: Boiler, [degrees, height]: Vector, depth = 0): Point3D {
  const z = boiler.bottom + (boiler.top - boiler.bottom) * height;

  return reachOut({ ...MIDDLE, z }, degrees, getBoilerRadius(boiler, z) - depth);
}

function getDomeRadius(height: number): number {
  return DOME_RADIUS * getBallWidth(DOME_FORM, height / DOME_HEIGHT);
}

/** Adds a disc that faces the front, tipped back a little, from a depth in pixels behind its middle to one before it. */
function addFacingDisc(
  { addCylinder, turnParts }: Sculptor,
  centre: Point3D,
  radius: number,
  [back, front]: Vector,
  colour: string,
  isGlowing = false,
  tip = 0,
): void {
  turnParts(centre, { forward: tip - 90 }, () =>
    addCylinder(centre.x, centre.y, radius, centre.z + back, centre.z + front, colour, { isGlowing }),
  );
}

function addLegs({ startShape, addBox, addCylinder }: Sculptor, jump: number, hip: number): void {
  for (const side of [-1, 1]) {
    const y = MIDDLE.y + side * 0.34;
    startShape();
    addCylinder(MIDDLE.x, y, 0.13, jump + FOOT_HEIGHT - 1, hip, INVENTOR.steel);
    addCylinder(MIDDLE.x, y, 0.16, jump + FOOT_HEIGHT + 1.5, jump + FOOT_HEIGHT + 3.5, INVENTOR.brass);
    startShape();
    addBox(MIDDLE.x - 0.24, y - 0.2, jump, MIDDLE.x + 0.4, y + 0.2, jump + FOOT_HEIGHT, INVENTOR.darkIron, {
      chamfer: 0.08,
      bevel: 0.05,
    });
    addBox(MIDDLE.x + 0.2, y - 0.2, jump, MIDDLE.x + 0.405, y + 0.2, jump + FOOT_HEIGHT - 1.5, INVENTOR.iron, {
      chamfer: 0.08,
    });
  }
}

/** A band around the boiler, with rivets that can be seen from every side. */
function addBand({ addCylinder, addMark }: Sculptor, boiler: Boiler, z: number, height: number): void {
  const edges = [z - height / 2, z, z + height / 2];
  const radius = Math.max(...edges.map((edge) => getBoilerRadius(boiler, edge))) + 0.02;
  addCylinder(MIDDLE.x, MIDDLE.y, radius, z - height / 2, z + height / 2, INVENTOR.brass);

  for (let degrees = 22.5; degrees < 360; degrees += 45) {
    addMark(reachOut({ ...MIDDLE, z }, degrees, radius), 1, 1, INVENTOR.paleBrass);
  }
}

function addBoiler(sculptor: Sculptor, boiler: Boiler): void {
  const { startShape, addBall } = sculptor;
  const { bottom, top, radius } = boiler;
  const middle = (bottom + top) / 2;
  startShape();
  addBall(
    { ...MIDDLE, z: middle },
    { x: radius, y: radius, z: ((top - bottom) / 2) * BARREL_STRETCH },
    COPPER,
    { minZ: Math.round(bottom), maxZ: Math.round(top) },
    BARREL,
  );
  addBand(sculptor, boiler, bottom + 1.5, 3);
  addBand(sculptor, boiler, middle + 4.5, 2);
  addBand(sculptor, boiler, top - 1.5, 3);
}

/** A round door in the belly with a window, and the fire behind it. The fire is restless while the wires are crossed. */
function addFurnace(sculptor: Sculptor, boiler: Boiler, { frame, looseBolts }: BigStance): void {
  const { startShape, addMark } = sculptor;
  const centre = getBoilerPoint(boiler, [0, 0.42], 0.04);
  const face = { ...centre, x: centre.x + 2.6 / TILE_LENGTH };
  startShape();
  addFacingDisc(sculptor, centre, 0.27, [-1.5, 2], INVENTOR.darkBrass);
  startShape();
  addFacingDisc(sculptor, centre, 0.2, [2, 2.6], FIRE, true);

  // Flames, which lean to one side and then to the other
  const sway = looseBolts > 0 && frame % 2 ? 1 : -1;
  addMark(face, 3, 3, INVENTOR.lampOn, [-1, 0]);
  addMark(face, 1, 2, INVENTOR.lampOn, [sway, -2]);
  addMark(face, 1, 1, '#ffffff', [0, 1]);

  // A grate in front of the fire
  for (const offset of [-3, 3]) {
    addMark(face, 1, 9, INVENTOR.darkBrass, [offset, -4]);
  }

  // The hinge and the handle of the door
  startShape();
  sculptor.addBox(
    centre.x,
    centre.y - 0.33,
    centre.z - 1.5,
    centre.x + 0.1,
    centre.y - 0.24,
    centre.z + 1.5,
    INVENTOR.brass,
  );
  sculptor.addBox(
    centre.x,
    centre.y + 0.24,
    centre.z - 1,
    centre.x + 0.12,
    centre.y + 0.31,
    centre.z + 1,
    INVENTOR.paleBrass,
  );
}

/** The gauge on its chest, whose needle is in the red while the wires are crossed. */
function addGauge(sculptor: Sculptor, boiler: Boiler, { looseBolts, frame }: BigStance): void {
  const degrees = -38;
  const centre = getBoilerPoint(boiler, [degrees, 0.76], 0.02);
  const face = reachOut(centre, degrees, 2.2 / TILE_LENGTH);

  sculptor.turnParts(centre, { twist: degrees }, () => {
    sculptor.startShape();
    addFacingDisc(sculptor, centre, 0.15, [0, 1.6], INVENTOR.brass);
    sculptor.startShape();
    addFacingDisc(sculptor, centre, 0.11, [1.6, 2.2], INVENTOR.cream);
  });

  if (looseBolts > 0) {
    sculptor.addMark(face, 1, 2, INVENTOR.red, [frame % 2, -1]);
    sculptor.addMark(face, 1, 1, INVENTOR.red, [1, -1]);
  } else {
    sculptor.addMark(face, 1, 2, INVENTOR.teal, [0, -1]);
    sculptor.addMark(face, 1, 1, INVENTOR.teal, [-1, -1]);
  }
}

/** The dome on top, which is its head, with a strap for its goggles. */
function addDome({ startShape, addBall, addCylinder }: Sculptor, top: number): void {
  const { x, y } = MIDDLE;
  startShape();
  addBall(
    { x, y, z: top },
    { x: DOME_RADIUS, y: DOME_RADIUS, z: DOME_HEIGHT },
    DOME,
    { minZ: Math.round(top) },
    DOME_FORM,
  );
  addCylinder(x, y, DOME_RADIUS + 0.03, top - 1, top + 1.5, INVENTOR.brass);
  addCylinder(
    x,
    y,
    getDomeRadius(GOGGLE_HEIGHT) + 0.012,
    top + GOGGLE_HEIGHT - 1.5,
    top + GOGGLE_HEIGHT + 1.5,
    INVENTOR.darkIron,
  );
  startShape();
  addCylinder(x, y, 0.13, top + DOME_HEIGHT - 1, top + DOME_HEIGHT + 1, INVENTOR.brass, { bevel: 0.04 });
}

function addGoggles(sculptor: Sculptor, stance: BigStance, posture: Posture, top: number): void {
  const isGlowing = posture.eye === 'glow';
  const tip = 14;

  for (const side of [-1, 1]) {
    const centre = {
      x: MIDDLE.x + getDomeRadius(GOGGLE_HEIGHT) - 0.08,
      y: MIDDLE.y + side * 0.2,
      z: top + GOGGLE_HEIGHT,
    };
    sculptor.startShape();
    addFacingDisc(sculptor, centre, GOGGLE_RADIUS + 0.05, [-1, 2], INVENTOR.brass, false, tip);
    sculptor.startShape();
    addFacingDisc(sculptor, centre, GOGGLE_RADIUS, [2, 2.6], isGlowing ? INVENTOR.lampOn : GLASS, isGlowing, tip);
    addEyeMarks(
      sculptor,
      { x: centre.x + 2.5 / TILE_LENGTH, y: centre.y, z: centre.z + 0.6 },
      { eye: posture.eye, pupil: posture.pupil, frame: stance.frame, isBlinking: stance.isBlinking },
    );
  }
}

function addChimney(sculptor: Sculptor, steam: Vector[], top: number): void {
  const { startShape, addCylinder } = sculptor;
  const x = MIDDLE.x - 0.34;
  const y = MIDDLE.y + 0.2;
  const rim = top + 21;
  startShape();
  addCylinder(x, y, 0.11, top - 3, rim - 2, INVENTOR.darkIron);
  addCylinder(x, y, 0.13, top + 9, top + 10.5, INVENTOR.brass);
  addCylinder(x, y, 0.11, rim - 2, rim, INVENTOR.iron, { taper: -0.06 });

  steam.forEach(([height, size], i) =>
    addPuff(
      sculptor,
      { x: x - height * 0.012, y: y + (i % 2 ? -0.05 : 0.05), z: rim + height + size * 0.5 },
      size,
      STEAM,
    ),
  );
}

/** A mitt like that of an oven, with a thumb to the front. The point is its wrist. */
function addMitt(sculptor: Sculptor, wrist: Point3D): void {
  const { startShape, addBall } = sculptor;
  startShape();
  addPole(
    sculptor,
    [
      { ...wrist, z: wrist.z + 1.5 },
      { ...wrist, z: wrist.z - 1 },
    ],
    0.13,
    INVENTOR.brass,
  );
  startShape();
  addBall({ ...wrist, z: wrist.z - 5 }, { x: 0.2, y: 0.2, z: 4.6 }, MITT, {}, { squareness: 2.6 });
  addBall({ x: wrist.x + 0.17, y: wrist.y, z: wrist.z - 3.4 }, { x: 0.09, y: 0.09, z: 2 }, MITT);
}

function addArms(sculptor: Sculptor, boiler: Boiler, posture: Posture): void {
  const { startShape, addBall, turnParts } = sculptor;
  const height = boiler.bottom + (boiler.top - boiler.bottom) * 0.84;

  for (const [i, side] of [-1, 1].entries()) {
    const shoulder = { x: MIDDLE.x, y: MIDDLE.y + side * (getBoilerRadius(boiler, height) + 0.1), z: height };
    const elbow = { ...shoulder, z: shoulder.z - UPPER_ARM };
    const wrist = { ...elbow, z: elbow.z - FOREARM };
    const [forward, lift] = posture.arms[i];

    turnParts(shoulder, { forward, sideways: side * lift }, () => {
      startShape();
      addPole(sculptor, [shoulder, elbow], 0.085, INVENTOR.steel);

      turnParts(elbow, { forward: posture.elbows[i] }, () => {
        startShape();
        addPole(sculptor, [elbow, wrist], 0.08, INVENTOR.steel);
        addMitt(sculptor, wrist);
      });

      startShape();
      addBall(elbow, { x: 0.11, y: 0.11, z: 2.2 }, INVENTOR.brass);
    });

    startShape();
    addBall(shoulder, { x: 0.17, y: 0.17, z: 3.4 }, INVENTOR.brass);
  }
}

function addBolts(sculptor: Sculptor, boiler: Boiler, { looseBolts }: BigStance, wobble: number): void {
  BOLT_SPOTS.forEach((spot, i) => {
    const root = getBoilerPoint(boiler, spot, 0.03);

    if (i >= looseBolts) {
      addTightBolt(sculptor, root, spot[0], BOLT_LENGTH);

      return;
    }

    addLooseBolt(sculptor, root, {
      degrees: spot[0] + (i % 2 ? -22 : 22) + wobble,
      rise: 3 + (i % 2) * 1.5 + wobble / 6,
      length: BOLT_LENGTH,
    });
  });
}

/** Big loops of wire out of the top of the dome that cross each other, with a spark at their ends. */
function addTangledWires(sculptor: Sculptor, root: Point3D, spark: number): void {
  const { startShape, addBall } = sculptor;

  WAY_COLOURS.forEach((colour, i) => {
    const side = i ? 1 : -1;
    const reach = i ? 0.85 : 1;
    const path: Point3D[] = [
      { x: root.x, y: root.y + side * 0.12, z: root.z },
      { x: root.x - 0.08, y: root.y + side * 0.46 * reach, z: root.z + 6 * reach },
      { x: root.x + side * 0.08, y: root.y - side * 0.12, z: root.z + 9 * reach },
      { x: root.x - 0.06, y: root.y - side * 0.5 * reach, z: root.z + 5 + 8 * reach },
    ];
    startShape();
    path.slice(1).forEach((point, j) => addPole(sculptor, [path[j], point], 0.045, colour));
    path.slice(1, -1).forEach((point) => addBall(point, { x: 0.045, y: 0.045, z: 0.9 }, colour));

    const isLit = spark === 2 || spark === i;
    startShape();
    addBall(path.at(-1)!, { x: 0.1, y: 0.1, z: 2.2 }, isLit ? INVENTOR.lampOn : shadeColour(colour, 0.35));
  });
}

/** One neat antenna with a lamp, for when everything is tight again. */
function addAntenna({ startShape, addBall, addCylinder, addMark }: Sculptor, root: Point3D): void {
  startShape();
  addCylinder(root.x, root.y, 0.04, root.z, root.z + 7, INVENTOR.steel);
  startShape();
  addBall({ ...root, z: root.z + 9 }, { x: 0.11, y: 0.11, z: 2.6 }, GLASS);
  addMark({ x: root.x + 0.11, y: root.y, z: root.z + 10 }, 1, 1, '#ffffff', [-1, -1]);
}

/** Puffs of dust that go up around its mitts when they come down. */
function addDust(sculptor: Sculptor, frame: number): void {
  const middle = { x: MIDDLE.x + 0.3, y: MIDDLE.y };

  for (let degrees = 20; degrees < 360; degrees += 40) {
    const puff = reachOut({ ...middle, z: 2 + frame * 2.5 }, degrees, 0.86 + frame * 0.24);
    addPuff(sculptor, puff, 3.4 - frame * 1.2);
  }
}

/** A twinkle where a bolt was just tightened. */
function addTwinkle(sculptor: Sculptor, boiler: Boiler, { looseBolts, frame }: BigStance): void {
  if (looseBolts < MOST_BIG_LOOSE_BOLTS && frame < 2) {
    addStar(sculptor, getBoilerPoint(boiler, BOLT_SPOTS[looseBolts], -0.2), frame ? 3 : 5, '#ffffff');
  }
}

/** Builds the big robot, which looks towards +x. */
export function buildBigRobot(sculptor: Sculptor, stance: BigStance): void {
  const posture = getPosture(stance);
  const bottom = posture.jump + BOILER_BOTTOM + posture.rise;
  const boiler: Boiler = {
    bottom,
    top: bottom + BOILER_TOP - BOILER_BOTTOM - posture.squash,
    radius: BOILER_RADIUS + posture.squash * 0.012,
  };
  const crown = { ...MIDDLE, z: boiler.top + DOME_HEIGHT + 0.5 };

  if (stance.pose === 'stomp') {
    addDust(sculptor, stance.frame);
  }

  sculptor.turnParts({ ...MIDDLE, z: posture.jump }, posture.lean, () => {
    addLegs(sculptor, posture.jump, bottom + 2);
    addBoiler(sculptor, boiler);
    addFurnace(sculptor, boiler, stance);
    addGauge(sculptor, boiler, stance);
    addBolts(sculptor, boiler, stance, posture.boltWobble);
    addChimney(sculptor, posture.steam, boiler.top);
    addDome(sculptor, boiler.top);
    addGoggles(sculptor, stance, posture, boiler.top);
    addArms(sculptor, boiler, posture);

    sculptor.turnParts(crown, { forward: posture.trail[0], sideways: posture.trail[1] }, () => {
      if (stance.looseBolts > 0) {
        addTangledWires(sculptor, crown, posture.spark);
      } else {
        addAntenna(sculptor, crown);
      }
    });

    if (stance.pose === 'jolt') {
      addTwinkle(sculptor, boiler, stance);
    }
  });

  if (stance.pose === 'dizzy') {
    addStarRing(sculptor, { ...MIDDLE, z: BOILER_TOP + DOME_HEIGHT + 20 }, 0.62, stance.frame, 3);
  }

  if (stance.pose === 'happy' && (stance.frame === 1 || stance.frame === 2)) {
    for (const side of [-1, 1]) {
      addStar(sculptor, { x: MIDDLE.x - 0.2, y: MIDDLE.y + side * 1.25, z: 44 + stance.frame * 9 }, 5 - stance.frame);
    }
  }
}
