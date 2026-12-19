import { mixColours } from '../../drawing/colour';
import type { Area } from '../../drawing/paint';
import type { Sky } from '../../rendering/sky';
import type { Look, Point } from '../../types';
import type { Flight } from './flight';

// What all parts of the picture share. Its middle is at 0,0.

/** The picture in a frame. A phone shows more on all sides of it. */
export const PICTURE: Area = { left: -136, top: -84, width: 272, height: 168 };

/** The player, and every ring while there is time to get to it. */
export const FOCUS: Area = { left: -92, top: -74, width: 184, height: 148 };

/** Where the lake and the sky meet. */
export const HORIZON = -22;

/** How far below the middle the water is, at the distance of the player. */
const WATER_DEPTH = 120;

/** How much of the way the view goes along with the player. The rest is how far they get from the middle of it. */
const FOLLOWING: Point = { x: 0.55, y: 0.4 };

/** Everything that changes how the place looks. */
export interface Setting {
  /** Everything that there is to see of it. */
  view: Area;
  flyer: Look;
  sky: Sky;
  hour: number;
  /** From 0 (day) to 1 (night). */
  darkness: number;
  /** Whether there is ice on the lake. */
  hasSnow: boolean;
  /** Seconds since the start. */
  now: number;
}

const NIGHT = '#10103c';

/** Gives something the colour that it has at this time of day. */
export function dim(colour: string, { darkness }: Pick<Setting, 'darkness'>, strength = 0.6): string {
  return mixColours(colour, NIGHT, darkness * strength);
}

/** Where the view looks from. */
export function getCamera({ x, y }: Point): Point {
  return { x: x * FOLLOWING.x, y: y * FOLLOWING.y };
}

/** Where a place in the sky is in the picture. Everything comes together on the horizon. */
export function project(flight: Flight, { x, y }: Point, distance: number): Point {
  const camera = getCamera(flight);

  return { x: (x - camera.x) / distance, y: HORIZON + (y - camera.y - HORIZON) / distance };
}

/** The place in the sky that the player points at, if it is as far away as the player. */
export function unproject({ x, y }: Point): Point {
  return { x: x / (1 - FOLLOWING.x), y: y / (1 - FOLLOWING.y) };
}

/** How far down the picture the water is at a distance. */
export function getWaterY(flight: Flight, distance: number): number {
  return project(flight, { x: 0, y: WATER_DEPTH }, distance).y;
}
