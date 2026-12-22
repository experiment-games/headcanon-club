import { type BallForm, getBallWidth, type Sculptor } from '../../drawing/solids';
import type { Point3D } from '../../types';
import { addStar, addStarRing } from '../scrapyardRun/effects';
import { buildLostThing, LOST_THINGS } from './lostThings';

// A blob of the gloop tunnels: a wobbly lump of see-through jelly with a curl on top, which slumps into a puddle at its
// foot. Things that fell into the drains are stuck in it. While it is hungry it is grumpy and frowns. When it lands after
// a bounce, it opens its mouth wide for a snack. Every snack pops a thing out, and once nothing is left inside it is
// happy. The big one is the same, only larger and with three curls.
//
// A blob is built in parts, which sprites.ts puts together: only that can make the jelly see-through.

export type BlobPose = 'roam' | 'windUp' | 'leap' | 'aah' | 'chomp' | 'happy' | 'follow';

/** How many frames each pose takes before it repeats. */
export const BLOB_FRAME_COUNTS: Record<BlobPose, number> = {
  // It wobbles from side to side
  roam: 4,
  // It squashes down before a bounce
  windUp: 2,
  leap: 2,
  // Its mouth is wide open, and it sways while it waits for a snack
  aah: 4,
  // It gulps a snack: its cheeks bulge, it stretches, and it settles
  chomp: 3,
  // A jump for joy
  happy: 4,
  follow: 4,
};

export const JELLY_COLOURS = ['#86f0c0', '#ff9fd0', '#c3a8ff', '#ffe17a', '#94e4ff'];

/** The jelly of the big blob. */
export const BIG_JELLY = '#74e6cf';

export interface BlobLook {
  jelly: string;
  /** Which lost things are stuck in it, by their index. The first one sticks out of its top. */
  things: number[];
}

/** Every combination is a sprite of its own. */
export interface BlobStance {
  pose: BlobPose;
  frame: number;
  /** How many things are still inside. Without any, it is happy. */
  thingCount: number;
  isBlinking: boolean;
}

type Mouth = 'frown' | 'aah' | 'puff' | 'smile' | 'o';
type Eyes = 'grumpy' | 'wide' | 'hopeful' | 'happy' | 'closed';

/** How the blob holds itself in a frame. */
interface Posture {
  /** How much flatter it is, in pixels. Below 0 it is taller and thinner. */
  squash: number;
  /** How high it is off the floor, in pixels. */
  hop: number;
  /** How far it leans to its side, in degrees. */
  sway: number;
  mouth: Mouth;
  eyes: Eyes;
}

/** The size of a little blob: its radius in tiles and its height in pixels. A big one is BIG_SCALE times as large. */
const RADIUS = 0.4;
const HEIGHT = 18;
const BIG_SCALE = 2.3;

/** The round top of a blob, which is cut off at the floor where it is still nearly as wide as halfway. */
const DOME: BallForm = { squareness: 2.1, jaw: 2.6 };

/** How much of the height of a blob the dome reaches up from its middle. The rest of it is below the floor. */
const DOME_SHARE = 0.68;

const INK = '#2a2740';
const WHITE = '#fffdf6';
const MOUTH = '#5b2340';
const TONGUE = '#ff7aa8';
const BLUSH = '#ff8fb8';

function getPosture({ pose, frame }: BlobStance, isHungry: boolean): Posture {
  const face = isHungry
    ? { mouth: 'frown' as const, eyes: 'grumpy' as const }
    : { mouth: 'smile' as const, eyes: 'happy' as const };

  switch (pose) {
    case 'roam':
      return { squash: [0, 1.5, 0, -1.5][frame], hop: 0, sway: [0, 5, 0, -5][frame], ...face };
    case 'follow':
      return { squash: [0, 1, 0, -1][frame], hop: 0, sway: [0, 3, 0, -3][frame], mouth: 'smile', eyes: 'happy' };
    case 'windUp':
      return { squash: [4, 5.5][frame], hop: 0, sway: 0, mouth: 'frown', eyes: 'grumpy' };
    case 'leap':
      return { squash: [-4, -3][frame], hop: [4, 6][frame], sway: 0, mouth: 'o', eyes: 'wide' };
    case 'aah':
      return { squash: [1, 0, 1, 0][frame], hop: 0, sway: [-4, 0, 4, 0][frame], mouth: 'aah', eyes: 'hopeful' };
    case 'chomp':
      return { squash: [3.5, -3, 0][frame], hop: [0, 2, 0][frame], sway: 0, mouth: 'puff', eyes: 'closed' };
    case 'happy':
      return { squash: [2.5, -3, -2, 1][frame], hop: [0, 5, 7, 2][frame], sway: 0, mouth: 'smile', eyes: 'happy' };
  }
}

