import type { BotLineKind } from '../chat/botLines';
import type { IconName } from '../drawing/icons';
import type { Placement, Room } from '../types';
import { getPlaceData, PLACE_IDS, type PlaceId } from './places';
import { addFurniture, switchRoom } from './room';
import {
  castle,
  castleHall,
  clubhouse,
  detectiveAgency,
  dragonNursery,
  greenhouse,
  grounds,
  gym,
  musicStudio,
  nightCity,
  pirateCove,
  robeTower,
  room as currentRoom,
  shelter,
  sportsGrounds,
  wandShop,
} from './state';

export interface PublicRoom {
  id: PlaceId;
  name: string;
  icon: IconName;
  building: string | null;
  room: Room;
  smallTalk: BotLineKind;
  /** Nothing is ever added to a public room, so it has everything for the activities that have it as their home. */
  furniture: Placement[];
}

const ROOMS: Record<PlaceId, Room> = {
  grounds,
  clubhouse,
  greenhouse,
  gym,
  shelter,
  sportsGrounds,
  castle,
  castleHall,
  robeTower,
  dragonNursery,
  wandShop,
  pirateCove,
  nightCity,
  detectiveAgency,
  musicStudio,
};

/** The rooms that everyone can visit and play in, but that players can't change. */
export const PUBLIC_ROOMS: PublicRoom[] = PLACE_IDS.map((id) => {
  const { name, icon, building, smallTalk, furniture } = getPlaceData(id);

  return { id, name, icon, building, room: ROOMS[id], smallTalk, furniture };
});

export function findPublicRoom(room: Room): PublicRoom | undefined {
  return PUBLIC_ROOMS.find((publicRoom) => publicRoom.room === room);
}

/** Puts all furniture of the public rooms in place. */
export function furnishPublicRooms(): void {
  const previousRoom = currentRoom;

  for (const { room, furniture } of PUBLIC_ROOMS) {
    room.furniture = [];
    switchRoom(room);
    furniture.forEach((placement) => addFurniture(...placement));
  }

  switchRoom(previousRoom);
}
