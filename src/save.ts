import { createRandomName, isValidName } from './chat/names';
import { FLOORS, WALLS } from './drawing/palette';
import { CATALOGUE } from './furniture/catalogue';
import { createWorkSave, restoreWork, type WorkSave } from './jobs/workState';
import type { Furniture, Look } from './types';
import { freeStuckCharacters, player } from './world/characters';
import { addFurniture, canPlace, furnishDefaultRoom, rebuildTileMaps } from './world/room';
import { room } from './world/state';

const STORAGE_KEY = 'lofty.room.v1';

type FurnitureSave = Pick<Furniture, 'type' | 'x' | 'y' | 'rotation' | 'state'>;

/** The stored format. */
export interface SaveData {
  version: 1;
  floor: number;
  wall: number;
  name: string;
  look: Partial<Look>;
  furniture: FurnitureSave[];
  work: WorkSave;
}

export function createSaveData(): SaveData {
  return {
    version: 1,
    floor: room.floor,
    wall: room.wall,
    name: player.name,
    look: player.look,
    furniture: room.furniture.map(({ type, x, y, rotation, state }) => ({ type, x, y, rotation, state })),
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

function isComplete(saveData: SaveData | null): saveData is SaveData {
  return saveData?.version === 1 && Array.isArray(saveData.furniture) && Boolean(saveData.work);
}

function restoreRoom(saveData: SaveData): void {
  room.floor = saveData.floor % FLOORS.length || 0;
  room.wall = saveData.wall % WALLS.length || 0;
  Object.assign(player.look, saveData.look);

  if (isValidName(saveData.name)) {
    player.name = saveData.name;
  }

  for (const { type, x, y, rotation, state } of saveData.furniture) {
    const definition = CATALOGUE[type];

    if (definition && canPlace(definition, x, y, rotation)) {
      addFurniture(type, x, y, rotation, state);
    }
  }
}

/** Fills the room from a save, skipping furniture that doesn't fit. Without a usable save, uses the default room. */
export function restoreGame(saveData: SaveData | null): void {
  const usableSave = isComplete(saveData) ? saveData : null;
  room.furniture = [];
  rebuildTileMaps();

  try {
    if (usableSave) {
      restoreRoom(usableSave);
    } else {
      furnishDefaultRoom();
    }
  } catch {
    furnishDefaultRoom();
  }

  restoreWork(usableSave?.work);
  freeStuckCharacters();

  if (!isValidName(player.name)) {
    player.name = createRandomName();
    saveGame();
  }
}
