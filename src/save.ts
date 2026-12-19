import { createRandomName, isValidName } from './chat/names';
import { FLOORS, WALLS } from './drawing/palette';
import { CATALOGUE } from './furniture/catalogue';
import { getInitialState, isValidState } from './furniture/states';
import { createWorkSave, restoreWork, type WorkSave } from './jobs/workState';
import type { Furniture, Look, Room } from './types';
import { createWalletSave, isUsableWallet, restoreWallet, type WalletSave } from './unlocks';
import { movePlayerTo, player } from './world/characters';
import { addFurniture, canPlace, furnishLobby, switchRoom } from './world/room';
import { ROOM_SHAPES } from './world/roomShapes';
import { createRoom, lobby, ownRooms, room } from './world/state';

const STORAGE_KEY = 'headcanon-club.room.v1';

type FurnitureSave = Pick<Furniture, 'type' | 'x' | 'y' | 'rotation' | 'state'>;

interface RoomSave {
  /** Key in ROOM_SHAPES. */
  shape: string;
  floor: number;
  wall: number;
  furniture: FurnitureSave[];
}

/** The stored format. */
export interface SaveData {
  version: 1;
  name: string;
  look: Partial<Look>;
  /** The player's own rooms. The lobby is always the same. */
  rooms: RoomSave[];
  /** Which of those rooms the player is in, or null for the lobby. */
  currentRoom: number | null;
  work: WorkSave;
  wallet: WalletSave;
}

function createRoomSave({ shape, floor, wall, furniture }: Room): RoomSave {
  return {
    shape: shape.id,
    floor,
    wall,
    furniture: furniture.map(({ type, x, y, rotation, state }) => ({ type, x, y, rotation, state })),
  };
}

export function createSaveData(): SaveData {
  return {
    version: 1,
    name: player.name,
    look: player.look,
    rooms: ownRooms.map(createRoomSave),
    currentRoom: room === lobby ? null : ownRooms.indexOf(room),
    work: createWorkSave(),
    wallet: createWalletSave(),
  };
}

export function saveGame(): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(createSaveData()));
  } catch {
    // Storage can be full or blocked. The game still works, but forgets its changes.
  }
}

export function readSavedGame(): SaveData | null {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null') as SaveData | null;
  } catch {
    return null;
  }
}

function isComplete(saveData: SaveData | null): saveData is SaveData {
  return (
    saveData?.version === 1 &&
    Array.isArray(saveData.rooms) &&
    saveData.rooms.every(
      (saved) => ROOM_SHAPES[saved?.shape] && Array.isArray(saved.furniture) && saved.furniture.every(Boolean),
    ) &&
    Boolean(saveData.work) &&
    isUsableWallet(saveData.wallet)
  );
}

/** Creates a room from a save, skipping furniture that doesn't exist or doesn't fit. */
function restoreRoom(saved: RoomSave): Room {
  const restoredRoom = createRoom(
    ROOM_SHAPES[saved.shape],
    saved.floor % FLOORS.length || 0,
    saved.wall % WALLS.length || 0,
  );
  switchRoom(restoredRoom);

  for (const { type, x, y, rotation, state } of saved.furniture) {
    const definition = CATALOGUE[type];

    if (definition && canPlace(definition, x, y, rotation)) {
      addFurniture(type, x, y, rotation, isValidState(definition, state) ? state : getInitialState(definition));
    }
  }

  return restoredRoom;
}

function restorePlayer({ name, look }: SaveData): void {
  Object.assign(player.look, look);

  if (isValidName(name)) {
    player.name = name;
  }
}

/** Restores the player and their rooms. Without a usable save, the player starts in the lobby without any rooms. */
export function restoreGame(saveData: SaveData | null): void {
  const usableSave = isComplete(saveData) ? saveData : null;
  movePlayerTo(lobby);
  ownRooms.splice(0, Infinity, ...(usableSave?.rooms.map(restoreRoom) ?? []));
  furnishLobby();
  movePlayerTo(ownRooms[usableSave?.currentRoom ?? -1] ?? lobby);

  if (usableSave) {
    restorePlayer(usableSave);
  }

  restoreWork(usableSave?.work);
  restoreWallet(usableSave?.wallet);

  if (!isValidName(player.name)) {
    player.name = createRandomName();
    saveGame();
  }
}
