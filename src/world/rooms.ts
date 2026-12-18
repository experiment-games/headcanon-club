import { leaveJob } from '../jobs/runJob';
import type { Room, RoomShape } from '../types';
import { movePlayerTo } from './characters';
import { setMusic } from './furnitureActions';
import { createRoom, lobby, ownRooms, room } from './state';

export function listRooms(): Room[] {
  return [lobby, ...ownRooms];
}

/** Whether the player may change this room. */
export function isOwnRoom(candidate: Room): boolean {
  return ownRooms.includes(candidate);
}

/** Own rooms get a number, because a typed name could be used to share contact details. */
export function getRoomName(namedRoom: Room): string {
  return isOwnRoom(namedRoom) ? `My room ${ownRooms.indexOf(namedRoom) + 1}` : 'The Lobby';
}

export function createOwnRoom(shape: RoomShape): Room {
  const newRoom = createRoom(shape);
  ownRooms.push(newRoom);

  return newRoom;
}

/** Takes the player to another room. Work stops, because customers don't come along. */
export function goToRoom(newRoom: Room): void {
  if (newRoom !== room) {
    leaveJob();
    movePlayerTo(newRoom);
    setMusic(newRoom.musicOn);
  }
}
