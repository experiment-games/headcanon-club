import type { Furniture, Point } from '../types';
import { CATALOGUE } from './catalogue';
import { getFootprint } from './geometry';

/** The middle of a placed piece, as the position of a tile. It can be halfway two of them. */
export function getMiddle({ type, x, y, rotation }: Furniture): Point {
  const { width, depth } = getFootprint(CATALOGUE[type], rotation);

  return { x: x + (width - 1) / 2, y: y + (depth - 1) / 2 };
}