/** Where a blob is and how large, in a frame. */
interface Body {
  scale: number;
  /** The middle of its foot. */
  feet: Point3D;
  radius: number;
  height: number;
  /** The middle of the ball that its dome is the top of, and how far that reaches up. */
  middle: Point3D;
  reach: number;
}

function createBody(posture: Posture, isBig: boolean): Body {
  const scale = isBig ? BIG_SCALE : 1;
  const height = (HEIGHT - posture.squash) * scale;
  const feet: Point3D = { x: 0.5, y: 0.5, z: posture.hop * scale };
  const reach = height * DOME_SHARE;

  return {
    scale,
    feet,
    radius: (RADIUS + posture.squash * 0.014) * scale,
    height,
    middle: { ...feet, z: feet.z + height - reach },
    reach,
  };
}

/** How wide the dome is at a share of its height, in tiles from its middle. */
function getHalfWidth({ feet, radius, height, middle, reach }: Body, up: number): number {
  return radius * getBallWidth(DOME, (feet.z + up * height - middle.z) / reach);
}

/** A point on the front of the jelly, at a share of its height and to the side by a share of its width there. */
function getFacePoint(body: Body, up: number, side: number): Point3D {
  const halfWidth = getHalfWidth(body, up);

  return {
    x: body.middle.x + halfWidth * Math.sqrt(Math.max(0, 1 - side * side)) * 0.94,
    y: body.middle.y + side * halfWidth,
    z: body.feet.z + up * body.height,
  };
}

type Face = (up: number, side: number) => Point3D;

function addEyes({ addMark }: Sculptor, face: Face, eyes: Eyes, size: number, isBlinking: boolean): void {
  for (const side of [-0.42, 0.42]) {
    const eye = face(0.58, side);
    // Towards the nose, in pixels.
    const inward = side > 0 ? -1 : 1;

    if (isBlinking || eyes === 'closed') {
      addMark(eye, 3 * size, size, INK);
      continue;
    }

    if (eyes === 'happy') {
      // A smiling eye, like an upside-down U.
      addMark({ ...eye, z: eye.z + size }, 2 * size, size, INK);
      addMark(eye, size, size, INK, [-2 * size, 0]);
      addMark(eye, size, size, INK, [size, 0]);
      continue;
    }

    if (eyes === 'wide') {
      // Round with surprise
      addMark(eye, 3 * size, 3 * size, INK);
      addMark(eye, size, size, WHITE, [-size, -size]);
      continue;
    }

    // A dark eye with a glint in it, which is higher while it looks up at a snack.
    addMark(eye, 2 * size, 3 * size, INK);
    addMark(eye, size, size, WHITE, [-size, eyes === 'hopeful' ? -2 * size : -size]);

    if (eyes === 'grumpy') {
      // A brow that slants down towards the nose, and covers the top of the eye there.
      addMark({ ...eye, z: eye.z + 2 * size }, 2 * size, size, INK, [-size - inward * size, 0]);
      addMark({ ...eye, z: eye.z + size }, 2 * size, size, INK, [-size + inward * size, 0]);
    }
  }
}

function addMouth({ addMark }: Sculptor, face: Face, mouth: Mouth, size: number): void {
  const middle = face(0.3, 0);

  switch (mouth) {
    case 'frown':
      addMark(middle, 3 * size, size, INK);
      addMark(middle, size, size, INK, [-2 * size, size]);
      addMark(middle, size, size, INK, [size + size, size]);
      break;
    case 'smile':
      addMark(middle, 3 * size, size, INK);
      addMark(middle, size, size, INK, [-2 * size, -size]);
      addMark(middle, size, size, INK, [size + size, -size]);
      break;
    case 'o':
      addMark(middle, 2 * size, 2 * size, MOUTH);
      break;
    case 'puff':
      addMark(middle, 2 * size, size, INK);
      break;
    case 'aah':
      // Wide open and round, with its tongue out
      addMark({ ...middle, z: middle.z - size }, 5 * size, 3 * size, MOUTH);
      addMark({ ...middle, z: middle.z + size }, 3 * size, size, MOUTH);
      addMark({ ...middle, z: middle.z - 3 * size }, 3 * size, size, MOUTH);
      addMark({ ...middle, z: middle.z - 2 * size }, 3 * size, 2 * size, TONGUE);
      break;
  }
}

