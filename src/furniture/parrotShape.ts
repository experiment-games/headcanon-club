import { shadeColour } from '../drawing/colour';
import { COLOURS } from '../drawing/palette';
import type { Point3D } from '../types';
import type { ShapeBuilder } from './definition';

interface ParrotColours {
  body: string;
  wings: string;
  edge: string;
}

const FACE = '#fffdf6';
const BEAK = '#ffd166';
const BEAK_TIP = '#4a3f58';
const FOOT = '#7d748c';
const TONGUE = '#e2574c';

/** How the parrot moves: how far its head goes up and to the front, and whether its wings are up, per frame. */
const FRAMES = [
  { up: 0, forward: 0, isFlapping: false },
  { up: 0, forward: 0, isFlapping: false },
  { up: 1, forward: 0.03, isFlapping: false },
  { up: 0, forward: 0, isFlapping: false },
  { up: 1, forward: 0.03, isFlapping: false },
  { up: 0, forward: 0, isFlapping: true },
  { up: 1, forward: 0, isFlapping: false },
  { up: 0, forward: 0, isFlapping: true },
];

export const PARROT_FRAME_COUNT = FRAMES.length;
export const PARROT_FRAMES_PER_SECOND = 3;

/** It talks with its whole body: in turn with its beak open, and with its wings up. */
function getTalkingFrame(frame: number): (typeof FRAMES)[number] {
  return { up: frame % 2, forward: 0.03, isFlapping: frame % 4 < 2 };
}

/** Adds a parrot that looks towards +x. Its feet are at the given point. */
export function addParrot(
  { startShape, addBox, addBall, addMark, turnParts }: ShapeBuilder,
  feet: Point3D,
  { body, wings, edge }: ParrotColours,
  frame: number,
  isTalking: boolean,
): void {
  const { up, forward, isFlapping } = isTalking ? getTalkingFrame(frame) : FRAMES[frame];

  /** How far the upper part of its beak goes up, in pixels. */
  const gape = isTalking && frame % 2 === 0 ? 2 : 0;
  const { x, y, z } = feet;

  // Long tail feathers, with shorter ones over them
  turnParts({ x: x - 0.1, y, z: z + 4 }, { forward: 26 }, () => {
    startShape();
    addBox(x - 0.17, y - 0.07, z - 10, x - 0.11, y + 0.07, z + 4, wings, { taper: [0, -0.02] });
    startShape();
    addBox(x - 0.2, y - 0.045, z - 3, x - 0.14, y + 0.045, z + 5, shadeColour(body, -0.1));
  });

  startShape();

  for (const side of [-1, 1]) {
    addBox(x - 0.03, y + side * 0.07 - 0.03, z, x + 0.11, y + side * 0.07 + 0.03, z + 1.5, FOOT);
  }

  startShape();
  addBall({ x: x - 0.01, y, z: z + 7 }, { x: 0.17, y: 0.16, z: 6.5 }, body, undefined, { squareness: 2.3, chin: 0.3 });

  // Folded wings in three colours, from the shoulder down
  for (const side of [-1, 1]) {
    const shoulder = { x: x - 0.04, y: y + side * 0.14, z: z + 11 };
    turnParts(shoulder, { sideways: side * (isFlapping ? -112 : -10) }, () => {
      const [inside, outside] = [shoulder.y - 0.03, shoulder.y + 0.03];
      startShape();
      addBox(shoulder.x - 0.12, inside, shoulder.z - 10, shoulder.x + 0.02, outside, shoulder.z - 6, wings, {
        taper: [-0.02, 0],
      });
      addBox(shoulder.x - 0.14, inside, shoulder.z - 6, shoulder.x + 0.05, outside, shoulder.z - 3, edge);
      addBox(
        shoulder.x - 0.13,
        inside,
        shoulder.z - 3,
        shoulder.x + 0.07,
        outside,
        shoulder.z,
        shadeColour(body, -0.1),
        {
          bevel: 0.02,
        },
      );
    });
  }

  const head = { x: x + 0.07 + forward, y, z: z + 15 + up };
  startShape();
  addBall(head, { x: 0.155, y: 0.155, z: 4.6 }, body);

  for (const side of [-1, 1]) {
    const cheek = { x: head.x + 0.07, y: head.y + side * 0.13, z: head.z + 0.5 };
    addMark(cheek, 3, 3, FACE);
    addMark(cheek, 1, 1, COLOURS.dark);
  }

  // A beak with a hook
  startShape();
  addBox(head.x + 0.1, head.y - 0.05, head.z - 2 + gape, head.x + 0.26, head.y + 0.05, head.z + 1.5 + gape, BEAK, {
    taper: [0.03, 0.01],
  });
  addBox(head.x + 0.18, head.y - 0.04, head.z - 4 + gape, head.x + 0.25, head.y + 0.04, head.z - 2 + gape, BEAK_TIP);

  if (gape) {
    startShape();
    addBox(head.x + 0.1, head.y - 0.05, head.z - 4, head.x + 0.2, head.y + 0.05, head.z - 1, TONGUE);
    addBox(head.x + 0.1, head.y - 0.05, head.z - 6, head.x + 0.22, head.y + 0.05, head.z - 4, BEAK);
  }

  // Feathers that stand up on its head
  turnParts({ x: head.x - 0.04, y: head.y, z: head.z + 3 }, { forward: 20 }, () => {
    startShape();
    addBox(head.x - 0.1, head.y - 0.03, head.z + 3, head.x + 0.02, head.y + 0.03, head.z + 7, edge, {
      taper: [0.03, 0.01],
    });
  });
}
