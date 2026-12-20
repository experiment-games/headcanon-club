import { fillIn, texts } from '../languages/texts';
import { tidyName } from '../text';
import type { Room } from '../types';
import { findPublicRoom } from './publicRooms';
import { ownRooms } from './state';

/** Short enough to fit on the card of a room. */
export const MAXIMUM_ROOM_NAME_LENGTH = 20;

/** What a room of the player is called for as long as they give it no name. */
export function getNumberedName(ownRoom: Room): string {
  return fillIn(texts.menus.numberedRoom, { number: ownRooms.indexOf(ownRoom) + 1 });
}

export function getRoomName(namedRoom: Room): string {
  return findPublicRoom(namedRoom)?.name ?? (namedRoom.name || getNumberedName(namedRoom));
}

/** Gives a room of the player a name. One without any letters takes the name away again. */
export function renameRoom(ownRoom: Room, name: string): void {
  ownRoom.name = tidyName(name, MAXIMUM_ROOM_NAME_LENGTH);
}
