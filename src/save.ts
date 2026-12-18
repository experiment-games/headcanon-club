import { createRandomName, isValidName } from './chat/names';
import { FLOORS, WALLS } from './drawing/palette';
import { CATALOGUE } from './furniture/catalogue';
import { createWorkSave, restoreWork, type WorkSave } from './jobs/workState';
import type { Furniture, Look } from './types';
import { freeStuckCharacters, player } from './world/characters';
import { addFurniture, canPlace, furnishDefaultRoom, hangDefaultWallItems, rebuildTileMaps } from './world/room';
import { room } from './world/state';

const STORAGE_KEY = 'lofty.room.v1';

// Browsers already have saves with these short keys, so they can't simply be renamed.

interface FurnitureSave {
  t: string;
  x: number;
  y: number;
  r: number;
  s: number;
}

/** The stored format. */
export interface SaveData {
  v: 1;
  floor: number;
  wall: number;
  name: string;
  look: Partial<Look>;
  furni: FurnitureSave[];
  /** What hangs on the walls. Not every save has it, and those without it get the default wall items. */
  decor?: FurnitureSave[];
  /** Optional, because not every save has it. */
  work?: WorkSave;
}

function createFurnitureSaves(furniture: Furniture[]): FurnitureSave[] {
  return furniture.map(({ type, x, y, rotation, state }) => ({ t: type, x, y, r: rotation, s: state }));
}

export function createSaveData(): SaveData {
  return {
    v: 1,
    floor: room.floor,
    wall: room.wall,
    name: player.name,
    look: player.look,
    furni: createFurnitureSaves(room.furniture.filter(({ type }) => !CATALOGUE[type].isOnWall)),
    decor: createFurnitureSaves(room.furniture.filter(({ type }) => CATALOGUE[type].isOnWall)),
    work: createWorkSave(),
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

function restoreFurniture(saves: FurnitureSave[]): void {
  for (const { t: type, x, y, r: rotation, s: state } of saves) {
    const definition = CATALOGUE[type];

    if (definition && canPlace(definition, x, y, rotation)) {
      addFurniture(type, x, y, rotation, state);
    }
  }
}

function restoreRoom(saveData: SaveData): void {
  room.floor = saveData.floor % FLOORS.length || 0;
  room.wall = saveData.wall % WALLS.length || 0;
  Object.assign(player.look, saveData.look);

  if (isValidName(saveData.name)) {
    player.name = saveData.name;
  }

  restoreFurniture(saveData.furni);

  if (Array.isArray(saveData.decor)) {
    restoreFurniture(saveData.decor);
  } else {
    hangDefaultWallItems();
  }
}

/** Fills the room from a save, skipping furniture that doesn't fit. Without a usable save, uses the default room. */
export function restoreGame(saveData: SaveData | null): void {
  room.furniture = [];
  rebuildTileMaps();

  try {
    if (saveData?.v === 1 && Array.isArray(saveData.furni)) {
      restoreRoom(saveData);
    } else {
      furnishDefaultRoom();
    }
  } catch {
    furnishDefaultRoom();
  }

  restoreWork(saveData?.work);
  freeStuckCharacters();

  if (!isValidName(player.name)) {
    player.name = createRandomName();
    saveGame();
  }
}
