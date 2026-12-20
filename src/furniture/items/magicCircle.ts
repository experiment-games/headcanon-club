import { fillEllipse } from '../../drawing/pixels';
import type { Vector } from '../../types';
import type { FlatDefinition } from '../definition';

const MIDDLE = 2.5;
const FLOOR = '#3b2f73';
const LINE = '#b79cff';
const LIGHT = '#e6dcff';
const RING_POINTS = 220;
const DOT_COUNT = 12;

/** How many dots light up at the same time, and how many times per second they move on. */
const LIT_DOTS = 3;
const STEPS_PER_SECOND = 3;

/** The width of a circle on the screen is that of a tile from corner to corner, and half of that high. */
function getSize(radius: number): Vector {
  return [Math.round(radius * 16 * Math.SQRT2), Math.round(radius * 8 * Math.SQRT2)];
}

/** Shows where the spell of the cauldron goes. Nobody gets it without stepping in here. */
export default {
  category: 'scenery',
  width: 5,
  depth: 5,
  isFlat: true,
  isMagicCircle: true,
  draw({ context, toScreen }) {
    const [middleX, middleY] = toScreen(MIDDLE, MIDDLE).map(Math.round);
    const drawRing = (radius: number, colour: string) => {
      const [width, height] = getSize(radius);
      context.fillStyle = colour;

      for (let i = 0; i < RING_POINTS; i++) {
        const angle = (i / RING_POINTS) * Math.PI * 2;
        context.fillRect(
          Math.round(middleX + Math.cos(angle) * width),
          Math.round(middleY + Math.sin(angle) * height),
          2,
          1,
        );
      }
    };

    const [width, height] = getSize(2.45);
    fillEllipse(context, middleX, middleY, width, height, FLOOR);
    drawRing(2.4, LINE);
    drawRing(2.3, LINE);
    drawRing(1.75, LINE);
  },
  drawMoving({ context, toScreen }, { now }) {
    const [middleX, middleY] = toScreen(MIDDLE, MIDDLE).map(Math.round);
    const step = Math.floor(now * STEPS_PER_SECOND);

    for (let i = 0; i < DOT_COUNT; i++) {
      const angle = (i / DOT_COUNT) * Math.PI * 2;
      const [dotWidth, dotHeight] = getSize(2.03);
      const isLit = (i + step) % (DOT_COUNT / LIT_DOTS) === 0;
      const x = Math.round(middleX + Math.cos(angle) * dotWidth);
      const y = Math.round(middleY + Math.sin(angle) * dotHeight);
      fillEllipse(context, x, y, isLit ? 4 : 3, isLit ? 2 : 1, isLit ? LIGHT : LINE);
    }
  },
} satisfies FlatDefinition;
