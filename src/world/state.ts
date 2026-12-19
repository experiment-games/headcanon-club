import type { Furniture, Room, RoomShape } from '../types';
import { CASTLE_SHAPE, GROUNDS_SHAPE, PIRATE_COVE_SHAPE, SPORTS_GROUNDS_SHAPE } from './outdoorShapes';
import { CASTLE_HALL_SHAPE, ROOM_SHAPES } from './roomShapes';

// Everything that changes while playing. Modules share these objects and change them in place.

export function createRoom(shape: RoomShape, floor = 0, wall = 0, fixedHour: number | null = null): Room {
  return { shape, floor, wall, furniture: [], characters: [], musicOn: false, fixedHour };
}

// The public rooms. Everyone can visit them and play in them, but players can't change them.
export const grounds = createRoom(GROUNDS_SHAPE);
export const clubhouse = createRoom(ROOM_SHAPES.big);
export const greenhouse = createRoom(ROOM_SHAPES.corner, 7, 6);
export const gym = createRoom(ROOM_SHAPES.big, 0, 5);
export const shelter = createRoom(ROOM_SHAPES.nook, 2, 4);
export const sportsGrounds = createRoom(SPORTS_GROUNDS_SHAPE);

export const castle = createRoom(CASTLE_SHAPE);
export const robeTower = createRoom(ROOM_SHAPES.small, 4, 8);
export const dragonNursery = createRoom(ROOM_SHAPES.nook, 7, 8);
export const wandShop = createRoom(ROOM_SHAPES.corner, 4, 2);

export const pirateCove = createRoom(PIRATE_COVE_SHAPE);

/** Candles and magic only look like something in the dark, so it is always twilight here. */
export const castleHall = createRoom(CASTLE_HALL_SHAPE, 8, 8, 19.7);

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

/** The time of day in the current room, from 0 to 24. */
export function getHourHere(): number {
  return room.fixedHour ?? clock.hour;
}
