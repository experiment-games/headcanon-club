import { shadeColour } from '../../drawing/colour';
import { COLOURS } from '../../drawing/palette';
import type { SolidDefinition } from '../definition';

const ROPE = '#e3cd9d';
const POST_HEIGHT = 34;

/** The cloth goes from one end to the other in strips, and hangs lowest in the middle. */
const STRIP_COUNT = 18;
const CLOTH = { start: 0.26, end: 1.74, lowest: 10, highest: 24, halfWidth: 0.32 };

/** How far it is from the middle to the end, from 0 to 1. */
function getDistance(y: number): number {
  return Math.abs(y - 1) / (CLOTH.end - 1);
}

function getClothHeight(y: number): number {
  return Math.round(CLOTH.lowest + (CLOTH.highest - CLOTH.lowest) * getDistance(y) ** 2.6);
}

/** The cloth is gathered at its ends. */
function getClothHalfWidth(y: number): number {
  return CLOTH.halfWidth * (1 - 0.75 * getDistance(y) ** 3);
}

export default {
  name: 'Hammock',
  category: 'seats',
  searchWords: 'pirate ship bed swing beach',
  foundAt: 'treasure',
  width: 1,
  depth: 2,
  seats: [
    [0, 0],
    [0, 1],
  ],
  seatHeight: 12,
  build({ startShape, addBox, addCylinder }) {
    for (const y of [0.09, 1.91]) {
      startShape();
      addBox(0.2, y - 0.05, 0, 0.8, y + 0.05, 3, COLOURS.darkWood, { bevel: 0.02 });
      startShape();
      addCylinder(0.5, y, 0.065, 3, POST_HEIGHT, COLOURS.wood);
      startShape();
      addCylinder(0.5, y, 0.08, CLOTH.highest - 1, CLOTH.highest + 4, ROPE);
    }

    // Ropes from the posts to the cloth
    for (const [start, end] of [
      [0.14, CLOTH.start],
      [CLOTH.end, 1.86],
    ]) {
      startShape();
      addBox(0.47, start, CLOTH.highest, 0.53, end, CLOTH.highest + 3, ROPE);
    }

    startShape();
    const length = (CLOTH.end - CLOTH.start) / STRIP_COUNT;

    for (let i = 0; i < STRIP_COUNT; i++) {
      const start = CLOTH.start + i * length;
      const height = getClothHeight(start + length / 2);
      const next = Math.max(getClothHeight(start - length / 2), getClothHeight(start + length * 1.5));
      const colour = Math.floor(i / 2) % 2 ? COLOURS.cream : COLOURS.coral;

      // A strip reaches up to the next one, so that there are no holes where the cloth is steep.
      const halfWidth = getClothHalfWidth(start + length / 2);
      const top = Math.max(height + 2, next + 1);
      addBox(0.52 - halfWidth, start, height, 0.52 + halfWidth, start + length, top, colour);
    }

    // The edge at the back is a bit higher, to lean against.
    startShape('back');

    for (let i = 3; i < STRIP_COUNT - 3; i++) {
      const start = CLOTH.start + i * length;
      const height = getClothHeight(start + length / 2);
      const colour = Math.floor(i / 2) % 2 ? COLOURS.cream : COLOURS.coral;
      const edge = 0.52 - getClothHalfWidth(start + length / 2);
      addBox(edge - 0.04, start, height + 1, edge + 0.02, start + length, height + 6, shadeColour(colour, -0.08));
    }
  },
} satisfies SolidDefinition;
