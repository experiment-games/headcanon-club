import type { Area } from '../../drawing/paint';
import type { Look } from '../../types';

// What all parts of the picture share. Its middle is at 0,0.

/** The picture in a frame. A phone shows more on all sides of it. */
export const PICTURE: Area = { left: -136, top: -84, width: 272, height: 168 };

/** The skater with the highest jump, and the next roof in time to do something. */
export const FOCUS: Area = { left: -92, top: -74, width: 220, height: 140 };

/** Where the skater is across the picture, and where a roof of height 0 is. */
export const SKATER_X = -58;
export const ROOF_Y = 42;

export interface Setting {
  /** Everything that there is to see of it. */
  view: Area;
  skater: Look;
  /** Whether light shows where to jump. */
  hasGuide: boolean;
  /** Seconds since the start. */
  now: number;
}
