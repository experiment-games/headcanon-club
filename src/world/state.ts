import type { Furniture, Room, RoomShape } from '../types';
import { GROUNDS_SHAPE, SPORTS_GROUNDS_SHAPE } from './outdoorShapes';
import { ROOM_SHAPES } from './roomShapes';

// Everything that changes while playing. Modules share these objects and change them in place.

export function createRoom(shape: RoomShape, floor = 0, wall = 0): Room {
  return { shape, floor, wall, furniture: [], characters: [], musicOn: false };
}

// The public rooms. Everyone can visit them and play in them, but players can't change them.
export const grounds = createRoom(GROUNDS_SHAPE);
export const clubhouse = createRoom(ROOM_SHAPES.big);
export const greenhouse = createRoom(ROOM_SHAPES.corner, 7, 6);
export const gym = createRoom(ROOM_SHAPES.big, 0, 5);
export const shelter = createRoom(ROOM_SHAPES.nook, 2, 4);
export const sportsGrounds = createRoom(SPORTS_GROUNDS_SHAPE);

/** The rooms that the player has made, oldest first. Only these can be changed and are saved. */
export const ownRooms: Room[] = [];

/** The room that the player is in. */
export let room = grounds;

/** Use switchRoom() instead, which also updates the tile maps. */
export function setCurrentRoom(newRoom: Room): void {
  room = newRoom;
}

/** What stands on each tile of the current room, as [y][x]. Kept up to date by rebuildTileMaps(). */
export const tileMaps = {
  solid: [] as (Furniture | null)[][],
  flat: [] as (Furniture | null)[][],
};

export const clock = {
  /** Seconds since the start. */
  now: 0,
  /** The beat that the dance floor and dancers follow. */
  beat: 0,
  /** Time of day, from 0 to 24. It is the local time of the player, unless it is paused. */
  hour: 0,
  /** Only developers can pause the time of day, see debug.ts. */
  isPaused: false,
};
