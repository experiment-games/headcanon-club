import type { Furniture, Room, RoomShape } from '../types';
import { ROOM_SHAPES } from './roomShapes';

// Everything that changes while playing. Modules share these objects and change them in place.

export function createRoom(shape: RoomShape, floor = 0, wall = 0): Room {
  return { shape, floor, wall, furniture: [], characters: [], musicOn: false };
}

/** The public room. Everyone can visit it and work in it, but players can't change it. */
export const lobby = createRoom(ROOM_SHAPES.big);

/** The rooms that the player has made, oldest first. Only these can be changed and are saved. */
export const ownRooms: Room[] = [];

/** The room that the player is in. */
export let room = lobby;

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
  /** Time of day, from 0 to 24. It is the same in every room. */
  hour: 18.2,
  isDayPassing: true,
};
