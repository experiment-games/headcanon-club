import { BODY_SHAPES } from './avatar/bodyShapes';
import { HAIR_STYLES, LOOK_COLOURS } from './avatar/looks';
import { createRandomName, isValidName } from './chat/names';
import { restoreClothes } from './clothing/wardrobe';
import { FLOORS, WALLS } from './drawing/palette';
import { CATALOGUE, isScenery } from './furniture/catalogue';
import { getInitialState, isValidState } from './furniture/states';
import { createPlaySave, type PlaySave, restorePlay } from './play/playState';
import type { Furniture, Look, Room, Vector } from './types';
import { createWalletSave, isUnlocked, isUsableWallet, restoreWallet, type WalletSave } from './unlocks';
import { movePlayerTo, player } from './world/characters';
import { findPublicRoom, furnishPublicRooms, listOpenRooms } from './world/publicRooms';
import { addFurniture, canPlace, switchRoom } from './world/room';
import { renameRoom } from './world/roomNames';
import { ROOM_SHAPES } from './world/roomShapes';
import { listRoomWires, toggleWire } from './wires/wires';
import { createRoom, grounds, ownRooms, room } from './world/state';

const STORAGE_KEY = 'headcanon-club.room.v1';

type FurnitureSave = Pick<Furniture, 'type' | 'x' | 'y' | 'rotation' | 'state'>;

interface RoomSave {
  /** Empty for a room that the player gave no name. */
  name: string;
  /** Key in ROOM_SHAPES. */
  shape: string;
  floor: number;
  wall: number;
  furniture: FurnitureSave[];
  /** From which piece to which, as indexes in the list of furniture. */
  wires: Vector[];
}

/** The stored format. */
export interface SaveData {
  version: 1;
  name: string;
  look: Look;
  /** The player's own rooms. Public rooms are always the same. */
  rooms: RoomSave[];
  /** Where the player is: the index of one of those rooms, or the id of a public one. */
  currentRoom: number | string;
  play: PlaySave;
  wallet: WalletSave;
}

function createRoomSave(savedRoom: Room): RoomSave {
  const { name, shape, floor, wall, furniture } = savedRoom;

  return {
    name,
    shape: shape.id,
    floor,
    wall,
    furniture: furniture.map(({ type, x, y, rotation, state }) => ({ type, x, y, rotation, state })),
    wires: listRoomWires(savedRoom).map(({ from, to }) => [furniture.indexOf(from), furniture.indexOf(to)]),
  };
}

export function createSaveData(): SaveData {
  return {
    version: 1,
    name: player.name,
    look: player.look,
    rooms: ownRooms.map(createRoomSave),
    currentRoom: findPublicRoom(room)?.id ?? ownRooms.indexOf(room),
    play: createPlaySave(),
    wallet: createWalletSave(),
  };
}

/** Returns whether it worked. */
export function saveGame(): boolean {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(createSaveData()));

    return true;
  } catch {
    // Storage can be full or blocked. The game still works, but forgets its changes.
    return false;
  }
}

export function readSavedGame(): SaveData | null {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null') as SaveData | null;
  } catch {
    return null;
  }
}

/** Whether a number is the place of something in a list. */
function isIndex(value: number, list: readonly unknown[]): boolean {
  return Number.isInteger(value) && value >= 0 && value < list.length;
}

function isComplete(saveData: SaveData | null): saveData is SaveData {
  return (
    saveData?.version === 1 &&
    Array.isArray(saveData.rooms) &&
    saveData.rooms.every(
      (saved) =>
        ROOM_SHAPES[saved?.shape] &&
        typeof saved.name === 'string' &&
        Array.isArray(saved.furniture) &&
        saved.furniture.every(Boolean) &&
        Array.isArray(saved.wires) &&
        saved.wires.every(Array.isArray),
    ) &&
    Boolean(saveData.look?.clothes) &&
    isIndex(saveData.look.body, BODY_SHAPES) &&
    Boolean(saveData.play) &&
    isUsableWallet(saveData.wallet)
  );
}

