import type { Area } from '../../drawing/paint';
import type { Look, Point } from '../../types';
import type { Raft } from './race';

// What all parts of the picture share. Its middle is at 0,0, and the rafts go up.

/** The picture in a frame. A phone shows more on all sides of it. */
export const PICTURE: Area = { left: -136, top: -84, width: 272, height: 168 };

/** The water from side to side, and everything ahead while there is time to steer. */
export const FOCUS: Area = { left: -98, top: -76, width: 196, height: 150 };

/** How far below the middle the player is. Most of the picture is for what is ahead. */
const PLAYER_Y = 50;

/** Everything that changes how the place looks. */
export interface Setting {
  /** Everything that there is to see of it. */
  view: Area;
  /** Who is on each raft. */
  racers: Look[];
  /** From 0 (day) to 1 (night). */
  darkness: number;
  hasHelp: boolean;
  /** Seconds since the start. */
  now: number;
}

/** Where a place on the water is in the picture, which moves along with the player. */
export function project(player: Raft, { x, distance }: { x: number; distance: number }): Point {
  return { x: Math.round(x), y: Math.round(PLAYER_Y + player.distance - distance) };
}

/** How far along the water a height in the picture is. */
export function getDistanceAt(player: Raft, y: number): number {
  return PLAYER_Y + player.distance - y;
}
