import { TILE_LENGTH } from '../../config';
import { shadeColour } from '../../drawing/colour';
import type { Sculptor } from '../../drawing/solids';
import type { Turn } from '../../drawing/turns';
import type { Point3D } from '../../types';
import { TUMBLE_FRAME_COUNT } from '../maze/drops';

// What fell through the grates of the night city and got stuck in the blobs, which they pop out once they had a snack.
// Each thing has a shape and a colour of its own, so that it can be told apart from a few pixels. They are built around
// their middle, so that they can tumble through the air.

export const LOST_THINGS = ['sock', 'duck', 'button', 'marble', 'key', 'mitten'] as const;

export type LostThing = (typeof LOST_THINGS)[number];

/** The colour of each thing, which a blob shows of the things in its jelly. */
export const LOST_COLOURS: Record<LostThing, string> = {
  sock: '#ef6f6c',
  duck: '#ffd84a',
  button: '#5ec8ff',
  marble: '#9fe7c4',
  key: '#e0a63c',
  mitten: '#b58cff',
};

/** Turns a thing that looks towards +x to the player. */
const TO_PLAYER = 45;

/** In tiles, for a pixel. */
const PIXEL = 1 / TILE_LENGTH;

const WHITE = '#fffdf6';
const DARK = '#2a2740';

type BuildThing = (sculptor: Sculptor, middle: Point3D) => void;

/** A striped sock, bent at the heel. */
function buildSock({ startShape, addBox, addMark }: Sculptor, { x, y, z }: Point3D): void {
  const colour = LOST_COLOURS.sock;
  startShape();
  addBox(x - 0.05, y - 0.12, z - 1, x + 0.05, y + 0.02, z + 6, colour, { bevel: 0.02 });
  addBox(x - 0.05, y - 0.02, z - 4, x + 0.05, y + 0.16, z + 1, colour, { bevel: 0.02 });
  addMark({ x: x + 0.05, y: y - 0.05, z: z + 3 }, 3, 1, WHITE);
  addMark({ x: x + 0.05, y: y - 0.05, z: z + 5 }, 3, 1, WHITE);
}

/** A rubber duck with an orange beak. */
function buildDuck({ startShape, addBall, addBox, addMark }: Sculptor, { x, y, z }: Point3D): void {
  const colour = LOST_COLOURS.duck;
  startShape();
  addBall({ x, y, z: z - 1 }, { x: 0.12, y: 0.16, z: 3.5 }, colour);
  addBall({ x: x + 0.05, y, z: z + 3.5 }, { x: 0.09, y: 0.09, z: 3 }, colour);
  addMark({ x: x + 0.13, y: y - 0.04, z: z + 4 }, 1, 1, DARK);
  addMark({ x: x + 0.13, y: y + 0.04, z: z + 4 }, 1, 1, DARK);
  startShape();
  addBox(x + 0.12, y - 0.04, z + 2, x + 0.2, y + 0.04, z + 3.5, '#ff8a3c');
}

/** A round button with four holes. */
function buildButton({ addCylinder, startShape, addMark, turnParts }: Sculptor, { x, y, z }: Point3D): void {
  const colour = LOST_COLOURS.button;
  startShape();
  turnParts({ x, y, z }, { forward: -90 }, () => addCylinder(x, y, 0.15, z - 1, z + 1, colour, { bevel: 0.03 }));

  for (const [across, up] of [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ]) {
    addMark({ x: x + PIXEL * 1.2, y: y + across * 0.04, z: z + up * 1 }, 1, 1, shadeColour(colour, -0.45));
  }
}

/** A glass marble with a swirl of colour in it. */
function buildMarble({ startShape, addBall, addMark }: Sculptor, { x, y, z }: Point3D): void {
  const colour = LOST_COLOURS.marble;
  startShape();
  addBall({ x, y, z }, { x: 0.14, y: 0.14, z: 3.4 }, colour);
  // The swirl, which bends through the glass
  addMark({ x: x + 0.13, y: y + 0.03, z: z + 0.5 }, 2, 1, '#ff6fae');
  addMark({ x: x + 0.12, y: y + 0.08, z: z - 0.5 }, 2, 1, '#ff6fae');
  addMark({ x: x + 0.13, y: y - 0.02, z: z - 1.5 }, 2, 1, '#ffd84a');
  addMark({ x: x + 0.1, y: y - 0.07, z: z + 2 }, 1, 1, WHITE);
}

/** An old key with a round bow and two teeth. */
function buildKey({ startShape, addBox, addCylinder, turnParts }: Sculptor, { x, y, z }: Point3D): void {
  const colour = LOST_COLOURS.key;
  startShape();
  turnParts({ x, y: y - 0.12, z }, { forward: -90 }, () => addCylinder(x, y - 0.12, 0.08, z - 0.8, z + 0.8, colour));
  startShape();
  addBox(x - 0.03, y - 0.06, z - 0.8, x + 0.03, y + 0.2, z + 0.8, colour);
  addBox(x - 0.03, y + 0.1, z - 3, x + 0.03, y + 0.13, z - 0.8, colour);
  addBox(x - 0.03, y + 0.16, z - 3, x + 0.03, y + 0.2, z - 0.8, colour);
}

/** A woolly mitten with its thumb out. */
function buildMitten({ startShape, addBall, addBox, addMark }: Sculptor, { x, y, z }: Point3D): void {
  const colour = LOST_COLOURS.mitten;
  startShape();
  addBall({ x, y: y + 0.03, z: z + 1.5 }, { x: 0.08, y: 0.13, z: 4.5 }, colour, {}, { squareness: 2.6 });
  addBall({ x, y: y - 0.13, z: z + 0.5 }, { x: 0.06, y: 0.07, z: 2.2 }, colour);
  startShape();
  addBox(x - 0.085, y - 0.09, z - 4.5, x + 0.085, y + 0.15, z - 2, WHITE, { bevel: 0.02 });
  addMark({ x: x + 0.08, y: y + 0.03, z: z + 2 }, 2, 1, shadeColour(colour, 0.35));
  addMark({ x: x + 0.08, y: y + 0.03, z: z }, 2, 1, shadeColour(colour, 0.35));
}

const BUILDERS: Record<LostThing, BuildThing> = {
  sock: buildSock,
  duck: buildDuck,
  button: buildButton,
  marble: buildMarble,
  key: buildKey,
  mitten: buildMitten,
};

/** Things that are flat look to the player and spin around like a coin. The others turn head over heels. */
const FLAT_THINGS: LostThing[] = ['button', 'key'];

function getTumble(thing: LostThing, frame: number): Turn {
  if (FLAT_THINGS.includes(thing)) {
    return { sideways: frame * 15, twist: TO_PLAYER + (frame * 180) / TUMBLE_FRAME_COUNT };
  }

  // Upright it isn't turned at all, which keeps its round parts smooth.
  return frame ? { sideways: (frame * 360) / TUMBLE_FRAME_COUNT, twist: TO_PLAYER } : { twist: TO_PLAYER };
}

/** Builds a lost thing around its middle, turned for a frame of its tumble. In frame 0 it is easiest to recognise. */
export function buildLostThing(sculptor: Sculptor, thing: LostThing, frame: number, middle: Point3D): void {
  sculptor.turnParts(middle, getTumble(thing, frame), () => BUILDERS[thing](sculptor, middle));
}
