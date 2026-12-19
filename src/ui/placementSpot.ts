import type { Spot } from '../types';
import { uiState } from './uiState';

/** Where the piece that is being placed would go. Null if it isn't anywhere in the room yet. */
export function getPlacementSpot(): Spot | null {
  const { placement } = uiState;

  return placement?.position ? { ...placement.position, rotation: placement.rotation } : null;
}
