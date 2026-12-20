import { shadeColour } from '../drawing/colour';
import type { BallCut, BallForm, FloorLimits, Sculptor } from '../drawing/solids';
import type { AnimalLook, Point3D, Vector } from '../types';
import { buildRobot } from './robot';
import { buildTurtle } from './turtle';

export type AnimalPose = 'sit' | 'stand' | 'walk' | 'swim';

/** How many frames each pose takes before it repeats. */
export const ANIMAL_FRAME_COUNTS: Record<AnimalPose, number> = {
  // The tail goes from one side to the other.
  sit: 2,
  stand: 2,
  // Two steps
  walk: 4,
  // A stroke of both flippers
  swim: 2,
};

/** Every combination is a sprite of its own. */
export interface AnimalStance {
  pose: AnimalPose;
  frame: number;
  isBlinking: boolean;
}

/** The animals that stand on legs. A turtle and a robot are so different that they have their own files. */
type Species = Exclude<AnimalLook['species'], 'turtle' | 'robot'>;

interface LeggedLook extends AnimalLook {
  species: Species;
}

function hasLegs(look: AnimalLook): look is LeggedLook {
  return look.species !== 'turtle' && look.species !== 'robot';
}

/** Compared to the measures below, which are those of a medium animal. */
const SIZES: Record<Species, number> = { cat: 0.98, dog: 1.16, rabbit: 0.86, dragon: 1.08 };
const LEG_HEIGHTS: Record<Species, number> = { cat: 5, dog: 5.5, rabbit: 3, dragon: 3.5 };

const DARK = '#2a2740';
const PINK = '#f08bb8';
const WHITE = '#fffdf6';
const HEAD_RADII: Point3D = { x: 0.18, y: 0.19, z: 5 };
const SOFT: BallForm = { squareness: 2.5 };
const ROUND_LIMB = { chamfer: 0.025 };

/** Where the middle of the limbs is, in tiles. */
const LEG_SIDES = [0.41, 0.59];
const LEG_RADII: Record<Species, number> = { cat: 0.05, dog: 0.05, rabbit: 0.05, dragon: 0.07 };

/**
 * A wing of a dragon lies flat before it is put upright: every point is how far it is out from the back, and how far
 * up, in tiles from the shoulder.
 */
const WING_SHOULDER: Vector = [0, 0.04];
const WING_WRIST: Vector = [0.2, 0.42];

/** The first tip is the end of the bone along the top. The last one is where the wing meets the back again. */
const WING_TIPS: Vector[] = [
  [0.56, 0.36],
  [0.5, 0.04],
  [0.27, -0.04],
  [0.02, -0.02],
];

/** How far the edge between two tips is pulled towards the wrist, which gives the wing its scallops. */
const WING_SCALLOP = 0.3;
const WING_BONE_WIDTH = 0.035;

/** How far the wings are swept back in degrees, for even and odd frames. */
const WING_SWEEPS = [30, 50];

/** How far a wing stands up in degrees. It leans back a bit. */
const WING_PITCH = 78;

type AnimalSculptor = Pick<
  Sculptor,
  'startShape' | 'addBox' | 'addPrism' | 'addBall' | 'addCylinder' | 'addMark' | 'turnParts'
>;

/** Makes everything that is added larger or smaller, compared to the middle of the tile. */
export function scaleSculptor(sculptor: Sculptor, size: number): AnimalSculptor {
  const scale = (position: number) => 0.5 + (position - 0.5) * size;
  const scalePoint = ({ x, y, z }: Point3D): Point3D => ({ x: scale(x), y: scale(y), z: z * size });
  const scaleLimit = (limit?: number) => (limit === undefined ? undefined : scale(limit));
  const scaleLimits = (limits: FloorLimits | null): FloorLimits | null =>
    limits && {
      minX: scaleLimit(limits.minX),
      maxX: scaleLimit(limits.maxX),
      minY: scaleLimit(limits.minY),
      maxY: scaleLimit(limits.maxY),
    };
  const scaleOutline = (outline: Vector[]) => outline.map(([x, y]): Vector => [scale(x), scale(y)]);

  return {
    startShape: sculptor.startShape,
    addBox: (minX, minY, minZ, maxX, maxY, maxZ, colour, shape) =>
      sculptor.addBox(scale(minX), scale(minY), minZ * size, scale(maxX), scale(maxY), maxZ * size, colour, shape),
    addPrism: (bottom, top, minZ, maxZ, colour) =>
      sculptor.addPrism(scaleOutline(bottom), scaleOutline(top), minZ * size, maxZ * size, colour),
    addBall(centre, { x, y, z }, colour, cut = {}, form) {
      const { minZ, maxZ, getLimits } = cut;
      const scaledCut: BallCut = {
        minZ: minZ === undefined ? undefined : Math.round(minZ * size),
        maxZ: maxZ === undefined ? undefined : Math.round(maxZ * size),
        getLimits: getLimits && ((height) => scaleLimits(getLimits(height / size))),
      };
      sculptor.addBall(scalePoint(centre), { x: x * size, y: y * size, z: z * size }, colour, scaledCut, form);
    },
    addCylinder: (x, y, radius, minZ, maxZ, colour, shape) =>
      sculptor.addCylinder(scale(x), scale(y), radius * size, minZ * size, maxZ * size, colour, shape),
    addMark: (point, ...details) => sculptor.addMark(scalePoint(point), ...details),
    turnParts: (pivot, turn, addParts) => sculptor.turnParts(scalePoint(pivot), turn, addParts),
  };
}

