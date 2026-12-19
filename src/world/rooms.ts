import { leaveActivity } from '../play/runActivity';
import type { Room, RoomShape } from '../types';
import { movePlayerTo } from './characters';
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

/** Takes the player to another room. What they were playing stops, because it belongs to the room. */
export function goToRoom(newRoom: Room): void {
  if (newRoom !== room) {
    leaveActivity();
    movePlayerTo(newRoom);
    setMusic(newRoom.musicOn);
  }
}
