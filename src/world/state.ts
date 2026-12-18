import type { Character, Furniture } from '../types';

/** Everything that changes while playing. Modules share these objects and change them in place. */
export const room = {
  /** Indexes in FLOORS and WALLS. */
  floor: 0,
  wall: 0,
  furniture: [] as Furniture[],
  /** Time of day, from 0 to 24. */
  hour: 18.2,
  isClockRunning: true,
  musicOn: false,
};

/** What stands on each tile, as [y][x]. Kept up to date by rebuildTileMaps(). */
export const tileMaps = {
  solid: [] as (Furniture | null)[][],
  flat: [] as (Furniture | null)[][],
};

export const characters: Character[] = [];

/** Seconds since the start, and the beat that the dance floor and dancers follow. */
export const clock = { now: 0, beat: 0 };
