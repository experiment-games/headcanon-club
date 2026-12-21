import { TILE_LENGTH } from '../../config';
import { shadeColour } from '../../drawing/colour';
import type { Sculptor } from '../../drawing/solids';
import type { Turn } from '../../drawing/turns';
import { addPole } from '../../furniture/beamShape';
import { INVENTOR, WAY_COLOURS } from '../../furniture/inventorShape';
import type { Point3D } from '../../types';

// The spare parts that robots shake out, which fill a blueprint. Each has a shape and a colour of its own, so that
// they can be told apart from a few pixels. They are built around their middle, so that they can tumble through the air.

export const SPARE_PARTS = ['cog', 'spring', 'bolt', 'plate', 'bulb', 'wire'] as const;

export type SparePart = (typeof SPARE_PARTS)[number];

/** How many frames it takes to tumble around once. */
export const TUMBLE_FRAME_COUNT = 4;

/** Where the middle of a part is, in pixels above the floor, when it lies still. */
export const PART_REST_HEIGHT = 5;

/** Turns a part that looks towards +x to the player. */
const TO_PLAYER = 45;

const DARK = '#2a2740';

type BuildPart = (sculptor: Sculptor, middle: Point3D) => void;

/** Adds a disc that stands upright and looks towards +x. Its thickness is in pixels. */
function addUprightDisc(
  { addCylinder, turnParts }: Sculptor,
  { x, y, z }: Point3D,
  radius: number,
  thickness: number,
  colour: string,
): void {
  turnParts({ x, y, z }, { forward: -90 }, () =>
    addCylinder(x, y, radius, z - thickness / 2, z + thickness / 2, colour),
  );
}

/** Paints the same pixels on the front and the back of a flat part. */
function addMarkOnBothFaces(
  { addMark }: Sculptor,
  { x, y, z }: Point3D,
  depth: number,
  [width, height]: [number, number],
  colour: string,
): void {
  for (const side of [-1, 1]) {
    addMark({ x: x + (side * depth) / TILE_LENGTH, y, z }, width, height, colour);
  }
}

/** An upright cog with six teeth and a hole for its axle. */
const buildCog: BuildPart = (sculptor, middle) => {
  const { startShape, addBox, turnParts } = sculptor;
  const { x, y, z } = middle;
  const radius = 0.15;
  const reach = radius * TILE_LENGTH;
  startShape();

  for (let tooth = 0; tooth < 6; tooth++) {
    turnParts(middle, { sideways: tooth * 60 }, () =>
      addBox(x - 0.05, y - 0.05, z + reach * 0.6, x + 0.05, y + 0.05, z + reach + 1.8, INVENTOR.brass),
    );
  }

  addUprightDisc(sculptor, middle, radius, 2, INVENTOR.brass);
  addMarkOnBothFaces(sculptor, middle, 1, [2, 2], DARK);
};

/** A red coil that stands upright. */
const buildSpring: BuildPart = ({ startShape, addCylinder }, { x, y, z }) => {
  const turns = 3;
  const bottom = z - 4.5;
  startShape();
  addCylinder(x, y, 0.055, bottom, bottom + 9, shadeColour(INVENTOR.red, -0.5));

  for (let turn = 0; turn < turns; turn++) {
    const ring = bottom + (turn * 7.4) / (turns - 1);
    addCylinder(x, y, 0.115, ring, ring + 1.6, turn % 2 ? shadeColour(INVENTOR.red, 0.12) : INVENTOR.red);
  }
};

const buildBolt: BuildPart = ({ startShape, addBox, addCylinder, addMark }, { x, y, z }) => {
  startShape();
  addCylinder(x, y, 0.05, z - 4.5, z + 2, INVENTOR.steel, { taper: 0.01 });

  for (const thread of [-3.5, -1.5, 0.5]) {
    for (const side of [-1, 1]) {
      addMark({ x: x + side * 0.05, y, z: z + thread }, 2, 1, shadeColour(INVENTOR.steel, -0.35));
    }
  }

  startShape();
  addBox(x - 0.11, y - 0.11, z + 2, x + 0.11, y + 0.11, z + 4.8, INVENTOR.paleBrass, { chamfer: 0.045, bevel: 0.03 });
};

