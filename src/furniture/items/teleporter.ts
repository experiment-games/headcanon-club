import { shadeColour } from '../../drawing/colour';
import { COLOURS, DANCE_COLOURS } from '../../drawing/palette';
import { fillEllipse } from '../../drawing/pixels';
import type { FlatDefinition } from '../definition';

/** One for each state. Teleporters in the same colour are connected. */
const PAIR_COLOURS = [...DANCE_COLOURS, '#a5d64c'];

const RINGS_PER_SECOND = 0.8;

export default {
  name: 'Teleporter',
  category: 'fun',
  searchWords: 'portal beam travel door pad',
  width: 1,
  depth: 1,
  isFlat: true,
  isTeleporter: true,
  stateCount: PAIR_COLOURS.length,
  getLight: ({ state }) => ({ z: 4, radius: 36, colour: PAIR_COLOURS[state], intensity: 1, glowOnly: true }),
  draw({ context, fill, toScreen }, { now }, state) {
    const colour = PAIR_COLOURS[state];
    const shade = shadeColour(colour, -0.35);
    const [x, y] = toScreen(0.5, 0.5).map(Math.round);
    fill(0.02, COLOURS.dark);
    fill(0.08, COLOURS.metal);
    fillEllipse(context, x, y, 11, 5, COLOURS.dark);
    fillEllipse(context, x, y, 10, 4, shade);

    // A ring that grows from the middle to the edge
    const size = (now * RINGS_PER_SECOND) % 1;
    fillEllipse(context, x, y, Math.round(3 + size * 7), Math.round(1 + size * 3), colour);
    fillEllipse(context, x, y, Math.round(size * 8), Math.round(size * 3), shade);
    fillEllipse(context, x, y, 3, 1, shadeColour(colour, 0.6));

    // Another number of dots for every colour, for someone who can't tell the colours apart
    context.fillStyle = '#fffdf6';

    for (let i = 0; i <= state; i++) {
      const [dotX, dotY] = toScreen(0.9, 0.9 - i * 0.15).map(Math.round);
      context.fillRect(dotX, dotY - 1, 1, 1);
    }
  },
} satisfies FlatDefinition;
