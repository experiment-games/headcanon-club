import type { Area } from '../../drawing/paint';
import type { FloorStyle, WallStyle } from '../../drawing/palette';
import { SCREEN } from './visit';

// What all parts of the picture share. Positions are in pixels from the top left corner of the screen, so that they are
// the same as in the rules of the game.

/** Everything that the picture shows besides the game: the room where the cabinet stands, and the time. */
export interface CabinetLook {
  /** Everything that there is to see of the room. */
  view: Area;
  wall: WallStyle;
  floor: FloorStyle;
  /** From 0 (day) to 1 (night). */
  darkness: number;
  /** Seconds since the start. */
  now: number;
}

/** The picture in a frame. A phone shows less or more of the cabinet, depending on how it is held. */
export const PICTURE: Area = { left: -44, top: -27, width: SCREEN.width + 88, height: SCREEN.height + 50 };

/** The screen with a part of its dark edge. */
export const FOCUS: Area = { left: -5, top: -5, width: SCREEN.width + 10, height: SCREEN.height + 10 };

/** The sign above the screen, and the panel with the controls below it. */
export const SIGN: Area = { left: -27, top: -25, width: SCREEN.width + 54, height: 18 };
export const PANEL_TOP = SCREEN.height + 6;
