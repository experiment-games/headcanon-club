import { shadeColour } from '../../drawing/colour';
import { fillPolygon } from '../../drawing/pixels';
import type { FlatDefinition } from '../definition';

const STONE = '#c2bcd3';
const STEP_COUNT = 5;

/** How much of a step is its upright side, which is dark. */
const RISER = 0.3;

/** Steps that go down along x. The ground is flat, so only their shade shows that. */
export default {
  name: 'Stone steps',
  category: 'scenery',
  width: 2,
  depth: 3,
  isFlat: true,
  draw({ context, toScreen, width, depth }) {
    const length = width / STEP_COUNT;

    for (let i = 0; i < STEP_COUNT; i++) {
      const start = i * length;
      const edge = start + length * (1 - RISER);
      const shade = 0.12 - i * 0.07;
      const fill = (from: number, to: number, colour: string) =>
        fillPolygon(context, [toScreen(from, 0), toScreen(to, 0), toScreen(to, depth), toScreen(from, depth)], colour);
      fill(start, edge, shadeColour(STONE, shade));
      fill(edge, start + length, shadeColour(STONE, -0.45));
    }
  },
} satisfies FlatDefinition;