/** Creates a room from a save, skipping furniture that doesn't exist, doesn't fit or isn't for players. */
function restoreRoom(saved: RoomSave): Room {
  const restoredRoom = createRoom(
    ROOM_SHAPES[saved.shape],
    isIndex(saved.floor, FLOORS) ? saved.floor : 0,
    isIndex(saved.wall, WALLS) ? saved.wall : 0,
  );
  renameRoom(restoredRoom, saved.name);
  switchRoom(restoredRoom);

  const pieces = saved.furniture.map(({ type, x, y, rotation, state }) => {
    const definition = CATALOGUE[type];
    const fits = definition && !isScenery(definition) && canPlace(definition, x, y, rotation);

    return fits
      ? addFurniture(type, x, y, rotation, isValidState(definition, state) ? state : getInitialState(definition))
      : null;
  });

  for (const [from, to] of saved.wires.map((ends) => ends.map((i) => pieces[i]))) {
    if (from && to) {
      toggleWire(from, to);
    }
  }

  return restoredRoom;
}

/** Restores a look, with what the player has now instead of anything that doesn't exist. */
function restoreLook({ body, skin, hair, style, clothes }: Look): Look {
  const { look } = player;

  return {
    body,
    skin: LOOK_COLOURS.skin.some(({ colour }) => colour === skin) ? skin : look.skin,
    hair: LOOK_COLOURS.hair.some(({ colour }) => colour === hair) ? hair : look.hair,
    style: isIndex(style, HAIR_STYLES) ? style : look.style,
    clothes: restoreClothes(clothes, isUnlocked),
  };
}

/** Needs the wallet, to know which clothes are unlocked. */
function restorePlayer({ name, look }: SaveData): void {
  Object.assign(player.look, restoreLook(look));

  if (isValidName(name)) {
    player.name = name;
  }
}

function findSavedRoom(currentRoom: number | string | undefined): Room | undefined {
  return typeof currentRoom === 'number'
    ? ownRooms[currentRoom]
    : listOpenRooms().find(({ id }) => id === currentRoom)?.room;
}

/** Restores the player and their rooms. Without a usable save, the player starts on the grounds without any rooms. */
export function restoreGame(saveData: SaveData | null): void {
  const usableSave = isComplete(saveData) ? saveData : null;
  movePlayerTo(grounds);
  ownRooms.splice(0, Infinity, ...(usableSave?.rooms.map(restoreRoom) ?? []));
  furnishPublicRooms();

  // Restoring a room makes it the current one, but the player is still on the grounds.
  switchRoom(grounds);
  movePlayerTo(findSavedRoom(usableSave?.currentRoom) ?? grounds);

  restorePlay(usableSave?.play);
  restoreWallet(usableSave?.wallet);

  if (usableSave) {
    restorePlayer(usableSave);
  }

  if (!isValidName(player.name)) {
    player.name = createRandomName();
    saveGame();
  }
}

/** Everything that is saved, as the text of a file that a parent can keep. */
export function createCopy(): string {
  return JSON.stringify(createSaveData());
}

/** Reads a file that a parent picked. Null if it isn't a copy of the game, or is damaged. */
export function readCopy(text: string): SaveData | null {
  try {
    const copy = JSON.parse(text) as SaveData | null;

    return isComplete(copy) ? copy : null;
  } catch {
    return null;
  }
}

/** Goes on with a copy instead of the game as it is now. Returns false if that didn't work, and leaves everything as it was. */
export function putBackCopy(copy: SaveData): boolean {
  const previous = createSaveData();

  try {
    restoreGame(copy);

    if (saveGame()) {
      return true;
    }
  } catch {
    // Something in the file is damaged in a way that nobody thought of.
  }

  restoreGame(previous);

  return false;
}
