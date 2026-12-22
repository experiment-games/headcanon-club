import { WALLS } from '../drawing/palette';
import type { Surroundings, WallSurroundings } from '../furniture/definition';
import { isCalm } from '../settings';
import type { RoomShape } from '../types';
import { season } from '../world/season';
import { clock, getHourHere, room } from '../world/state';
import { getDarkness, getSky } from './sky';

const LIGHTS_ON_DARKNESS = 0.35;
const NOON = 12;

/** The conditions in a picture: by day, and with music so that everything looks its best. */
export const PICTURE_SURROUNDINGS: Surroundings = {
  musicOn: true,
  beat: 0,
  isDark: false,
  hasSnow: false,
  now: 0,
  isCalm: false,
};

/** Whether snow lies in a place. */
export function isSnowy({ isOutdoors, isAlwaysSummer }: RoomShape): boolean {
  return isOutdoors && !isAlwaysSummer && season.isWinter;
}

/** The conditions in the current room. */
export function getSurroundings(): Surroundings {
  const isDark = getDarkness(getHourHere()) > LIGHTS_ON_DARKNESS;

  return {
    musicOn: room.musicOn,
    beat: clock.beat,
    isDark,
    hasSnow: isSnowy(room.shape),
    now: clock.now,
    isCalm: isCalm(),
  };
}

export function getWallSurroundings(): WallSurroundings {
  return {
    trim: WALLS[room.wall].trim,
    sky: getSky(getHourHere()),
    darkness: getDarkness(getHourHere()),
    hasSnow: season.isWinter,
    now: clock.now,
  };
}

export function getPictureWallSurroundings(wall: number): WallSurroundings {
  return { trim: WALLS[wall].trim, sky: getSky(NOON), darkness: getDarkness(NOON), hasSnow: false, now: 0 };
}
