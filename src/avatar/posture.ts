import type { PropName } from './props';

export type Pose =
  | 'stand'
  | 'walk'
  | 'dance'
  | 'danceArmsUp'
  | 'wave'
  | 'throw'
  | 'run'
  | 'jump'
  | 'fish'
  | 'cast'
  | 'dig'
  | 'fly'
  | 'skate'
  | 'trick';

/** How many frames each pose takes before it repeats. */
export const POSE_FRAME_COUNTS: Record<Pose, number> = {
  stand: 1,
  // Two steps
  walk: 8,
  // Two beats
  dance: 16,
  danceArmsUp: 16,
  // From side to side and back
  wave: 8,
  throw: 1,
  // Two steps
  run: 8,
  jump: 1,
  // From sitting still to leaning back
  fish: 4,
  cast: 1,
  // Into the ground, and up with the earth
  dig: 6,
  // Hanging still, and going somewhere
  fly: 2,
  // Two strokes
  skate: 8,
  trick: 1,
};

/** How many steps it takes to get from standing into a pose, and to hold out an arm. */
export const BLEND_STEPS = 4;

/** Everything about how an avatar holds itself. Every combination is a sprite of its own, so all numbers are whole. */
export interface Stance {
  pose: Pose;
  frame: number;
  /** How far it is into the pose, from 0 (standing) to BLEND_STEPS. */
  blend: number;
  /** How far an arm is held out to carry something, from 0 to BLEND_STEPS. */
  reach: number;
  heldProp: PropName | null;
  isSeated: boolean;
  isBlinking: boolean;
  isBreathingIn: boolean;
  /** Whether there are wheels under the shoes. */
  hasSkates: boolean;
}

export const STANDING_STILL: Stance = {
  pose: 'stand',
  frame: 0,
  blend: 0,
  reach: 0,
  heldProp: null,
  isSeated: false,
  isBlinking: false,
  isBreathingIn: false,
  hasSkates: false,
};

/** Which way a part of an arm points, in degrees from hanging straight down. */
export interface Swing {
  forward: number;
  /** Away from the body. 90 is level, and 180 is straight up. */
  outward: number;
}

export interface Arm {
  upper: Swing;
  fore: Swing;
}

/** Where a foot is, compared to standing. The leg bends to reach it. */
export interface Foot {
  /** In tiles. */
  forward: number;
  /** In pixels. */
  lift: number;
  /** In degrees, with the toes up. */
  pitch: number;
}

/**
 * How the body is held. Without any of it, an avatar stands up straight. Pairs are the limb on the low y side first,
 * then the one on the high y side.
 */
export interface Posture {
  /** To the side, towards high y, in tiles. */
  hipShift: number;
  /** In pixels. */
  hipLift: number;
  /** How far the upper body leans forward and to the side, and is twisted, in degrees. */
  lean: number;
  tilt: number;
  twist: number;
  feet: [Foot, Foot];
  arms: [Arm, Arm];
}

const HANGING_ARM: Arm = { upper: { forward: 0, outward: 0 }, fore: { forward: 0, outward: 0 } };
const FLAT_FOOT: Foot = { forward: 0, lift: 0, pitch: 0 };

const STRAIGHT: Posture = {
  hipShift: 0,
  hipLift: 0,
  lean: 0,
  tilt: 0,
  twist: 0,
  feet: [FLAT_FOOT, FLAT_FOOT],
  arms: [HANGING_ARM, HANGING_ARM],
};

/** Holds something in front of the chest. */
const HOLDING_ARM: Arm = { upper: { forward: 22, outward: 0 }, fore: { forward: 82, outward: 0 } };

/** Lets go of something above the head. */
const THROWING_ARM: Arm = { upper: { forward: 135, outward: 8 }, fore: { forward: 162, outward: 4 } };

/** Points what it holds at something further away. */
const CASTING_ARM: Arm = { upper: { forward: 84, outward: 10 }, fore: { forward: 112, outward: 4 } };

const STRIDE_LENGTH = 0.25;

/** The limbs on the low y side go to the other side than those on the high y side. */
const SIDES = [-1, 1] as const;

