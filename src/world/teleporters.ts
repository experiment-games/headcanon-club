import { CATALOGUE } from '../furniture/catalogue';
import type { FurnitureDefinition } from '../furniture/definition';
import { getCoveredTiles } from '../furniture/geometry';
import { getInitialState } from '../furniture/states';
import type { Destination, Furniture, Point, Room } from '../types';
import { isOwnRoom } from './rooms';
import { ownRooms, room } from './state';

interface PlacedTeleporter {
  room: Room;
  furniture: Furniture;
}

/** Every teleporter that can be connected to those in the current room. */
function listTeleporters(): PlacedTeleporter[] {
  const connectedRooms = isOwnRoom(room) ? ownRooms : [room];

  return connectedRooms.flatMap((connectedRoom) =>
    connectedRoom.furniture
      .filter(({ type }) => CATALOGUE[type].isTeleporter)
      .map((furniture) => ({ room: connectedRoom, furniture })),
  );
}

/** Whether something stands on a tile, such as a chair on top of a teleporter. */
function isBlocked({ furniture }: Room, { x, y }: Point): boolean {
  return furniture.some((piece) => {
    const definition = CATALOGUE[piece.type];
    const isSolid = !definition.isFlat && !definition.isOnWall;

    return (
      isSolid &&
      getCoveredTiles(definition, piece.x, piece.y, piece.rotation).some((tile) => tile.x === x && tile.y === y)
    );
  });
}

/** Where a teleporter in the current room leads: to the next one in the same state. Null if there is no other one. */
export function findTeleporterExit(teleporter: Furniture): Destination | null {
  const connected = listTeleporters().filter(({ furniture }) => furniture.state === teleporter.state);
  const index = connected.findIndex(({ furniture }) => furniture === teleporter);
  const others = [...connected.slice(index + 1), ...connected.slice(0, index)];
  const exit = others.find((other) => !isBlocked(other.room, other.furniture));

  return exit ? { room: exit.room, tile: { x: exit.furniture.x, y: exit.furniture.y } } : null;
}

/**
 * The state of a new teleporter. It completes a pair if there is one without a partner, or else it starts the next pair.
 * When every state has a pair, it joins the smallest group.
 */
function chooseTeleporterState({ stateCount = 1 }: FurnitureDefinition): number {
  const teleporters = listTeleporters();
  const counts = Array.from(
    { length: stateCount },
    (_value, state) => teleporters.filter(({ furniture }) => furniture.state === state).length,
  );
  const single = counts.indexOf(1);

  return single >= 0 ? single : counts.indexOf(Math.min(...counts));
}

/** The state of a piece that is about to be placed in the current room. */
export function getNewState(definition: FurnitureDefinition): number {
  return definition.isTeleporter ? chooseTeleporterState(definition) : getInitialState(definition);
}
