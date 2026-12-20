import type { Furniture, Room, RoomShape } from '../types';
import { getPlaceData, type PlaceId } from './places';
import { createShape } from './roomShapes';

// Everything that changes while playing. Modules share these objects and change them in place.

export function createRoom(shape: RoomShape, floor = 0, wall = 0, fixedHour: number | null = null): Room {
  return { shape, floor, wall, furniture: [], wires: [], characters: [], musicOn: false, fixedHour };
}

function createPublicRoom(id: PlaceId): Room {
  const data = getPlaceData(id);

  return createRoom(createShape(id, data), data.floor, data.wall, data.fixedHour);
}

// The public rooms. Everyone can visit them and play in them, but players can't change them.
export const grounds = createPublicRoom('grounds');
export const clubhouse = createPublicRoom('clubhouse');
export const greenhouse = createPublicRoom('greenhouse');
export const gym = createPublicRoom('gym');
export const shelter = createPublicRoom('shelter');
export const sportsGrounds = createPublicRoom('sportsGrounds');
export const castle = createPublicRoom('castle');
export const castleHall = createPublicRoom('castleHall');
export const robeTower = createPublicRoom('robeTower');
export const dragonNursery = createPublicRoom('dragonNursery');
export const wandShop = createPublicRoom('wandShop');
export const pirateCove = createPublicRoom('pirateCove');
export const nightCity = createPublicRoom('nightCity');
export const detectiveAgency = createPublicRoom('detectiveAgency');
export const musicStudio = createPublicRoom('musicStudio');
export const inventorsYard = createPublicRoom('inventorsYard');
export const workshop = createPublicRoom('workshop');
export const robotKennel = createPublicRoom('robotKennel');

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
  /** Like solid, but also where something only hangs above the tile. */
  overhead: [] as (Furniture | null)[][],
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
