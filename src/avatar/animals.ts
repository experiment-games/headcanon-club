import { shadeColour } from '../drawing/colour';
import type { BallForm, Sculptor } from '../drawing/solids';
import type { AnimalLook, Point3D } from '../types';

export type AnimalPose = 'sit' | 'stand' | 'walk';

/** How many frames each pose takes before it repeats. */
export const ANIMAL_FRAME_COUNTS: Record<AnimalPose, number> = {
  // The tail goes from one side to the other.
  sit: 2,
  stand: 2,
  // Two steps
  walk: 4,
};

/** Every combination is a sprite of its own. */
export interface AnimalStance {
  pose: AnimalPose;
  frame: number;
  isBlinking: boolean;
}

type Species = AnimalLook['species'];

/** Compared to the measures below, which are those of a medium animal. */
const SIZES: Record<Species, number> = { cat: 0.98, dog: 1.16, rabbit: 0.86 };
const LEG_HEIGHTS: Record<Species, number> = { cat: 5, dog: 5.5, rabbit: 3 };

const DARK = '#2a2740';
const PINK = '#f08bb8';
const HEAD_RADII: Point3D = { x: 0.18, y: 0.19, z: 5 };
const SOFT: BallForm = { squareness: 2.5 };
const ROUND_LIMB = { chamfer: 0.025 };

/** Where the middle of the limbs is, in tiles. */
const LEG_SIDES = [0.41, 0.59];
const LEG_RADIUS = 0.05;

type AnimalSculptor = Pick<Sculptor, 'startShape' | 'addBox' | 'addBall' | 'addCylinder' | 'addMark' | 'turnParts'>;

/** Makes everything that is added larger or smaller, compared to the middle of the tile. */
function scaleSculptor(sculptor: Sculptor, size: number): AnimalSculptor {
  const scale = (position: number) => 0.5 + (position - 0.5) * size;
  const scalePoint = ({ x, y, z }: Point3D): Point3D => ({ x: scale(x), y: scale(y), z: z * size });

  return {
    startShape: sculptor.startShape,
    addBox: (minX, minY, minZ, maxX, maxY, maxZ, colour, shape) =>
      sculptor.addBox(scale(minX), scale(minY), minZ * size, scale(maxX), scale(maxY), maxZ * size, colour, shape),
    addBall: (centre, { x, y, z }, colour, cut, form) =>
      sculptor.addBall(scalePoint(centre), { x: x * size, y: y * size, z: z * size }, colour, cut, form),
    addCylinder: (x, y, radius, minZ, maxZ, colour, shape) =>
      sculptor.addCylinder(scale(x), scale(y), radius * size, minZ * size, maxZ * size, colour, shape),
    addMark: (point, ...details) => sculptor.addMark(scalePoint(point), ...details),
    turnParts: (pivot, turn, addParts) => sculptor.turnParts(scalePoint(pivot), turn, addParts),
  };
}

function addEars({ startShape, addBox, addBall, addMark }: AnimalSculptor, look: AnimalLook, head: Point3D): void {
  for (const side of [-1, 1]) {
    const y = head.y + side * 0.11;
    startShape();

    if (look.species === 'cat') {
      addBox(head.x - 0.06, y - 0.065, head.z + 2.5, head.x + 0.05, y + 0.065, head.z + 8.5, look.ears, {
        taper: [0.04, 0.05],
      });
      addMark({ x: head.x + 0.04, y, z: head.z + 5.5 }, 1, 2, PINK);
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

function addHead(sculptor: AnimalSculptor, look: AnimalLook, head: Point3D, isBlinking: boolean): void {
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
  look: AnimalLook,
  root: Point3D,
  side: number,
): void {
  const { x, y, z } = root;
  startShape();

  if (look.species === 'rabbit') {
    addBall({ x: x - 0.02, y, z }, { x: 0.08, y: 0.08, z: 2 }, look.light);

    return;
  }

  const isDog = look.species === 'dog';
  const length = isDog ? 6 : 9;
  turnParts(root, { forward: isDog ? 38 : 26, sideways: side * (isDog ? 32 : 14) }, () => {
    addBox(x - 0.035, y - 0.035, z - 1, x + 0.035, y + 0.035, z + length - 2, look.fur);
    addBox(x - 0.035, y - 0.035, z + length - 2, x + 0.035, y + 0.035, z + length, isDog ? look.light : look.ears);
  });
}

function addCollar({ startShape, addCylinder, addMark }: AnimalSculptor, look: AnimalLook, neck: Point3D): void {
  startShape();
  addCylinder(neck.x, neck.y, 0.135, neck.z, neck.z + 1.6, look.collar);
  addMark({ x: neck.x + 0.13, y: neck.y, z: neck.z + 0.5 }, 1, 2, '#ffc94d');
}

function addStandingBody(sculptor: AnimalSculptor, look: AnimalLook, { pose, frame }: AnimalStance): Point3D {
  const { startShape, addBox, addBall } = sculptor;
  const legHeight = LEG_HEIGHTS[look.species];

  for (const [i, x] of [0.35, 0.65].entries()) {
    for (const [j, y] of LEG_SIDES.entries()) {
      // Legs that are across from each other move together.
      const phase = ((frame + (i === j ? 0 : 2)) / ANIMAL_FRAME_COUNTS.walk) * Math.PI * 2;
      const forward = pose === 'walk' ? Math.sin(phase) * 0.07 : 0;
      const lift = pose === 'walk' ? Math.max(0, Math.cos(phase)) * 1.6 : 0;
      const legX = x + forward;
      startShape();
      addBox(
        legX - LEG_RADIUS,
        y - LEG_RADIUS,
        lift,
        legX + LEG_RADIUS,
        y + LEG_RADIUS,
        lift + 2,
        look.light,
        ROUND_LIMB,
      );
      addBox(
        legX - LEG_RADIUS,
        y - LEG_RADIUS,
        lift + 2,
        legX + LEG_RADIUS,
        y + LEG_RADIUS,
        legHeight + 3,
        look.fur,
        ROUND_LIMB,
      );
    }
  }

  startShape();
  addBall({ x: 0.5, y: 0.5, z: legHeight + 3.5 }, { x: 0.27, y: 0.165, z: 4.2 }, look.fur, {}, SOFT);
  startShape();
  addBall({ x: 0.68, y: 0.5, z: legHeight + 3.2 }, { x: 0.1, y: 0.11, z: 3 }, look.light);
  addTail(sculptor, look, { x: 0.27, y: 0.5, z: legHeight + 5 }, frame % 2 ? 1 : -1);
  addCollar(sculptor, look, { x: 0.67, y: 0.5, z: legHeight + 6 });

  return { x: 0.72, y: 0.5, z: legHeight + 11 };
}

function addSittingBody(sculptor: AnimalSculptor, look: AnimalLook, { frame }: AnimalStance): Point3D {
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
  const scaledSculptor = scaleSculptor(sculptor, SIZES[look.species]);
  const addBody = stance.pose === 'sit' ? addSittingBody : addStandingBody;
  const head = addBody(scaledSculptor, look, stance);
  addHead(scaledSculptor, look, head, stance.isBlinking);
}
