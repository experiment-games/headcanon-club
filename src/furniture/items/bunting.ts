import { shadeColour } from '../../drawing/colour';
import { fillPolygon } from '../../drawing/pixels';
import type { WallSurface } from '../../drawing/walls';
import type { WallDefinition } from '../definition';

const BUNTING_DEPTH = 3;
const BUNTING_COLOURS = ['#ee6a5b', '#ffc94d', '#4fd1b8', '#5ec8ff', '#f08bb8', '#7b6cf6'];

/** How high the string hangs, in pixels above the floor. It sags in the middle. */
function getStringHeight(distance: number): number {
  const fromMiddle = (distance / BUNTING_DEPTH) * 2 - 1;

  return 60 + fromMiddle * fromMiddle * 5;
}

function drawBunting(wall: WallSurface): void {
  const flagWidth = (BUNTING_DEPTH - 0.2) / BUNTING_COLOURS.length;

  BUNTING_COLOURS.forEach((colour, i) => {
    const start = 0.1 + i * flagWidth;
    const middle = start + flagWidth / 2;
    const end = start + flagWidth;
    const left = wall.toScreen(start + 0.04, getStringHeight(start));
    const right = wall.toScreen(end - 0.04, getStringHeight(end));
    const top = wall.toScreen(middle, getStringHeight(middle));
    const tip = wall.toScreen(middle, getStringHeight(middle) - 11);

    // Folded along the middle, with one half in the shadow
    fillPolygon(wall.context, [left, top, tip], shadeColour(colour, 0.12));
    fillPolygon(wall.context, [top, right, tip], shadeColour(colour, -0.14));
  });

  for (let distance = 0.1; distance < BUNTING_DEPTH - 0.1; distance += 0.1) {
    const height = getStringHeight(distance);
    wall.fill(distance, distance + 0.1, height, height + 1.5, '#f6efe2');
  }
}

export default {
  name: 'Bunting',
  category: 'walls',
  searchWords: 'flag party garland',
  unlockPrice: 10,
  isOnWall: true,
  width: 0,
  depth: BUNTING_DEPTH,
  bottom: 48,
  top: 68,
  draw: drawBunting,
} satisfies WallDefinition;
