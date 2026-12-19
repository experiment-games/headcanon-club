import { DANCE_COLOURS } from '../drawing/palette';
import type { Vector } from '../types';
import type { FurnitureLight, ShapeBuilder } from './definition';

/** One for each state, in every kind of teleporter. Those in the same colour are connected. */
export const PAIR_COLOURS = [...DANCE_COLOURS, '#a5d64c'];

const DOTS_PER_ROW = 3;

/** In tiles, which is 2 pixels on the screen. */
const DOT_DISTANCE = 0.125;

/** In pixels. */
const ROW_DISTANCE = 2;

export function getPairLight({ state }: { state: number }): FurnitureLight {
  return { z: 36, radius: 54, colour: PAIR_COLOURS[state], intensity: 0.6 };
}

/**
 * Paints dots on all four sides of the shape that was started last, which goes from `margin` to the same distance from
 * the other side of the tile. Every colour has another number of dots, for someone who can't tell the colours apart.
 */
export function addPairDots(
  { addMark }: ShapeBuilder,
  state: number,
  margin: number,
  top: number,
  colour: string,
): void {
  const dotCount = state + 1;

  for (let i = 0; i < dotCount; i++) {
    const row = Math.floor(i / DOTS_PER_ROW);
    const rowLength = Math.min(DOTS_PER_ROW, dotCount - row * DOTS_PER_ROW);
    const along = 0.5 + ((i % DOTS_PER_ROW) - (rowLength - 1) / 2) * DOT_DISTANCE;
    const z = top - row * ROW_DISTANCE;
    const spots: Vector[] = [
      [margin, along],
      [1 - margin, along],
      [along, margin],
      [along, 1 - margin],
    ];

    for (const [x, y] of spots) {
      addMark({ x, y, z }, 1, 1, colour);
    }
  }
}
