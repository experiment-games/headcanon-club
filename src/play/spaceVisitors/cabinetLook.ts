import type { Area } from '../../drawing/paint';
import type { FloorStyle, WallStyle } from '../../drawing/palette';
import { BORDER } from '../closeUpParts';
import { SCREEN } from './visit';

// What all parts of the picture share. Positions are in pixels from the top left corner of the screen, so that they are
// the same as in the rules of the game.

/** Everything that the picture shows besides the game: the room where the cabinet stands, and the time. */
export interface CabinetLook {
  wall: WallStyle;
  floor: FloorStyle;
  /** From 0 (day) to 1 (night). */
  darkness: number;
  /** Seconds since the start. */
  now: number;
}

/** Everything inside the frame of the picture. */
export const VIEW: Area = { left: -44, top: -27, width: SCREEN.width + 88, height: SCREEN.height + 50 };

export const PICTURE = { width: VIEW.width + BORDER * 2, height: VIEW.height + BORDER * 2 };

/** Where the screen is in the picture. */
export const SCREEN_LEFT = BORDER - VIEW.left;
export const SCREEN_TOP = BORDER - VIEW.top;

/** The sign above the screen, and the panel with the controls below it. */
export const SIGN: Area = { left: -27, top: -25, width: SCREEN.width + 54, height: 18 };
export const PANEL_TOP = SCREEN.height + 6;
