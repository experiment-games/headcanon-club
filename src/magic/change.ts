import { CATALOGUE, isScenery } from '../furniture/catalogue';
import type { FurnitureDefinition } from '../furniture/definition';
import { getCoveredTiles } from '../furniture/geometry';
import { getInitialState } from '../furniture/states';
import type { Furniture } from '../types';

// What a piece can look like after the spell Change. It covers the same tiles, so it either becomes something of the same
// size, or a small thing on every tile. Only its look is different: it is still the same piece to everything else.

function isOneTile({ width, depth }: FurnitureDefinition): boolean {
  return width === 1 && depth === 1;
}

/**
 * Whether anything can look like this. Something that costs coins would be an advertisement, and something that does
 * a thing of its own would send players to the wrong place.
 */
function canBeLook(definition: FurnitureDefinition): boolean {
  const { isFlat, isOnWall, isAlive, isBuilding, isCauldron, isTeleporter, entrance, givesThing, givesGarment } =
    definition;
  const stands = !isFlat && !isOnWall;
  const isSpecial = isAlive || isBuilding || isCauldron || isTeleporter || entrance || givesThing || givesGarment;
  const isTooTall = isScenery(definition) && !isFlat && !isOnWall && definition.height !== undefined;

  return (
    stands &&
    !isSpecial &&
    !isTooTall &&
    definition.unlockPrice === undefined &&
    definition.foundAt === undefined &&
    definition.category !== 'work'
  );
}

/** Whether someone who sits on a piece still has a seat under them if it looks like this. */
function isSeatFor(piece: FurnitureDefinition, look: FurnitureDefinition): boolean {
  return look.seats !== undefined && (isOneTile(look) || String(look.seats) === String(piece.seats));
}

/** Everything that a piece can look like. While someone sits on it, that is always a seat. */
export function listLooks({ type, occupants }: Furniture): FurnitureDefinition[] {
  const piece = CATALOGUE[type];
  const isOccupied = occupants.some(Boolean);

  return Object.values(CATALOGUE).filter((look) => {
    const fits = isOneTile(look) || (look.width === piece.width && look.depth === piece.depth);

    return look !== piece && fits && canBeLook(look) && (!isOccupied || isSeatFor(piece, look));
  });
}

/** Whether a piece can look like this right now. Someone may have sat down on it since the spell was cast. */
export function suits({ type, occupants }: Furniture, look: FurnitureDefinition): boolean {
  return !occupants.some(Boolean) || isSeatFor(CATALOGUE[type], look);
}

/** The pieces to draw instead of one that looks like something else. */
export function createLookPieces(furniture: Furniture, look: FurnitureDefinition): Furniture[] {
  const { type, x, y, rotation } = furniture;
  const tiles = isOneTile(look) ? getCoveredTiles(CATALOGUE[type], x, y, rotation) : [{ x, y }];

  return tiles.map((tile) => ({ ...furniture, ...tile, type: look.id, state: getInitialState(look) }));
}