/** Creates a pair of limbs. */
function forBothSides<Limb>(create: (side: -1 | 1) => Limb): [Limb, Limb] {
  return [create(SIDES[0]), create(SIDES[1])];
}

function createWalkingPosture(phase: number): Posture {
  /** A foot goes forward through the air for half of the time, and back over the floor for the other half. */
  const createFoot = (footPhase: number): Foot => ({
    forward: STRIDE_LENGTH * Math.sin(footPhase),
    lift: 2.5 * Math.max(0, Math.cos(footPhase)),
    pitch: 14 * Math.max(0, Math.sin(footPhase)) ** 3 - 32 * Math.max(0, Math.cos(footPhase + 1)),
  });

  // An arm swings along with the leg on the other side.
  const createArm = (footPhase: number): Arm => {
    const swing = -24 * Math.sin(footPhase);

    return {
      upper: { forward: swing, outward: 4 },
      fore: { forward: swing + 12 + Math.max(0, swing) * 0.35, outward: 2 },
    };
  };

  return {
    ...STRAIGHT,
    // Lowest when the legs are furthest apart
    hipLift: Math.abs(Math.sin(phase)) > 0.5 ? -1 : 0,
    lean: 4,
    twist: -8 * Math.sin(phase),
    feet: [createFoot(phase), createFoot(phase + Math.PI)],
    arms: [createArm(phase), createArm(phase + Math.PI)],
  };
}

/** Like walking, but with longer steps, the knees higher and the elbows bent. */
function createRunningPosture(phase: number): Posture {
  const createFoot = (footPhase: number): Foot => ({
    forward: 0.34 * Math.sin(footPhase),
    lift: 5 * Math.max(0, Math.cos(footPhase)),
    pitch: -38 * Math.max(0, Math.cos(footPhase + 0.8)),
  });

  const createArm = (footPhase: number): Arm => {
    const swing = -42 * Math.sin(footPhase);

    return { upper: { forward: swing, outward: 8 }, fore: { forward: swing + 78, outward: -6 } };
  };

  return {
    ...STRAIGHT,
    lean: 13,
    twist: -12 * Math.sin(phase),
    feet: [createFoot(phase), createFoot(phase + Math.PI)],
    arms: [createArm(phase), createArm(phase + Math.PI)],
  };
}

/** Glides on one leg with the knee bent, while the other one pushes off and comes back through the air. */
function createSkatingPosture(phase: number): Posture {
  const createFoot = (footPhase: number): Foot => {
    const push = Math.max(0, Math.sin(footPhase));

    return { forward: 0.1 - 0.46 * push, lift: 3 * Math.max(0, Math.sin(footPhase - 0.7)), pitch: -30 * push ** 2 };
  };

  const createArm = (footPhase: number): Arm => {
    const swing = 34 * Math.sin(footPhase);

    return { upper: { forward: swing, outward: 20 }, fore: { forward: swing + 24, outward: 14 } };
  };

  return {
    ...STRAIGHT,
    hipLift: -1,
    lean: 15,
    twist: 9 * Math.sin(phase),
    feet: [createFoot(phase), createFoot(phase + Math.PI)],
    arms: [createArm(phase), createArm(phase + Math.PI)],
  };
}

/** Crouches with both arms out to the sides, to turn in the air or to keep balance on a rail. */
const TRICK_POSTURE: Posture = {
  ...STRAIGHT,
  hipLift: -3,
  lean: 12,
  feet: [
    { forward: 0.13, lift: 0, pitch: 0 },
    { forward: -0.13, lift: 0, pitch: 0 },
  ],
  arms: forBothSides(() => ({ upper: { forward: 8, outward: 78 }, fore: { forward: 6, outward: 100 } })),
};

/** Over a hurdle, with one leg stretched forward and the other one behind. */
const JUMPING_POSTURE: Posture = {
  ...STRAIGHT,
  lean: 16,
  feet: [
    { forward: 0.42, lift: 7, pitch: 12 },
    { forward: -0.34, lift: 6, pitch: -40 },
  ],
  arms: [
    { upper: { forward: -38, outward: 24 }, fore: { forward: 20, outward: 12 } },
    { upper: { forward: 74, outward: 14 }, fore: { forward: 98, outward: 4 } },
  ],
};

