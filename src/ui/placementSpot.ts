import { CATALOGUE } from '../furniture/catalogue';
import { getNearestWallSpot } from '../furniture/wallSpots';
import type { Spot } from '../types';
import { uiState } from './uiState';

/** Where the piece that follows the mouse would go. Items for a wall go to the part of it straight above the mouse. */
export function getPlacementSpot(): Spot | null {
  const { placement, hoveredTile, hoveredWallPoint } = uiState;

  if (!placement || !hoveredTile || !hoveredWallPoint) {
    return null;
  }

  const definition = CATALOGUE[placement.type];

  return definition.isOnWall
    ? getNearestWallSpot(definition, hoveredWallPoint)
    : { ...hoveredTile, rotation: placement.rotation };
}
