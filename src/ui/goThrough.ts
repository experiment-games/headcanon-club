import { CATALOGUE } from '../furniture/catalogue';
import { showEffect } from '../play/effects';
import { playBlip } from '../sound';
import type { Destination, Furniture, WallPoint } from '../types';
import { player, stepInto, walkTo } from '../world/characters';
import { findRoomBehind, getEntranceTile, getExit, isWayOut } from '../world/doors';
import { landNow } from '../world/flying';
import { isDoorAt } from '../world/room';
import { room } from '../world/state';
import { findTeleporterExit, getTeleporterFront } from '../world/teleporters';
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

/** Goes into a building, or through a gate to the place on its other side. */
function useEntrance(entrance: Furniture): void {
  if (isWayOut(entrance)) {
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

/** Takes the player from inside one teleporter to the next, and lets them step out of it. */
function teleport(teleporter: Furniture): void {
  const exit = findTeleporterExit(teleporter);

  if (!exit) {
    return;
  }

  const { x, y, rotation } = exit.furniture;
  const front = getTeleporterFront(exit.furniture);
  playBlip(660, 0.08);
  goTo({ room: exit.room, tile: { x, y }, facing: rotation * 2 });
  showEffect(player, 'star');
  walkTo(player, front.x, front.y);
  setTimeout(() => playBlip(990, 0.12), 90);
}

function enterTeleporter(teleporter: Furniture): void {
  const front = getTeleporterFront(teleporter);

  // The player stops somewhere else if the front can't be reached.
  if (player.x === front.x && player.y === front.y && room.furniture.includes(teleporter)) {
    landNow(player);
    stepInto(player, teleporter, () => teleport(teleporter));
  }
}

/** Walks to a building, gate or teleporter and goes through it. Returns false if this piece is something else. */
export function goThroughFurniture(furniture: Furniture): boolean {
  const entranceTile = getEntranceTile(furniture);

  if (entranceTile) {
    return walkTo(player, entranceTile.x, entranceTile.y, { onArrive: () => useEntrance(furniture) });
  }

  if (CATALOGUE[furniture.type].isTeleporter) {
    const front = getTeleporterFront(furniture);

    return walkTo(player, front.x, front.y, { onArrive: () => enterTeleporter(furniture) });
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