/** A square piece of copper with a rivet in every corner. */
const buildPlate: BuildPart = (sculptor, middle) => {
  const { x, y, z } = middle;
  sculptor.startShape();
  sculptor.addBox(x - 0.04, y - 0.17, z - 3.8, x + 0.04, y + 0.17, z + 3.8, INVENTOR.copper);

  for (const side of [-1, 1]) {
    for (const height of [-2.4, 2.4]) {
      addMarkOnBothFaces(sculptor, { x, y: y + side * 0.11, z: z + height }, 0.8, [1, 1], INVENTOR.paleBrass);
    }
  }
};

const buildBulb: BuildPart = ({ startShape, addBall, addCylinder, addMark }, { x, y, z }) => {
  startShape();
  addCylinder(x, y, 0.035, z - 5, z - 4, INVENTOR.iron);
  addCylinder(x, y, 0.065, z - 4, z - 1, INVENTOR.steel);
  addMark({ x: x + 0.065, y, z: z - 2.5 }, 3, 1, shadeColour(INVENTOR.steel, -0.35));
  addMark({ x: x - 0.065, y, z: z - 2.5 }, 3, 1, shadeColour(INVENTOR.steel, -0.35));
  startShape();
  addBall({ x, y, z: z + 1.6 }, { x: 0.14, y: 0.14, z: 3.6 }, INVENTOR.lampOn, {}, { squareness: 2, chin: 0.35 });
  addMark({ x: x + 0.1, y: y + 0.1, z: z + 2.6 }, 1, 2, '#ffffff', [-2, -1]);
};

/** A roll of blue wire with a loose end. */
const buildWire: BuildPart = (sculptor, { x, y, z }) => {
  const corners = 8;
  const radius = 0.15;
  const at = (corner: number, reach = radius): Point3D => {
    const angle = (corner / corners) * Math.PI * 2;

    return { x, y: y + Math.cos(angle) * reach, z: z + Math.sin(angle) * reach * TILE_LENGTH };
  };

  sculptor.startShape();

  for (let corner = 0; corner < corners; corner++) {
    addPole(sculptor, [at(corner), at(corner + 1)], 0.042, WAY_COLOURS[0]);
    sculptor.addBall(at(corner), { x: 0.042, y: 0.042, z: 0.85 }, WAY_COLOURS[0]);
  }

  addPole(sculptor, [at(5), at(6.4, radius * 1.7)], 0.03, WAY_COLOURS[0]);
  sculptor.startShape();
  sculptor.addBall(at(6.4, radius * 1.7), { x: 0.045, y: 0.045, z: 0.9 }, INVENTOR.paleBrass);
};

const BUILDERS: Record<SparePart, BuildPart> = {
  cog: buildCog,
  spring: buildSpring,
  bolt: buildBolt,
  plate: buildPlate,
  bulb: buildBulb,
  wire: buildWire,
};

/** Parts that are flat look to the player and spin around like a coin. The others turn head over heels. */
const FLAT_PARTS: SparePart[] = ['cog', 'plate', 'wire'];

function getTumble(part: SparePart, frame: number): Turn {
  if (FLAT_PARTS.includes(part)) {
    // Half a turn, because the back of a flat part looks like its front.
    return { sideways: frame * 15, twist: TO_PLAYER + (frame * 180) / TUMBLE_FRAME_COUNT };
  }

  // Standing upright it isn't turned at all, which keeps its round parts smooth.
  return frame ? { sideways: (frame * 360) / TUMBLE_FRAME_COUNT, twist: TO_PLAYER } : {};
}

/** Builds a spare part around its middle, turned for a frame of its tumble. In frame 0 it is easiest to recognise. */
export function buildSparePart(sculptor: Sculptor, part: SparePart, frame: number, middle: Point3D): void {
  sculptor.turnParts(middle, getTumble(part, frame), () => BUILDERS[part](sculptor, middle));
}
