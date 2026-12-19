import type { Vector } from '../types';
import type { ShapeBuilder } from './definition';

/** A square sail that hangs across a ship that points towards +x. The wind blows it forward. */
export interface Sail {
  /** Where its edges are along x, and where its middle is along y. In tiles. */
  x: number;
  y: number;
  halfWidth: number;
  bottom: number;
  top: number;
  /** How far the wind blows its middle forward, in tiles. */
  belly: number;
}

const THICKNESS = 0.05;

/** Where the cloth bends: across from -1 to 1, and up from 0 to 1. Between the middle ones it is flat. */
const ACROSS = [-1, -0.88, -0.74, -0.6, 0.6, 0.74, 0.88, 1];
const UP = [0, 0.06, 0.13, 0.2, 0.8, 0.87, 0.94, 1];

/** How far the cloth has come forward at a distance from an edge, as a part of where it is flat. */
function getBulge(distance: number, flatFrom: number): number {
  return Math.sin((Math.min(1, distance / flatFrom) * Math.PI) / 2);
}

/** Where the front of the flat middle of a sail is along x, to paint something on it. */
export function getSailFront({ x, belly }: Sail): number {
  return x + belly + THICKNESS;
}

/** Adds the cloth of a sail. Start a shape first. */
export function addSail({ addPrism }: ShapeBuilder, sail: Sail, colour: string): void {
  const { x, y, halfWidth, bottom, top, belly } = sail;
  const getX = (across: number, up: number) =>
    x + belly * getBulge(1 - Math.abs(across), 0.4) * getBulge(Math.min(up, 1 - up), 0.2);

  for (let row = 0; row < UP.length - 1; row++) {
    for (let column = 0; column < ACROSS.length - 1; column++) {
      const [left, right] = [ACROSS[column], ACROSS[column + 1]];

      const [lower, upper] = [UP[row], UP[row + 1]].map((up): Vector[] => {
        const [leftX, rightX] = [getX(left, up), getX(right, up)];

        return [
          [leftX, y + left * halfWidth],
          [rightX, y + right * halfWidth],
          [rightX + THICKNESS, y + right * halfWidth],
          [leftX + THICKNESS, y + left * halfWidth],
        ];
      });
      addPrism(lower, upper, bottom + UP[row] * (top - bottom), bottom + UP[row + 1] * (top - bottom), colour);
    }
  }
}
