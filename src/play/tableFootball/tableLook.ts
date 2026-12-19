import type { Area } from '../../drawing/paint';
import type { Sky } from '../../rendering/sky';
import type { Look } from '../../types';
import { FIELD } from './match';

// What all parts of the picture share. Positions are in pixels from the back left corner of the field, so that they are
// the same as in the rules of the game. Things that are higher than the field are drawn further up.

/** Everything that the picture shows besides the match. */
export interface TableLook {
  /** Everything that there is to see of the gym. */
  view: Area;
  /** The colour of each team. */
  colours: [player: string, opponent: string];
  opponent: Look | undefined;
  sky: Sky;
  hour: number;
  /** From 0 (day) to 1 (night). */
  darkness: number;
  /** Seconds since the start. */
  now: number;
}

/** How wide the edges of the table are, and how much of its front there is to see. */
export const CASE = { side: 11, back: 12, front: 6, frontHeight: 14 };

/** How deep the field lies in the table: this much of the inside shows below the edge at the back. */
export const FIELD_DROP = 4;

/** The picture in a frame. A phone shows more on all sides of it. */
export const PICTURE: Area = { left: -22, top: -55, width: FIELD.width + 44, height: 55 + FIELD.depth + 19 };

/** The field with both goals, the score in the edge at the back, and the handles of the player. */
export const FOCUS: Area = { left: -7, top: -14, width: FIELD.width + 14, height: 14 + FIELD.depth + 10 };
