import { shadeColour } from '../../drawing/colour';
import { drawLine, fillPolygon } from '../../drawing/pixels';
import type { Vector } from '../../types';
import type { FlatDefinition } from '../definition';

const LINE = '#fff6e4';
const FIELD = '#3f9aa6';
const KEY = '#e2755c';

const EDGE = 0.12;
const KEY_LENGTH = 1.6;
const KEY_WIDTH = 1.7;
const CIRCLE_RADIUS = 0.85;
const CIRCLE_STEPS = 28;

export default {
  name: 'Basketball court',
  category: 'sport',
  searchWords: 'floor field lines rug',
  width: 6,
  depth: 5,
  isFlat: true,
  // Both halves are the same, because there can be a hoop at either end.
  draw({ context, width, depth, toScreen, fill }) {
    const length = Math.max(width, depth);
    const breadth = Math.min(width, depth);

    /** A point along the long side of the court, and across it. */
    const toCourt = (along: number, across: number): Vector =>
      width >= depth ? toScreen(along, across) : toScreen(across, along);

    const drawPath = (points: Vector[]) => {
      points.slice(1).forEach((point, i) => drawLine(context, points[i], point, LINE));
    };

    const circle = Array.from({ length: CIRCLE_STEPS + 1 }, (_value, i) => {
      const angle = (i / CIRCLE_STEPS) * Math.PI * 2;

      return toCourt(length / 2 + Math.cos(angle) * CIRCLE_RADIUS, breadth / 2 + Math.sin(angle) * CIRCLE_RADIUS);
    });

    fill(0.03, shadeColour(FIELD, -0.35));
    fill(0.06, FIELD);
    fillPolygon(context, circle.slice(0, -1), shadeColour(FIELD, 0.16));

    for (const isFarEnd of [false, true]) {
      const fromEnd = (distance: number) => (isFarEnd ? length - distance : distance);
      const left = (breadth - KEY_WIDTH) / 2;
      const right = (breadth + KEY_WIDTH) / 2;
      const key = [
        toCourt(fromEnd(EDGE), left),
        toCourt(fromEnd(KEY_LENGTH), left),
        toCourt(fromEnd(KEY_LENGTH), right),
        toCourt(fromEnd(EDGE), right),
      ];
      fillPolygon(context, key, KEY);
      drawPath(key);
    }

    drawPath([
      toCourt(EDGE, EDGE),
      toCourt(length - EDGE, EDGE),
      toCourt(length - EDGE, breadth - EDGE),
      toCourt(EDGE, breadth - EDGE),
      toCourt(EDGE, EDGE),
    ]);
    drawPath([toCourt(length / 2, EDGE), toCourt(length / 2, breadth - EDGE)]);
    drawPath(circle);
  },
} satisfies FlatDefinition;
