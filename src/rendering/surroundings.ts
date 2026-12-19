import { WALLS } from '../drawing/palette';
import type { Surroundings, WallSurroundings } from '../furniture/definition';
import { clock, room } from '../world/state';
import { getDarkness, getSky } from './sky';

const LIGHTS_ON_DARKNESS = 0.35;
const NOON = 12;

/** The conditions in a picture: by day, and with music so that everything looks its best. */
export const PICTURE_SURROUNDINGS: Surroundings = { musicOn: true, beat: 0, isDark: false, now: 0 };

/** The conditions in the current room. */
export function getSurroundings(): Surroundings {
  const isDark = getDarkness(clock.hour) > LIGHTS_ON_DARKNESS;

  return { musicOn: room.musicOn, beat: clock.beat, isDark, now: clock.now };
}

export function getWallSurroundings(): WallSurroundings {
  return {
    trim: WALLS[room.wall].trim,
    sky: getSky(clock.hour),
    darkness: getDarkness(clock.hour),
    now: clock.now,
  };
}

export function getPictureWallSurroundings(wall: number): WallSurroundings {
  return { trim: WALLS[wall].trim, sky: getSky(NOON), darkness: getDarkness(NOON), now: 0 };
}
