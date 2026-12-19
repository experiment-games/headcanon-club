import { CATALOGUE } from '../furniture/catalogue';
import { showEffect } from '../play/effects';
import { playBlip } from '../sound';
import type { Destination, Furniture, WallPoint } from '../types';
import { player, walkTo } from '../world/characters';
import { findRoomBehind, getEntranceTile, getExit } from '../world/doors';
import { isDoorAt } from '../world/room';
import { grounds, room } from '../world/state';
import { findTeleporterExit } from '../world/teleporters';
import { travel } from './enterRoom';
import { showGuesthouse } from './mapPanel';
import { setMode } from './sidePanel';
import { uiState } from './uiState';

// Everything that the player can walk through to get somewhere else: doors, buildings, gates and teleporters.

/** Takes the player along, and updates the open panel, because it can be different in the other room. */
function goTo(destination: Destination): void {
  travel(destination);
  setMode(uiState.mode);
}

function leaveRoom(): void {
  playBlip(330, 0.08);
  goTo(getExit(room));
}

/** Goes into a building on the grounds, or back to the grounds through a gate. */
function useEntrance(entrance: Furniture): void {
  if (room !== grounds) {
    leaveRoom();

    return;
  }

  const roomBehind = findRoomBehind(entrance);

  if (roomBehind) {
    playBlip(440, 0.08);
    goTo({ room: roomBehind, tile: roomBehind.shape.door });
  } else {
    setMode('map');
    showGuesthouse(() => setMode(null));
  }
}

function useTeleporter(teleporter: Furniture): void {
  // The player stops next to a teleporter that can't be reached.
  const isOnTeleporter = player.x === teleporter.x && player.y === teleporter.y;
  const exit = isOnTeleporter && findTeleporterExit(teleporter);

  if (exit) {
    playBlip(660, 0.08);
    goTo(exit);
    showEffect(player, 'star');
    setTimeout(() => playBlip(990, 0.12), 90);
  }
}

/** Walks to a building, gate or teleporter and goes through it. Returns false if this piece is something else. */
export function goThroughFurniture(furniture: Furniture): boolean {
  const entranceTile = getEntranceTile(furniture);

  if (entranceTile) {
    return walkTo(player, entranceTile.x, entranceTile.y, { onArrive: () => useEntrance(furniture) });
  }

  if (CATALOGUE[furniture.type].isTeleporter) {
    return walkTo(player, furniture.x, furniture.y, { onArrive: () => useTeleporter(furniture) });
  }

  return false;
}

/**
 * Walks to the door of the room and leaves, if that is what was clicked. Furniture can be in the way, but nobody should
 * get stuck in a room, so the player always gets out.
 */
export function goThroughDoor(wallPoint: WallPoint | null): boolean {
  if (!wallPoint || !isDoorAt(wallPoint)) {
    return false;
  }

  const { x, y } = room.shape.door;

  return walkTo(player, x, y, { onArrive: leaveRoom });
}