/** Rosy cheeks, for a blob that is glad or has its mouth full. */
function addBlush({ addMark }: Sculptor, face: Face, size: number): void {
  for (const side of [-0.74, 0.74]) {
    addMark(face(0.4, side), 2 * size, size, BLUSH);
  }
}

/** Where things are stuck in the jelly of a little blob and of the big one: how high, how far to the side and back. */
const THING_SPOTS: Record<'small' | 'big', [up: number, side: number, back: number][]> = {
  small: [
    [0.98, 0.12, 0.1],
    [0.56, -0.6, 0.45],
    [0.5, 0.62, 0.4],
  ],
  big: [
    [1, 0.1, 0.1],
    [0.7, -0.62, 0.35],
    [0.66, 0.66, 0.4],
    [0.3, -0.8, 0.3],
    [0.28, 0.84, 0.25],
  ],
};

/**
 * The things stuck in the jelly, so that each snack visibly pops one out. The first one sticks out of the top, and the
 * others float inside.
 */
function addThings(sculptor: Sculptor, look: BlobLook, count: number, body: Body): void {
  const spots = THING_SPOTS[body.scale > 1 ? 'big' : 'small'];

  look.things.slice(0, Math.min(count, spots.length)).forEach((thing, i) => {
    const [up, side, back] = spots[i];
    const halfWidth = getHalfWidth(body, Math.min(up, 0.9));
    const point = {
      x: body.middle.x - back * halfWidth,
      y: body.middle.y + side * halfWidth * 0.8,
      z: body.feet.z + up * body.height,
    };
    buildLostThing(sculptor, LOST_THINGS[thing], 0, point);
  });
}

/** A number from 0 to 1 that belongs to a blob and to one of its parts, so that every blob slumps in its own way. */
function getQuirk({ things }: BlobLook, part: number): number {
  const mixed = Math.sin((things[0] ?? 0) * 12.9898 + (things[1] ?? 0) * 78.233 + part * 37.719) * 43758.5453;

  return mixed - Math.floor(mixed);
}

/** The curls on top of a blob: how far to the side each is, as a share of the radius, and how large. */
const CURLS: Record<'small' | 'big', [side: number, size: number][]> = {
  small: [[0.2, 1]],
  big: [
    [0.08, 1],
    [-0.5, 0.7],
    [0.56, 0.62],
  ],
};

/**
 * The jelly at the foot of a blob. On the floor, it slumps into a puddle with lobes, which every blob has in other
 * places. In the air, it drips.
 */
function addPuddle({ startShape, addBall }: Sculptor, look: BlobLook, { scale, feet, radius }: Body): void {
  const colour = look.jelly;
  startShape();

  if (feet.z >= 4 * scale) {
    for (const [side, drop] of [
      [-0.45, 2.2],
      [0.3, 3.4],
    ]) {
      const drip = { x: feet.x, y: feet.y + side * radius, z: feet.z - drop * scale };
      addBall(drip, { x: radius * 0.16, y: radius * 0.16, z: 1.6 * scale }, colour);
    }
  }

  if (feet.z > 0) {
    return;
  }

  addBall(feet, { x: radius * 1.16, y: radius * 1.16, z: 2.4 * scale }, colour, { minZ: 0 });
  const lobeCount = scale > 1 ? 7 : 4;

  for (let i = 0; i < lobeCount; i++) {
    const angle = ((i + getQuirk(look, i) * 0.7) / lobeCount) * Math.PI * 2;
    const size = radius * (0.24 + getQuirk(look, i + 10) * 0.16);
    const lobe = { x: feet.x + Math.cos(angle) * radius * 1.08, y: feet.y + Math.sin(angle) * radius * 1.08, z: 0 };
    addBall(lobe, { x: size, y: size, z: (1.4 + getQuirk(look, i + 20)) * scale }, colour, { minZ: 0 });
  }
}

