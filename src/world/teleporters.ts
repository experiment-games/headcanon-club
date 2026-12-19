import { CATALOGUE } from '../furniture/catalogue';
import type { FurnitureDefinition } from '../furniture/definition';
import { getCoveredTiles, getFrontTile } from '../furniture/geometry';
import { getInitialState } from '../furniture/states';
import type { Furniture, Point, Room } from '../types';
import { isOwnRoom } from './rooms';
import { isInsideShape } from './roomShapes';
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

/** Where people stand before they step into a teleporter, and after they step out. */
export function getTeleporterFront({ type, x, y, rotation }: Furniture): Point {
  return getFrontTile(CATALOGUE[type], x, y, rotation);
}

/** Whether someone can't step out of a teleporter, because of a wall or a chair in front of it. */
function isBlocked({ room: { shape, furniture: pieces }, furniture: teleporter }: PlacedTeleporter): boolean {
  const { x, y } = getTeleporterFront(teleporter);

  return (
    !isInsideShape(shape, x, y) ||
    pieces.some((piece) => {
      const definition = CATALOGUE[piece.type];
      const isSolid = !definition.isFlat && !definition.isOnWall;

      return (
        isSolid &&
        getCoveredTiles(definition, piece.x, piece.y, piece.rotation).some((tile) => tile.x === x && tile.y === y)
      );
    })
  );
}

/** The teleporter that one in the current room leads to: the next one in the same state. Null if there is no other one. */
export function findTeleporterExit(teleporter: Furniture): PlacedTeleporter | null {
  const connected = listTeleporters().filter(({ furniture }) => furniture.state === teleporter.state);
  const index = connected.findIndex(({ furniture }) => furniture === teleporter);
  const others = [...connected.slice(index + 1), ...connected.slice(0, index)];

  return others.find((other) => !isBlocked(other)) ?? null;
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