function addEars(
  { startShape, addBox, addBall, addMark, turnParts }: AnimalSculptor,
  look: LeggedLook,
  head: Point3D,
): void {
  for (const side of [-1, 1]) {
    const y = head.y + side * 0.11;
    startShape();

    if (look.species === 'cat') {
      addBox(head.x - 0.06, y - 0.065, head.z + 2.5, head.x + 0.05, y + 0.065, head.z + 8.5, look.ears, {
        taper: [0.04, 0.05],
      });
      addMark({ x: head.x + 0.04, y, z: head.z + 5.5 }, 1, 2, PINK);
    } else if (look.species === 'dragon') {
      const root = { x: head.x - 0.05, y: head.y + side * 0.13, z: head.z + 4.5 };
      turnParts(root, { forward: 30, sideways: -side * 24 }, () =>
        addBox(root.x - 0.055, root.y - 0.055, root.z, root.x + 0.055, root.y + 0.055, root.z + 6, look.ears, {
          taper: 0.04,
        }),
      );
    } else if (look.species === 'rabbit') {
      addBox(head.x - 0.07, y - 0.055, head.z + 3, head.x + 0.01, y + 0.055, head.z + 14, look.ears, {
        ...ROUND_LIMB,
        bevel: 0.02,
      });
      addMark({ x: head.x + 0.01, y, z: head.z + 9 }, 1, 5, PINK);
    } else {
      addBall({ x: head.x - 0.02, y: head.y + side * 0.2, z: head.z }, { x: 0.085, y: 0.05, z: 4.4 }, look.ears);
    }
  }
}

/** A dragon has a wide head with large eyes, and a snout in the colour of its scales. */
function addDragonHead(sculptor: AnimalSculptor, look: LeggedLook, head: Point3D, isBlinking: boolean): void {
  const { startShape, addBall, addMark } = sculptor;
  const snout = { x: head.x + 0.17, y: head.y, z: head.z - 1.8 };
  addEars(sculptor, look, head);
  startShape();
  addBall(head, { x: 0.22, y: 0.25, z: 6.2 }, look.fur, {}, SOFT);

  for (const side of [-1, 1]) {
    const eye = { x: head.x + 0.17, y: head.y + side * 0.13, z: head.z + 1.5 };

    if (isBlinking) {
      addMark(eye, 3, 1, look.eyes);
    } else {
      addMark(eye, 3, 4, WHITE);
      addMark(eye, 2, 3, look.eyes);
    }
  }

  startShape();
  addBall(snout, { x: 0.15, y: 0.16, z: 2.7 }, shadeColour(look.fur, 0.16), {}, SOFT);

  for (const side of [-1, 1]) {
    addMark({ x: snout.x + 0.14, y: head.y + side * 0.07, z: snout.z + 1 }, 1, 1, DARK);
  }
}

function addHead(sculptor: AnimalSculptor, look: LeggedLook, head: Point3D, isBlinking: boolean): void {
  const { startShape, addBall, addMark } = sculptor;
  const isDog = look.species === 'dog';
  const noseX = head.x + (isDog ? 0.28 : 0.22);

  // Ears of cats and rabbits are behind the head, and those of dogs hang over it.
  if (!isDog) {
    addEars(sculptor, look, head);
  }

  startShape();
  addBall(head, HEAD_RADII, look.fur, {}, SOFT);

  for (const side of [-1, 1]) {
    addMark({ x: head.x + 0.16, y: head.y + side * 0.1, z: head.z + 1 }, 2, isBlinking ? 1 : 2, look.eyes);
  }

  startShape();
  addBall(
    { x: head.x + (isDog ? 0.18 : 0.14), y: head.y, z: head.z - 2 },
    { x: isDog ? 0.11 : 0.08, y: isDog ? 0.1 : 0.11, z: 2.1 },
    look.light,
  );
  addMark({ x: noseX, y: head.y, z: head.z - 1 }, 2, 1, isDog ? DARK : PINK);

  if (isDog) {
    addEars(sculptor, look, head);
  }
}

