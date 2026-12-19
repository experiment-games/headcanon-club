import { drawLine, fillPolygon } from '../../drawing/pixels';
import type { FloorSurface } from '../../drawing/floors';
import type { Vector } from '../../types';
import type { FlatDefinition } from '../definition';

const PAPER = '#ecd8a8';
const EDGE = '#5b3a20';
const SEA = '#b9d3c4';
const LAND = '#d6bb84';
const CROSS = '#cf3a2c';

/** The island and the route on it, as a part of the length and the width of the rug. */
const ISLAND: Vector[] = [
  [0.22, 0.4],
  [0.36, 0.2],
  [0.62, 0.18],
  [0.8, 0.34],
  [0.82, 0.62],
  [0.64, 0.82],
  [0.4, 0.8],
  [0.24, 0.64],
];
const ROUTE: Vector[] = [
  [0.3, 0.56],
  [0.42, 0.4],
  [0.54, 0.56],
  [0.68, 0.46],
];

function fillArea({ context, width, depth, toScreen }: FloorSurface, corners: Vector[], colour: string): void {
  const points = corners.map(([along, across]) => toScreen(along * width, across * depth));
  fillPolygon(context, points, colour);
}

export default {
  name: 'Treasure rug',
  category: 'decoration',
  searchWords: 'pirate carpet map floor island',
  foundAt: 'treasure',
  width: 3,
  depth: 2,
  isFlat: true,
  draw(floor) {
    const { context, width, depth, toScreen } = floor;
    floor.fill(0.05, EDGE);
    floor.fill(0.1, PAPER);
    floor.fill(0.22, EDGE);
    floor.fill(0.25, SEA);
    fillArea(floor, ISLAND, EDGE);
    fillArea(
      floor,
      ISLAND.map(([along, across]) => [0.5 + (along - 0.5) * 0.92, 0.5 + (across - 0.5) * 0.9]),
      LAND,
    );

    // A dotted line to the cross
    for (let i = 1; i < ROUTE.length; i++) {
      for (let step = 0; step < 4; step++) {
        const mix = (axis: 0 | 1) => ROUTE[i - 1][axis] + ((ROUTE[i][axis] - ROUTE[i - 1][axis]) * step) / 4;
        const [x, y] = toScreen(mix(0) * width, mix(1) * depth).map(Math.round);
        context.fillStyle = EDGE;
        context.fillRect(x, y, 2, 1);
      }
    }

    const [crossX, crossY] = toScreen(0.7 * width, 0.46 * depth).map(Math.round);

    for (const offset of [0, 1]) {
      drawLine(context, [crossX - 5 + offset, crossY - 3], [crossX + 5 + offset, crossY + 3], CROSS);
      drawLine(context, [crossX + 5 + offset, crossY - 3], [crossX - 5 + offset, crossY + 3], CROSS);
    }
  },
} satisfies FlatDefinition;
