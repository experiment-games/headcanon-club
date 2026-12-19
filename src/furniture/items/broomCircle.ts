import { drawLine } from '../../drawing/pixels';
import type { Vector } from '../../types';
import type { FlatDefinition } from '../definition';

const MIDDLE = 2.5;
const RING_POINTS = 48;
const STONE = '#c9c3dc';
const STONE_SHADOW = '#7f7999';
const ARROW = '#ffc94d';

/** Stones in a circle on the lawn, with an arrow that points at the sky over the lake. */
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

    for (const side of [0, 1]) {
      const tip = toScreen(MIDDLE + 0.8, MIDDLE + 0.8);
      drawLine(context, [tip[0], tip[1] - side], [tip[0] - 12, tip[1] - 8 - side], ARROW);
      drawLine(context, [tip[0], tip[1] - side], [tip[0] + 12, tip[1] - 8 - side], ARROW);
      const tail = toScreen(MIDDLE - 0.7, MIDDLE - 0.7);
      drawLine(context, [tail[0] + side, tail[1]], [tip[0] + side, tip[1]], ARROW);
    }
  },
} satisfies FlatDefinition;