/** Adds a tail that stands up from its root, and leans to one side. */
function addTail(
  { startShape, addBox, addBall, turnParts }: AnimalSculptor,
  look: LeggedLook,
  root: Point3D,
  side: number,
): void {
  const { x, y, z } = root;
  startShape();

  if (look.species === 'rabbit') {
    addBall({ x: x - 0.02, y, z }, { x: 0.08, y: 0.08, z: 2 }, look.light);

    return;
  }

  if (look.species === 'dragon') {
    turnParts(root, { forward: 52, sideways: side * 16 }, () => {
      addBox(x - 0.085, y - 0.085, z - 2, x + 0.085, y + 0.085, z + 8, look.fur, { taper: 0.055, chamfer: 0.03 });
      addBox(x - 0.03, y - 0.1, z + 7, x + 0.03, y + 0.1, z + 11.5, look.collar, { taper: [0.01, 0.09] });
    });

    return;
  }

  const isDog = look.species === 'dog';
  const length = isDog ? 6 : 9;
  turnParts(root, { forward: isDog ? 38 : 26, sideways: side * (isDog ? 32 : 14) }, () => {
    addBox(x - 0.035, y - 0.035, z - 1, x + 0.035, y + 0.035, z + length - 2, look.fur);
    addBox(x - 0.035, y - 0.035, z + length - 2, x + 0.035, y + 0.035, z + length, isDog ? look.light : look.ears);
  });
}

function addCollar({ startShape, addCylinder, addMark }: AnimalSculptor, look: LeggedLook, neck: Point3D): void {
  startShape();
  addCylinder(neck.x, neck.y, 0.135, neck.z, neck.z + 1.6, look.collar);
  addMark({ x: neck.x + 0.13, y: neck.y, z: neck.z + 0.5 }, 1, 2, '#ffc94d');
}

/** Adds a bone of a wing, which sticks out on both sides of the skin. */
function addWingBone(
  { addPrism }: AnimalSculptor,
  toFloor: (point: Vector) => Vector,
  [startOut, startUp]: Vector,
  [endOut, endUp]: Vector,
  height: number,
  colour: string,
): void {
  const length = Math.hypot(endOut - startOut, endUp - startUp);
  const acrossOut = (-(endUp - startUp) / length) * WING_BONE_WIDTH;
  const acrossUp = ((endOut - startOut) / length) * WING_BONE_WIDTH;

  const outline = [
    [startOut - acrossOut, startUp - acrossUp],
    [startOut + acrossOut, startUp + acrossUp],
    [endOut + acrossOut, endUp + acrossUp],
    [endOut - acrossOut, endUp - acrossUp],
  ].map(([out, up]) => toFloor([out, up]));
  addPrism(outline, outline, height - 1.2, height + 1.2, colour);
}

/** Adds a small wing that stands up: a bone to the wrist and on to the first tip, and skin with a scalloped edge. */
function addWing(sculptor: AnimalSculptor, look: LeggedLook, root: Point3D, side: number, sweep: number): void {
  const { startShape, addPrism, turnParts } = sculptor;
  const toFloor = ([out, up]: Vector): Vector => [root.x - up, root.y + side * out];
  const pull = (edge: number, wrist: number) => edge + (wrist - edge) * WING_SCALLOP;
  startShape();
  turnParts(root, { forward: -WING_PITCH, twist: side * sweep }, () => {
    for (let i = 0; i < WING_TIPS.length - 1; i++) {
      const [tip, nextTip] = [WING_TIPS[i], WING_TIPS[i + 1]];

      const dip: Vector = [
        pull((tip[0] + nextTip[0]) / 2, WING_WRIST[0]),
        pull((tip[1] + nextTip[1]) / 2, WING_WRIST[1]),
      ];

      for (const [first, second] of [
        [tip, dip],
        [dip, nextTip],
      ]) {
        const skin = [WING_WRIST, first, second].map(toFloor);
        addPrism(skin, skin, root.z - 0.7, root.z + 0.7, look.collar);
      }
    }

    const bone = shadeColour(look.collar, -0.2);
    addWingBone(sculptor, toFloor, WING_SHOULDER, WING_WRIST, root.z, bone);
    addWingBone(sculptor, toFloor, WING_WRIST, WING_TIPS[0], root.z, bone);
  });
}

