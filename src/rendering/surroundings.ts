import { WALLS } from '../drawing/palette';
import type { Surroundings, WallSurroundings } from '../furniture/definition';
import { clock, room } from '../world/state';
import { getDarkness, getSky } from './sky';

/** The conditions in the current room. */
export function getSurroundings(): Surroundings {
  return { musicOn: room.musicOn, beat: clock.beat };
}

export function getWallSurroundings(): WallSurroundings {
  return {
    trim: WALLS[room.wall].trim,
    sky: getSky(clock.hour),
    darkness: getDarkness(clock.hour),
    now: clock.now,
  };
}
