import { CATALOGUE } from '../furniture/catalogue';
import { getCoveredTiles } from '../furniture/geometry';
import type { Destination, Furniture, Point, Room } from '../types';
import { findPublicRoom, PUBLIC_ROOMS } from './publicRooms';
import { grounds, room } from './state';

/** The building on the grounds that has all rooms of the player. */
export const GUESTHOUSE = 'guesthouse';

export const EXIT_NAME = 'Go outside';

/** The tile in front of the door of a building or gate. Null for anything else. */
export function getEntranceTile({ type, x, y, rotation }: Furniture): Point | null {
  const definition = CATALOGUE[type];

  return definition.entrance ? getCoveredTiles(definition, x, y, rotation, [definition.entrance])[0] : null;
}

/** What to call the place behind a building or gate. On the other side, it leads back to the grounds. */
export function getEntranceName(furniture: Furniture): string {
  if (room !== grounds) {
    return EXIT_NAME;
  }

  const roomBehind = findRoomBehind(furniture);

  return (roomBehind && findPublicRoom(roomBehind)?.name) ?? 'The Guesthouse';
}

/** The public room that a building on the grounds leads to. Null for the one with the player's own rooms. */
export function findRoomBehind({ type }: Furniture): Room | null {
  return PUBLIC_ROOMS.find(({ building }) => building === type)?.room ?? null;
}

/** The building on the grounds that a room is in. */
function findBuilding(leftRoom: Room): Furniture | undefined {
  const publicRoom = findPublicRoom(leftRoom);
  const type = publicRoom ? publicRoom.building : GUESTHOUSE;

  return grounds.furniture.find((furniture) => furniture.type === type);
}

/** Where someone who leaves a room comes out: in front of its building. */
export function getExit(leftRoom: Room): Destination {
  const building = findBuilding(leftRoom);
  const tile = building && getEntranceTile(building);

  return tile
    ? { room: grounds, tile, facing: building.rotation * 2 }
    : { room: grounds, tile: grounds.shape.door, facing: 6 };
}
