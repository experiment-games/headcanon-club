import { ICON_SIZE, listIconPixels } from '../../drawing/icons';
import { shadeColour } from '../../drawing/colour';
import { NEON } from '../cityShape';
import type { WallDefinition } from '../definition';

const BOARD = { left: 0.06, right: 1.44, bottom: 42, top: 66 };

/** The size of a dot: across in tiles, and in height in pixels. */
const DOT = { across: 0.125, height: 2 };

/** The colours of the tubes, by those of the icon. Everything else is glass. */
const TUBES: Record<string, string> = { '#1b1730': NEON.amber, '#a8683a': NEON.pink, '#fffdf6': '#fffdf6' };

/** The sign of the detective agency, made of tubes of light. */
export default {
  name: 'Neon magnifying glass',
  category: 'scenery',
  isOnWall: true,
  width: 0,
  depth: 1.5,
  bottom: BOARD.bottom,
  top: BOARD.top,
  getLight: () => ({ z: 54, radius: 62, colour: NEON.amber, intensity: 0.75 }),
  draw(wall) {
    const { left, right, bottom, top } = BOARD;
    wall.fill(left, right, bottom, top, '#1d1938');
    wall.fill(left + 0.06, right - 0.06, bottom + 1, top - 1, '#2a2550');
    const start = (left + right - ICON_SIZE * DOT.across) / 2;

    for (const { x, y, colour } of listIconPixels('magnifier')) {
      const tube = TUBES[colour] ?? '#3c4f86';
      const dotLeft = start + x * DOT.across;
      const dotTop = top - 3 - y * DOT.height;
      wall.fill(dotLeft, dotLeft + DOT.across, dotTop - DOT.height - 1, dotTop - DOT.height, shadeColour(tube, -0.4));
      wall.fill(dotLeft, dotLeft + DOT.across, dotTop - DOT.height, dotTop, tube);
    }
  },
} satisfies WallDefinition;
