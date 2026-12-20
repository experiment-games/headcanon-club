import { CATALOGUE } from '../furniture/catalogue';
import type { Furniture, Room, Vector, Wire } from '../types';
import { getPlaceData, type PlaceId } from '../world/places';
import { room } from '../world/state';

// Wires go from one piece to another. They belong to the room, and are saved along with its furniture. In a public room,
// those of the player are only there for them, until they leave: nobody can change a room that everyone shares.

/** How many wires a room can have. Nobody can follow a machine with more of them. */
export const MOST_WIRES = 80;

/** Whether a spark can do something in a piece. */
function canReceive({ type }: Furniture): boolean {
  const { interaction, onSpark } = CATALOGUE[type];

  return Boolean(interaction ?? onSpark);
}

/** Whether a wire can go to or from a piece. */
export function isWirable(furniture: Furniture): boolean {
  const { seats, isFloorPlate, getSparkBeats } = CATALOGUE[furniture.type];

  return canReceive(furniture) || Boolean(seats ?? isFloorPlate ?? getSparkBeats);
}

/** The wires of a room between pieces that are there. One that is being moved is not. */
export function listRoomWires({ wires, furniture }: Room): Wire[] {
  return wires.filter(({ from, to }) => furniture.includes(from) && furniture.includes(to));
}

/** The wires that go on from a piece, in the order in which they were made. */
export function listWiresFrom(furniture: Furniture): Wire[] {
  return room.wires.filter(({ from }) => from === furniture);
}

function isBetween(wire: Wire, first: Furniture, second: Furniture): boolean {
  return (wire.from === first && wire.to === second) || (wire.from === second && wire.to === first);
}

/** Whether a wire can be put between two pieces, or there is one to take away. */
export function canToggleWire(from: Furniture, to: Furniture): boolean {
  if (room.wires.some((wire) => isBetween(wire, from, to))) {
    return true;
  }

  const isUseful = isWirable(from) && isWirable(to) && (canReceive(from) || canReceive(to));

  return from !== to && isUseful && room.wires.length < MOST_WIRES;
}

/**
 * Puts a wire between two pieces, or takes away the one that is there. It goes the other way around if a spark could do
 * nothing at its end, such as in a chair. Returns whether there is a wire now, or null if nothing can be done.
 */
export function toggleWire(from: Furniture, to: Furniture): boolean | null {
  if (!canToggleWire(from, to)) {
    return null;
  }

  const otherWires = room.wires.filter((wire) => !isBetween(wire, from, to));
  const isThere = otherWires.length < room.wires.length;
  const wire = canReceive(to) ? { from, to } : { from: to, to: from };
  room.wires = isThere ? otherWires : [...otherWires, wire];

  return !isThere;
}

/** Takes away the wires of a piece that is gone. */
export function removeWiresOf(furniture: Furniture): void {
  room.wires = room.wires.filter(({ from, to }) => from !== furniture && to !== furniture);
}

/** Leaves only the wires in a public room that are always there, and none of the player. */
export function layPublicWires(publicRoom: Room): void {
  const findPiece = ([x, y]: Vector) =>
    publicRoom.furniture.find((piece) => piece.x === x && piece.y === y && isWirable(piece));

  publicRoom.wires = getPlaceData(publicRoom.shape.id as PlaceId).wires.flatMap((ends) => {
    const [from, to] = ends.map(findPiece);

    return from && to ? [{ from, to }] : [];
  });
}
