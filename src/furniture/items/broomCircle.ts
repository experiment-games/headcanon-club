import { drawLine, fillPolygon } from '../../drawing/pixels';
import type { Vector } from '../../types';
import type { FlatDefinition } from '../definition';

const MIDDLE = 2.5;
const RING_POINTS = 48;
const STONE = '#c9c3dc';
const STONE_SHADOW = '#7f7999';

const INK = '#1b1730';
const STRAW = '#ffc94d';
const STRAW_SHADOW = '#c98a34';

/** How far the outline of the broom sticks out, in tiles. */
const OUTLINE = 0.08;

/**
 * The parts of a broom that lies on the lawn, with the end of its handle towards the lake. Each goes from one y to
 * another, and is this wide to both sides of the middle there.
 */
const BROOM_PARTS = [
  { startY: 2.35, endY: 4, startWidth: 0.08, endWidth: 0.08, colour: '#b9733f' },
  { startY: 1.05, endY: 2.15, startWidth: 0.46, endWidth: 0.17, colour: STRAW },
  { startY: 2.1, endY: 2.4, startWidth: 0.17, endWidth: 0.14, colour: '#ee6a5b' },
];

/** Where the lines between the straws are, as a part of the width. */
const STRAWS = [-0.55, 0, 0.55];

/** Stones in a circle on the lawn around a broom, where the flights start. */
export default {
  name: 'Broom circle',
  category: 'scenery',
  width: 5,
  depth: 5,
  isFlat: true,
  draw({ context, toScreen }) {
    const getPoint = (angle: number, distance: number) =>
      toScreen(MIDDLE + Math.cos(angle) * distance, MIDDLE + Math.sin(angle) * distance).map(Math.round) as Vector;

    for (const distance of [2.2, 1.5]) {
      for (let i = 0; i < RING_POINTS; i++) {
        const [x, y] = getPoint((i / RING_POINTS) * Math.PI * 2, distance);
        const isWide = i % 2 === 0;
        context.fillStyle = STONE_SHADOW;
        context.fillRect(x - 2, y, isWide ? 5 : 3, 2);
        context.fillStyle = STONE;
        context.fillRect(x - 2, y - 1, isWide ? 5 : 3, 2);
      }
    }

    const fillPart = (
      { startY, endY, startWidth, endWidth }: (typeof BROOM_PARTS)[number],
      edge: number,
      colour: string,
    ) =>
      fillPolygon(
        context,
        [
          toScreen(MIDDLE - startWidth - edge, startY - edge),
          toScreen(MIDDLE + startWidth + edge, startY - edge),
          toScreen(MIDDLE + endWidth + edge, endY + edge),
          toScreen(MIDDLE - endWidth - edge, endY + edge),
        ],
        colour,
      );

    BROOM_PARTS.forEach((part) => fillPart(part, OUTLINE, INK));
    BROOM_PARTS.forEach((part) => fillPart(part, 0, part.colour));

    const [, brush] = BROOM_PARTS;

    for (const side of STRAWS) {
      const start = toScreen(MIDDLE + side * brush.startWidth, brush.startY);
      drawLine(context, start, toScreen(MIDDLE + side * brush.endWidth, brush.endY - 0.3), STRAW_SHADOW);
    }
  },
} satisfies FlatDefinition;
