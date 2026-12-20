import { shadeColour } from '../../drawing/colour';
import type { FloorSurface } from '../../drawing/floors';
import { GROUNDS } from '../../drawing/ground';
import { drawIceHole } from '../../drawing/iceHole';
import { fillPolygon } from '../../drawing/pixels';
import type { Vector } from '../../types';
import type { FlatDefinition } from '../definition';

const RIPPLE = shadeColour(GROUNDS.sea.colour, 0.6);
const SHADOW = 'rgba(16, 52, 84, 0.2)';

/** The middle of the boat that lies here, and how much room it has. */
const WATER = { middle: [2.95, 1], radii: [2.02, 0.82] } as const;

/** The shadow of the boat on the water, a bit towards the front. */
const SHADE = { middle: [3.08, 1.12], radii: [1.72, 0.66] } as const;

/** Where the water moves along the boat: directions in degrees. */
const RIPPLES = [12, 48, 80, 112, 160, 200, 320, 350];

/** How many corners the shadow has. */
const SHADE_CORNERS = 16;

/** Draws a small wave of two pixels high, which is as wide as its size in pixels. */
function drawRipple({ context }: FloorSurface, [x, y]: Vector, size: number): void {
  context.fillStyle = RIPPLE;
  context.fillRect(x - size, y, size * 2, 1);
  context.fillRect(x - size - 2, y + 1, 2, 1);
  context.fillRect(x + size, y + 1, 2, 1);
}

/** The water around a boat, which stays open in winter. */
export default {
  category: 'scenery',
  width: 6,
  depth: 3,
  isFlat: true,
  isOnWater: true,
  draw(surface, { hasSnow }) {
    const { middle, radii } = WATER;

    if (hasSnow) {
      drawIceHole(surface, { middle: [...middle], radii: [...radii] });
    }

    const shade = Array.from({ length: SHADE_CORNERS }, (_value, i) => {
      const angle = (i / SHADE_CORNERS) * Math.PI * 2;

      return surface.toScreen(
        SHADE.middle[0] + Math.cos(angle) * SHADE.radii[0],
        SHADE.middle[1] + Math.sin(angle) * SHADE.radii[1],
      );
    });
    fillPolygon(surface.context, shade, SHADOW);
  },
  drawMoving(surface, { now }) {
    const { middle, radii } = WATER;

    RIPPLES.forEach((degrees, i) => {
      const reach = 0.9 + Math.sin(now * 1.2 + i * 1.7) * 0.06;
      const angle = (degrees / 180) * Math.PI;
      const [x, y] = surface
        .toScreen(middle[0] + Math.cos(angle) * radii[0] * reach, middle[1] + Math.sin(angle) * radii[1] * reach)
        .map(Math.round);
      drawRipple(surface, [x, y], 1 + (i % 2));
    });
  },
} satisfies FlatDefinition;