/** Holds a rod with both hands, one further along it than the other. A fish that pulls makes the body lean back. */
function createFishingPosture(lean: number): Posture {
  return {
    ...STRAIGHT,
    lean: 5 - 20 * lean,
    arms: [
      { upper: { forward: 40 + 10 * lean, outward: -24 }, fore: { forward: 58 + 24 * lean, outward: -42 } },
      { upper: { forward: 2 + 12 * lean, outward: -20 }, fore: { forward: 72 + 26 * lean, outward: -30 } },
    ],
  };
}

/** Pushes a shovel into the ground with both hands, bent over it, and throws the earth to the side. */
function createDiggingPosture(phase: number): Posture {
  const depth = (1 + Math.cos(phase)) / 2;
  const throwing = Math.max(0, -Math.sin(phase));

  return {
    ...STRAIGHT,
    hipLift: -Math.round(depth * 2),
    lean: 10 + 24 * depth,
    twist: 18 * throwing,
    arms: [createDiggingArm(depth, -12), createDiggingArm(depth, -4)],
  };
}

function createDiggingArm(depth: number, outward: number): Arm {
  return {
    upper: { forward: 46 - 22 * depth, outward },
    fore: { forward: 88 - 46 * depth, outward: outward * 2 },
  };
}

/** Steps from side to side, with the hips furthest out and lowest on the beat. */
function createDancingPosture(phase: number): Posture {
  const sway = Math.cos(phase);

  return {
    hipShift: 0.07 * sway,
    hipLift: -Math.round(1 + Math.cos(phase * 2)),
    lean: 2,
    tilt: 6 * sway,
    twist: 12 * sway,
    // The foot that the weight moves away from comes off the floor.
    feet: forBothSides((side) => {
      const lift = 2.5 * Math.max(0, Math.sin(phase) * side);

      return { forward: 0.03 * side * sway, lift, pitch: -8 * lift };
    }),
    arms: forBothSides((side) => ({
      upper: { forward: 22 * sway * side, outward: 22 },
      fore: { forward: 88 + 26 * sway * side, outward: 10 },
    })),
  };
}

function createArmsUpPosture(phase: number): Posture {
  const sway = Math.cos(phase);

  return {
    ...createDancingPosture(phase),
    arms: forBothSides((side) => ({
      upper: { forward: 8, outward: 128 + 14 * sway * side },
      fore: { forward: 0, outward: 168 + 26 * sway * side },
    })),
  };
}

/** Holds the stick of a broom, right in front of the seat. One hand is further along it than the other. */
function createBroomArm(reach: number): Arm {
  return { upper: { forward: reach, outward: -34 }, fore: { forward: reach + 8, outward: -72 } };
}

/** Sits on a broom, and bends over its stick to hold it. Going somewhere, that is even further. */
function createFlyingPosture(isMoving: boolean): Posture {
  const reach = isMoving ? 4 : 10;

  return {
    ...STRAIGHT,
    lean: isMoving ? 36 : 30,
    feet: [
      { forward: isMoving ? -0.3 : -0.16, lift: 5, pitch: -34 },
      { forward: isMoving ? -0.22 : -0.04, lift: 4, pitch: -26 },
    ],
    arms: [createBroomArm(reach + 14), createBroomArm(reach)],
  };
}

function createPosture(pose: Pose, frame: number): Posture {
  const phase = (frame / POSE_FRAME_COUNTS[pose]) * Math.PI * 2;

  switch (pose) {
    case 'walk':
      return createWalkingPosture(phase);
    case 'dance':
      return createDancingPosture(phase);
    case 'danceArmsUp':
      return createArmsUpPosture(phase);
    case 'run':
      return createRunningPosture(phase);
    case 'jump':
      return JUMPING_POSTURE;
    case 'skate':
      return createSkatingPosture(phase);
    case 'trick':
      return TRICK_POSTURE;
    case 'fish':
      return createFishingPosture(frame / (POSE_FRAME_COUNTS.fish - 1));
    case 'dig':
      return createDiggingPosture(phase);
    case 'fly':
      return createFlyingPosture(frame > 0);
    case 'throw':
      return { ...STRAIGHT, lean: 3, arms: [THROWING_ARM, THROWING_ARM] };
    default:
      return STRAIGHT;
  }
}

