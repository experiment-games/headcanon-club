import { shadeColour } from '../../drawing/colour';
import { drawLine, fillPolygon } from '../../drawing/pixels';
import type { Vector } from '../../types';
import type { FlatDefinition } from '../definition';

const TRACK = '#c95b48';
const LINE = '#fff6e4';

export default {
  name: 'Running track',
  category: 'sport',
  searchWords: 'race lane floor run athletics',
  width: 2,
  depth: 1,
  isFlat: true,
  // Nothing is drawn at the short ends, so that pieces behind each other form one lane.
  draw({ context, width, depth, toScreen, fill }) {
    const toLane = (along: number, across: number): Vector =>
      width > depth ? toScreen(along, across) : toScreen(across, along);

    fill(0, TRACK);
    fillPolygon(context, [toLane(0, 0.3), toLane(2, 0.3), toLane(2, 0.7), toLane(0, 0.7)], shadeColour(TRACK, 0.07));
    drawLine(context, toLane(0, 0), toLane(2, 0), LINE);
    drawLine(context, toLane(0, 1), toLane(2, 1), LINE);
  },
} satisfies FlatDefinition;
