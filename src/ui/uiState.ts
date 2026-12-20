import type { DrawItem } from '../rendering/drawList';
import type { Furniture, Point, WallPoint } from '../types';
import { isDoorAt } from '../world/room';

export type Mode = 'build' | 'room' | 'you' | 'play' | 'unlock' | 'map' | null;

/** A piece that follows the mouse or is dragged by a finger, until it is put down. */
export interface Placement {
  type: string;
  rotation: number;
  /** Null for a new piece, while there is no mouse over the room. */
  position: Point | null;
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
  /** Whether a developer is changing a public room, see src/editor/. Nobody moves then. */
  isEditing: false,
  /** Whether the page is about to load again. The game stands still from then on, because its rooms can be other ones. */
  isRestarting: false,
};

/** Whether the mouse is on the door of the room, and a click would go through it. */
export function isDoorHovered(): boolean {
  const { mode, hoveredItem, hoveredWallPoint } = uiState;

  return mode !== 'build' && !hoveredItem && hoveredWallPoint !== null && isDoorAt(hoveredWallPoint);
}
