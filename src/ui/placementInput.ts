import { TILE_HALF_HEIGHT } from '../config';
import { CATALOGUE } from '../furniture/catalogue';
import { getCoveredTiles } from '../furniture/geometry';
import { getNearestWallSpot, getWallSpan } from '../furniture/wallSpots';
import { isPreviewAt } from '../rendering/drawList';
import { getTileAt, toScreen } from '../rendering/view';
import { getWallPointAt, toWallScreen } from '../rendering/walls';
import type { Vector } from '../types';
import { isHangingAt } from '../world/room';
import { getPlacementSpot } from './placementSpot';
import { uiState } from './uiState';

// Moves the piece that is being placed. Positions are those on the screen, in low-resolution pixels.

/** Puts the first tile of the piece at a position. A piece for a wall goes to the part of it straight above. */
export function movePlacementTo([x, y]: Vector): void {
  const { placement } = uiState;

  if (!placement) {
    return;
  }

  const definition = CATALOGUE[placement.type];

  if (!definition.isOnWall) {
    placement.position = getTileAt(x, y);

    return;
  }

  const wallPoint = getWallPointAt(x, y);

  if (wallPoint) {
    const { rotation, ...position } = getNearestWallSpot(definition, wallPoint);
    Object.assign(placement, { position, rotation });
  }
}

/** Whether a position is on the piece, or on the floor under it. */
export function isPlacementAt([x, y]: Vector): boolean {
  const { placement } = uiState;
  const spot = getPlacementSpot();

  if (!placement || !spot) {
    return false;
  }

  const definition = CATALOGUE[placement.type];

  if (definition.isOnWall) {
    const wallPoint = getWallPointAt(x, y);

    return wallPoint !== null && isHangingAt(definition, spot, wallPoint);
  }

  const pointedTile = getTileAt(x, y);
  const tiles = getCoveredTiles(definition, spot.x, spot.y, spot.rotation);

  return isPreviewAt(x, y) || tiles.some((tile) => tile.x === pointedTile.x && tile.y === pointedTile.y);
}

/** The position that movePlacementTo() needs to leave the piece where it is. */
export function getPlacementHandle(): Vector | null {
  const { placement } = uiState;
  const spot = getPlacementSpot();

  if (!placement || !spot) {
    return null;
  }

  const definition = CATALOGUE[placement.type];
  const span = definition.isOnWall ? getWallSpan(definition, spot) : null;

  if (span) {
    return toWallScreen(span, (span.start + span.end) / 2, 0);
  }

  const [x, y] = toScreen(spot.x, spot.y);

  return [x, y + TILE_HALF_HEIGHT];
}