/** Adds two wings that stand up from the back, and spikes between them. They flap when it wags its tail. */
function addWings(sculptor: AnimalSculptor, look: LeggedLook, back: Point3D, frame: number): void {
  const { startShape, addBox } = sculptor;
  const { x, y, z } = back;

  for (const side of [-1, 1]) {
    addWing(sculptor, look, { x: x + 0.04, y: y + side * 0.07, z }, side, WING_SWEEPS[frame % 2]);
  }

  for (const [offset, size] of [
    [0.1, 2.5],
    [-0.04, 3],
    [-0.17, 2.5],
  ]) {
    startShape();
    addBox(x + offset - 0.05, y - 0.04, z - 1.5, x + offset + 0.05, y + 0.04, z + size, look.ears, {
      taper: [0.04, 0.03],
    });
  }
}

/** Adds a light belly with the lines of its plates, at the front of a body. */
function addBelly(
  { startShape, addBall, addMark }: AnimalSculptor,
  look: LeggedLook,
  centre: Point3D,
  radii: Point3D,
): void {
  startShape();
  addBall(centre, radii, look.light);

  for (const height of [-0.45, 0.15]) {
    addMark(
      { x: centre.x + radii.x, y: centre.y, z: centre.z + radii.z * height },
      4,
      1,
      shadeColour(look.light, -0.16),
    );
  }
}

function addLegs({ startShape, addBox }: AnimalSculptor, look: LeggedLook, { pose, frame }: AnimalStance): void {
  const legHeight = LEG_HEIGHTS[look.species];
  const radius = LEG_RADII[look.species];

  for (const [i, x] of [0.35, 0.65].entries()) {
    for (const [j, y] of LEG_SIDES.entries()) {
      // Legs that are across from each other move together.
      const phase = ((frame + (i === j ? 0 : 2)) / ANIMAL_FRAME_COUNTS.walk) * Math.PI * 2;
      const forward = pose === 'walk' ? Math.sin(phase) * 0.07 : 0;
      const lift = pose === 'walk' ? Math.max(0, Math.cos(phase)) * 1.6 : 0;
      const legX = x + forward;
      startShape();
      addBox(legX - radius, y - radius, lift, legX + radius, y + radius, lift + 2, look.light, ROUND_LIMB);
      addBox(legX - radius, y - radius, lift + 2, legX + radius, y + radius, legHeight + 3, look.fur, ROUND_LIMB);
    }
  }
}

/** A young dragon is round, with short legs and a thick neck and tail. */
function addStandingDragonBody(sculptor: AnimalSculptor, look: LeggedLook, stance: AnimalStance): Point3D {
  const { startShape, addBall } = sculptor;
  const legHeight = LEG_HEIGHTS.dragon;
  addLegs(sculptor, look, stance);
  addTail(sculptor, look, { x: 0.27, y: 0.5, z: legHeight + 5 }, stance.frame % 2 ? 1 : -1);
  startShape();
  addBall({ x: 0.48, y: 0.5, z: legHeight + 4.5 }, { x: 0.27, y: 0.2, z: 5.5 }, look.fur, {}, SOFT);
  startShape();
  addBall({ x: 0.5, y: 0.5, z: legHeight + 2 }, { x: 0.22, y: 0.19, z: 3.2 }, look.light);
  startShape();
  addBall({ x: 0.66, y: 0.5, z: legHeight + 8.5 }, { x: 0.12, y: 0.14, z: 4.5 }, look.fur);
  addBelly(sculptor, look, { x: 0.69, y: 0.5, z: legHeight + 5 }, { x: 0.1, y: 0.14, z: 4.5 });
  addWings(sculptor, look, { x: 0.42, y: 0.5, z: legHeight + 7 }, stance.frame);

  return { x: 0.72, y: 0.5, z: legHeight + 13 };
}

