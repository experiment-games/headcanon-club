import { leaveActivity } from '../play/runActivity';
import type { Destination, Room, RoomShape } from '../types';
import { movePlayerTo, placeAt, player } from './characters';
import { setMusic } from './music';
import { findPublicRoom, PUBLIC_ROOMS } from './publicRooms';
import { createRoom, ownRooms, room } from './state';

export function listRooms(): Room[] {
  return [...PUBLIC_ROOMS.map((publicRoom) => publicRoom.room), ...ownRooms];
}

/** Whether the player may change this room. */
export function isOwnRoom(candidate: Room): boolean {
  return ownRooms.includes(candidate);
}

/** Own rooms get a number, because a typed name could be used to share contact details. */
export function getRoomName(namedRoom: Room): string {
  return findPublicRoom(namedRoom)?.name ?? `My room ${ownRooms.indexOf(namedRoom) + 1}`;
}

export function createOwnRoom(shape: RoomShape): Room {
  const newRoom = createRoom(shape);
  ownRooms.push(newRoom);

  return newRoom;
}

/** Takes the player somewhere. Most of what they can play stops in another room, because it belongs to the room. */
export function travelTo({ room: newRoom, tile, facing = 0 }: Destination): void {
  if (newRoom === room) {
    placeAt(player, tile, facing);

    return;
  }

  leaveActivity();
  movePlayerTo(newRoom, tile, facing);
  setMusic(newRoom.musicOn);
}

/** Takes the player to the door of another room. */
export function goToRoom(newRoom: Room): void {
  if (newRoom !== room) {
    travelTo({ room: newRoom, tile: newRoom.shape.door });
  }
}