function mixNumbers(from: number, to: number, amount: number): number {
  return from + (to - from) * amount;
}

function mixSwings(from: Swing, to: Swing, amount: number): Swing {
  return {
    forward: mixNumbers(from.forward, to.forward, amount),
    outward: mixNumbers(from.outward, to.outward, amount),
  };
}

function mixArms(from: Arm, to: Arm, amount: number): Arm {
  return { upper: mixSwings(from.upper, to.upper, amount), fore: mixSwings(from.fore, to.fore, amount) };
}

function mixFeet(from: Foot, to: Foot, amount: number): Foot {
  return {
    forward: mixNumbers(from.forward, to.forward, amount),
    lift: mixNumbers(from.lift, to.lift, amount),
    pitch: mixNumbers(from.pitch, to.pitch, amount),
  };
}

function mixPostures(from: Posture, to: Posture, amount: number): Posture {
  return {
    hipShift: mixNumbers(from.hipShift, to.hipShift, amount),
    hipLift: Math.round(mixNumbers(from.hipLift, to.hipLift, amount)),
    lean: mixNumbers(from.lean, to.lean, amount),
    tilt: mixNumbers(from.tilt, to.tilt, amount),
    twist: mixNumbers(from.twist, to.twist, amount),
    feet: [mixFeet(from.feet[0], to.feet[0], amount), mixFeet(from.feet[1], to.feet[1], amount)],
    arms: [mixArms(from.arms[0], to.arms[0], amount), mixArms(from.arms[1], to.arms[1], amount)],
  };
}

/** The arm on the side of the camera. The head hides the other one when it is raised. */
function getNearArm(facing: number): 0 | 1 {
  return facing >= 2 && facing <= 5 ? 0 : 1;
}

/** The arm that holds things. This leaves the near arm free to wave, unless the body would hide what is held. */
export function getHoldingArm(facing: number): 0 | 1 {
  const nearArm = getNearArm(facing);
  const isFarHandHidden = facing === 4 || facing === 6;

  if (isFarHandHidden) {
    return nearArm;
  }

  return nearArm === 0 ? 1 : 0;
}

function getWavingArm(facing: number, isHolding: boolean): 0 | 1 {
  const nearArm = getNearArm(facing);

  if (isHolding && getHoldingArm(facing) === nearArm) {
    return nearArm === 0 ? 1 : 0;
  }

  return nearArm;
}

function createWavingArm(frame: number): Arm {
  const phase = (frame / POSE_FRAME_COUNTS.wave) * Math.PI * 2;

  return {
    upper: { forward: 10, outward: 122 + 5 * Math.sin(phase) },
    fore: { forward: 5, outward: 168 + 30 * Math.sin(phase) },
  };
}

/** Starts slowly and ends slowly. */
function ease(step: number): number {
  const amount = step / BLEND_STEPS;

  return amount * amount * (3 - 2 * amount);
}

export function getPosture({ pose, frame, blend, reach }: Stance, facing: number): Posture {
  const posture = mixPostures(STRAIGHT, createPosture(pose, frame), ease(blend));

  if (pose === 'wave') {
    const wavingArm = getWavingArm(facing, reach > 0);
    posture.arms[wavingArm] = mixArms(posture.arms[wavingArm], createWavingArm(frame), ease(blend));
  }

  if (reach) {
    const holdingArm = getHoldingArm(facing);
    posture.arms[holdingArm] = mixArms(posture.arms[holdingArm], HOLDING_ARM, ease(reach));
  }

  // Whoever digs holds the shovel with both hands.
  if (pose === 'dig') {
    const diggingArm = getHoldingArm(facing);
    posture.arms[diggingArm] = mixArms(
      posture.arms[diggingArm],
      createPosture(pose, frame).arms[diggingArm],
      ease(blend),
    );
  }

  if (pose === 'cast') {
    const castingArm = getHoldingArm(facing);
    posture.arms[castingArm] = mixArms(posture.arms[castingArm], CASTING_ARM, ease(blend));
  }

  return posture;
}
