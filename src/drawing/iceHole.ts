import type { Vector } from '../types';
import { mixColours, shadeColour } from './colour';
import type { FloorSurface } from './floors';
import { GROUNDS } from './ground';
import { drawLine, fillPolygon } from './pixels';
import { SNOW } from './snow';
import { getGroundStyles } from './snowyGround';

interface IceHole {
  /** In tiles, like the radii along x and y. */
  middle: Vector;
  radii: Vector;
}

/** How far the broken edge of the ice is from the middle of the hole, as a part of its size, going around it. */
const EDGE = [1.12, 0.94, 1.06, 0.9, 1.1, 0.97, 1.14, 0.92, 1.04, 0.9, 1.08, 0.95];

/** The directions of the cracks in the ice around the hole, in degrees. */
const CRACKS = [20, 95, 160, 235, 310];

const OPEN_WATER = shadeColour(GROUNDS.water.colour, -0.3);

/** Draws open water with a broken edge, and cracks in the ice around it. */
export function drawIceHole({ context, toScreen }: FloorSurface, { middle, radii }: IceHole): void {
  const ice = getGroundStyles(true).water.colour;
  const crack = shadeColour(ice, -0.28);
  const getPoint = (angle: number, distance: number) =>
    toScreen(middle[0] + Math.cos(angle) * distance * radii[0], middle[1] + Math.sin(angle) * distance * radii[1]);

  /** The outline of the hole, at a part of its size and a number of pixels lower. */
  const getOutline = (size: number, drop = 0) =>
    EDGE.map((distance, i): Vector => {
      const [x, y] = getPoint((i / EDGE.length) * Math.PI * 2, distance * size);

      return [x, y + drop];
    });

  for (const degrees of CRACKS) {
    const angle = (degrees / 180) * Math.PI;
    const bend = getPoint(angle, 1.28);
    drawLine(context, getPoint(angle, 0.9), bend, crack);
    drawLine(context, bend, getPoint(angle + 0.14, 1.46), crack);
  }

  // The water is lower than the ice, so the side of the ice shows at the back.
  fillPolygon(context, getOutline(1.1), mixColours(SNOW, ice, 0.2));
  fillPolygon(context, getOutline(1), shadeColour(ice, -0.22));
  fillPolygon(context, getOutline(0.9, 2), OPEN_WATER);
}
