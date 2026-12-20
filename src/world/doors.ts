import { CATALOGUE } from '../furniture/catalogue';
import { getCoveredTiles } from '../furniture/geometry';
import { texts } from '../languages/texts';
import type { Destination, Furniture, Point, Room } from '../types';
import { getFacing } from './pathfinding';
import { findPublicRoom, PUBLIC_ROOMS } from './publicRooms';
import { grounds, room } from './state';

// Buildings and gates stand outside: on the grounds, or in a place that a gate on the grounds leads to.

/** The building on the grounds that has all rooms of the player. */
export const GUESTHOUSE = 'guesthouse';

export const EXIT_NAME = texts.menus.goOutside;

/** The tile in front of the door of a building or gate. Null for anything else. */
export function getEntranceTile({ type, x, y, rotation }: Furniture): Point | null {
  const definition = CATALOGUE[type];

  return definition.entrance ? getCoveredTiles(definition, x, y, rotation, [definition.entrance])[0] : null;
}

/** The tile in a boat where people stand. Null for anything that has a door. */
export function getBoardingTile({ type, x, y, rotation }: Furniture): Point | null {
  const definition = CATALOGUE[type];

  return definition.boardingTile ? getCoveredTiles(definition, x, y, rotation, [definition.boardingTile])[0] : null;
}

/** Which way someone looks who comes out: away from the door, or from the boat. */
export function getExitFacing(entrance: Furniture): number {
  const tile = getEntranceTile(entrance);
  const boardingTile = getBoardingTile(entrance);

  return tile && boardingTile
    ? getFacing(Math.sign(tile.x - boardingTile.x), Math.sign(tile.y - boardingTile.y))
    : entrance.rotation * 2;
}

/** Whether a gate is the way out of the current room, because the room is what is behind it. */
export function isWayOut(entrance: Furniture): boolean {
  return findRoomBehind(entrance) === room;
}

/** What to call the place behind a building or gate. */
export function getEntranceName(furniture: Furniture): string {
  const roomBehind = isWayOut(furniture) ? getExit(room).room : findRoomBehind(furniture);

  return (roomBehind && findPublicRoom(roomBehind)?.name) ?? texts.menus.theGuesthouse;
}

/** The public room that a building leads to. Null for the one with the player's own rooms. */
export function findRoomBehind({ type }: Furniture): Room | null {
  return PUBLIC_ROOMS.find(({ building }) => building === type)?.room ?? null;
}

/** The building that a room is in, and the place outside where it stands. */
function findBuilding(leftRoom: Room): { building: Furniture; place: Room } | null {
  const publicRoom = findPublicRoom(leftRoom);
  const type = publicRoom ? publicRoom.building : GUESTHOUSE;

  for (const { room: place } of PUBLIC_ROOMS) {
    const building = place === leftRoom ? undefined : place.furniture.find((furniture) => furniture.type === type);

    if (building) {
      return { building, place };
    }
  }

  return null;
}

/** The place outside that a room is in, which is the room itself if it is one. */
export function getPlaceOutside(innerRoom: Room): Room {
  return innerRoom.shape.isOutdoors ? innerRoom : getExit(innerRoom).room;
}

/** Where someone who leaves a room comes out: in front of its building. */
export function getExit(leftRoom: Room): Destination {
  const found = findBuilding(leftRoom);
  const tile = found && getEntranceTile(found.building);

  return tile
    ? { room: found.place, tile, facing: getExitFacing(found.building) }
    : { room: grounds, tile: grounds.shape.door, facing: 6 };
}
