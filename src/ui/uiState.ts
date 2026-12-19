import type { DrawItem } from '../rendering/drawList';
import type { Furniture, Point, WallPoint } from '../types';

export type Mode = 'build' | 'wardrobe' | 'work' | 'unlock' | 'rooms' | null;

/** A piece that follows the mouse until it is put down. */
export interface Placement {
  type: string;
  rotation: number;
  /** Set when moving a piece that was already in the room. */
  movedFurniture?: Furniture;
}

export const uiState = {
  mode: null as Mode,
  placement: null as Placement | null,
  selectedFurniture: null as Furniture | null,
  hoveredTile: null as Point | null,
  hoveredWallPoint: null as WallPoint | null,
  hoveredItem: null as DrawItem | null,
};
