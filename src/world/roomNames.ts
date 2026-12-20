import type { Room } from '../types';
import { findPublicRoom } from './publicRooms';
import { ownRooms } from './state';

/** Short enough to fit on the card of a room. */
export const MAXIMUM_ROOM_NAME_LENGTH = 20;

/** What a room of the player is called for as long as they give it no name. */
export function getNumberedName(ownRoom: Room): string {
  return `My room ${ownRooms.indexOf(ownRoom) + 1}`;
}

export function getRoomName(namedRoom: Room): string {
  return findPublicRoom(namedRoom)?.name ?? (namedRoom.name || getNumberedName(namedRoom));
}

/** Gives a room of the player a name. One without any letters takes the name away again. */
export function renameRoom(ownRoom: Room, name: string): void {
  ownRoom.name = name.replaceAll(/\s+/g, ' ').trim().slice(0, MAXIMUM_ROOM_NAME_LENGTH).trim();
}