/** The jelly above its foot: a dome with curls on top. */
function addDome({ startShape, addBall, turnParts }: Sculptor, look: BlobLook, body: Body, sway: number): void {
  const { scale, feet, radius, height, middle, reach } = body;
  const colour = look.jelly;
  startShape();
  turnParts(feet, { sideways: sway }, () => {
    addBall(middle, { x: radius, y: radius, z: reach }, colour, { minZ: feet.z }, DOME);
  });

  // The curls lean further than the rest, because they are the last to follow.
  turnParts(feet, { sideways: sway * 1.9 }, () => {
    for (const [side, size] of CURLS[scale > 1 ? 'big' : 'small']) {
      const up = 0.99 - Math.abs(side) * 0.3;
      const curl = { x: middle.x - radius * 0.06, y: middle.y + side * radius, z: feet.z + up * height };
      addBall(curl, { x: radius * 0.3 * size, y: radius * 0.3 * size, z: height * 0.2 * size }, colour);
    }
  });
}

/** What a blob is made of, for one frame. Every part is built on a sculptor of its own. */
export interface BlobParts {
  /** The things that are stuck in the jelly. Null without any. */
  addThings: ((sculptor: Sculptor) => void) | null;
  /** The jelly at its foot, which is thin. */
  addPuddle: (sculptor: Sculptor) => void;
  /** The jelly above its foot. */
  addDome: (sculptor: Sculptor) => void;
  /** Paints the face on the dome, which has to be on the same sculptor. */
  addFace: (sculptor: Sculptor) => void;
  /** What is around the blob for a moment, such as a twinkle. Null without anything. */
  addEffects: ((sculptor: Sculptor) => void) | null;
  /** How wide the blob is on the floor, in tiles, and how far above the floor it is, in pixels. */
  radius: number;
  hop: number;
  isBig: boolean;
}

/** The parts of a blob that looks towards +x. The big one is larger, and shows more of the things inside it. */
export function createBlobParts(look: BlobLook, stance: BlobStance, isBig: boolean): BlobParts {
  const posture = getPosture(stance, stance.thingCount > 0);
  const body = createBody(posture, isBig);
  const { scale, feet, radius, height } = body;
  const size = isBig ? 2 : 1;
  const face: Face = (up, side) => getFacePoint(body, up, side);
  const isGlad = posture.eyes === 'happy' || posture.mouth === 'puff';
  const hasTwinkle = stance.pose === 'chomp' && stance.frame < 2;
  const hasJoy = stance.pose === 'happy' && (stance.frame === 1 || stance.frame === 2);
  // Stars go around a blob that is dazed after it landed, like around a dizzy robot, so that it is clear when to feed it.
  const isDazed = stance.pose === 'aah';

  /**
   * Stars around a blob that is dazed, a twinkle above a blob that gulps a snack, and one on each side of a blob that
   * jumps for joy.
   */
  const addEffects = (sculptor: Sculptor) => {
    const above = { x: 0.5, y: 0.5, z: feet.z + height + 7 * scale };

    if (isDazed) {
      addStarRing(sculptor, above, isBig ? 0.7 : 0.42, stance.frame, isBig ? 3 : 2);
    }

    if (hasTwinkle) {
      addStar(sculptor, { ...above, y: 0.5 + radius * 0.8 }, 2 + stance.frame);
    }

    for (const side of hasJoy ? [-1, 1] : []) {
      addStar(
        sculptor,
        { x: 0.4, y: 0.5 + side * radius * 1.6, z: above.z - 6 + stance.frame * 4 },
        stance.frame === 1 ? 3 : 2,
      );
    }
  };

  return {
    radius,
    hop: feet.z,
    isBig,

    addThings:
      stance.thingCount > 0
        ? (sculptor) =>
            sculptor.turnParts(feet, { sideways: posture.sway }, () =>
              addThings(sculptor, look, stance.thingCount, body),
            )
        : null,

    addPuddle: (sculptor) => addPuddle(sculptor, look, body),
    addDome: (sculptor) => addDome(sculptor, look, body, posture.sway),

    addFace(sculptor) {
      sculptor.turnParts(feet, { sideways: posture.sway }, () => {
        addEyes(sculptor, face, posture.eyes, size, stance.isBlinking && posture.eyes !== 'happy');
        addMouth(sculptor, face, posture.mouth, size);

        if (isGlad) {
          addBlush(sculptor, face, size);
        }
      });
    },

    addEffects: isDazed || hasTwinkle || hasJoy ? addEffects : null,
  };
}