function addSittingDragonBody(sculptor: AnimalSculptor, look: LeggedLook, { frame }: AnimalStance): Point3D {
  const { startShape, addBall, addMark } = sculptor;
  addTail(sculptor, look, { x: 0.3, y: 0.5, z: 3 }, frame % 2 ? 1 : -1);
  startShape();
  addBall({ x: 0.45, y: 0.5, z: 6.5 }, { x: 0.21, y: 0.21, z: 8.5 }, look.fur, { minZ: 0 }, SOFT);
  addBelly(sculptor, look, { x: 0.56, y: 0.5, z: 6.5 }, { x: 0.13, y: 0.15, z: 6 });

  for (const side of [-1, 1]) {
    // A large hind foot, and a short arm above it
    startShape();
    addBall({ x: 0.6, y: 0.5 + side * 0.17, z: 2 }, { x: 0.15, y: 0.08, z: 2.8 }, shadeColour(look.fur, -0.05), {
      minZ: 0,
    });
    addMark({ x: 0.74, y: 0.5 + side * 0.17, z: 1.5 }, 2, 1, look.light);
    startShape();
    addBall({ x: 0.64, y: 0.5 + side * 0.13, z: 9 }, { x: 0.075, y: 0.05, z: 2.2 }, look.fur);
  }

  addWings(sculptor, look, { x: 0.36, y: 0.5, z: 11.5 }, 0);

  return { x: 0.52, y: 0.5, z: 18.5 };
}

function addStandingBody(sculptor: AnimalSculptor, look: LeggedLook, stance: AnimalStance): Point3D {
  const { startShape, addBall } = sculptor;
  const { frame } = stance;
  const legHeight = LEG_HEIGHTS[look.species];

  addLegs(sculptor, look, stance);
  startShape();
  addBall({ x: 0.5, y: 0.5, z: legHeight + 3.5 }, { x: 0.27, y: 0.165, z: 4.2 }, look.fur, {}, SOFT);
  startShape();
  addBall({ x: 0.68, y: 0.5, z: legHeight + 3.2 }, { x: 0.1, y: 0.11, z: 3 }, look.light);
  addTail(sculptor, look, { x: 0.27, y: 0.5, z: legHeight + 5 }, frame % 2 ? 1 : -1);

  addCollar(sculptor, look, { x: 0.67, y: 0.5, z: legHeight + 6 });

  return { x: 0.72, y: 0.5, z: legHeight + 11 };
}

function addSittingBody(sculptor: AnimalSculptor, look: LeggedLook, { frame }: AnimalStance): Point3D {
  const { startShape, addBox, addBall } = sculptor;
  addTail(sculptor, look, { x: 0.31, y: 0.5, z: 3 }, frame % 2 ? 1 : -1);
  startShape();
  addBall({ x: 0.45, y: 0.5, z: 6 }, { x: 0.19, y: 0.18, z: 8 }, look.fur, { minZ: 0 }, SOFT);

  for (const side of [-1, 1]) {
    startShape();
    addBall({ x: 0.49, y: 0.5 + side * 0.14, z: 2.6 }, { x: 0.17, y: 0.085, z: 3.4 }, shadeColour(look.fur, -0.05), {
      minZ: 0,
    });
  }

  startShape();
  addBall({ x: 0.57, y: 0.5, z: 7 }, { x: 0.1, y: 0.11, z: 4.5 }, look.light);

  for (const y of [0.435, 0.565]) {
    startShape();
    addBox(0.6, y - 0.045, 0, 0.7, y + 0.045, 7, look.fur, ROUND_LIMB);
    addBox(0.6, y - 0.045, 0, 0.73, y + 0.045, 1.6, look.light, ROUND_LIMB);
  }

  addCollar(sculptor, look, { x: 0.51, y: 0.5, z: 11 });

  return { x: 0.55, y: 0.5, z: 16.5 };
}

/** Builds an animal that looks towards +x. */
export function buildAnimal(sculptor: Sculptor, look: AnimalLook, stance: AnimalStance): void {
  if (!hasLegs(look)) {
    (look.species === 'robot' ? buildRobot : buildTurtle)(sculptor, look, stance);

    return;
  }

  const scaledSculptor = scaleSculptor(sculptor, SIZES[look.species]);
  const isSitting = stance.pose === 'sit';

  if (look.species === 'dragon') {
    const addDragonBody = isSitting ? addSittingDragonBody : addStandingDragonBody;
    addDragonHead(scaledSculptor, look, addDragonBody(scaledSculptor, look, stance), stance.isBlinking);

    return;
  }

  const addBody = isSitting ? addSittingBody : addStandingBody;
  addHead(scaledSculptor, look, addBody(scaledSculptor, look, stance), stance.isBlinking);
}
