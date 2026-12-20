import type { BotLineKind } from '../chat/botLines';
import { takeOffMissing } from '../clothing/wardrobe';
import type { IconName } from '../drawing/icons';
import { texts } from '../languages/texts';
import { isItemInClub, isPlaceInClub } from '../themeChoices';
import { CATALOGUE } from '../furniture/catalogue';
import type { Placement, Room } from '../types';
import { layPublicWires } from '../wires/wires';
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
  inventorsYard,
  musicStudio,
  nightCity,
  pirateCove,
  robeTower,
  robotKennel,
  room as currentRoom,
  shelter,
  sportsGrounds,
  wandShop,
  workshop,
} from './state';

export interface PublicRoom {
  id: PlaceId;
  name: string;
  /** Its name without an article, for the map. */
  shortName: string;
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
  inventorsYard,
  workshop,
  robotKennel,
};

/** The places of the club. Players can do things there, but can't change them. */
export const PUBLIC_ROOMS: PublicRoom[] = PLACE_IDS.map((id) => {
  const { icon, building, smallTalk, furniture } = getPlaceData(id);

  return { id, ...texts.places[id], icon, building, room: ROOMS[id], smallTalk, furniture };
});

export function findPublicRoom(room: Room): PublicRoom | undefined {
  return PUBLIC_ROOMS.find((publicRoom) => publicRoom.room === room);
}

/** The public rooms without those that a parent left out. */
export function listOpenRooms(): PublicRoom[] {
  return PUBLIC_ROOMS.filter(({ id }) => isPlaceInClub(id));
}

/** Whether something stands in the club. A building is gone together with the room behind it. */
function isStanding([type]: Placement): boolean {
  const publicRoom = PUBLIC_ROOMS.find(({ building }) => building === type);

  return isItemInClub({ ...CATALOGUE[type], id: type }) && (!publicRoom || isPlaceInClub(publicRoom.id));
}

/** Gets the public rooms ready, without anything that a parent left out. */
export function furnishPublicRooms(): void {
  const previousRoom = currentRoom;

  for (const { id, room, furniture } of PUBLIC_ROOMS) {
    room.furniture = [];
    room.shape.landmarks = getPlaceData(id).landmarks.filter(isStanding);
    switchRoom(room);
    furniture.filter(isStanding).forEach((placement) => addFurniture(...placement));
    layPublicWires(room);

    for (const { look, isPlayer } of room.characters) {
      if (look && !isPlayer) {
        look.clothes = takeOffMissing(look.clothes);
      }
    }
  }

  switchRoom(previousRoom);
}
