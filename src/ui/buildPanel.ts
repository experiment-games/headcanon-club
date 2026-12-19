import { CATALOGUE } from '../furniture/catalogue';
import { saveGame } from '../save';
import { playBlip, playErrorBlip } from '../sound';
import type { Furniture, Point, WallPoint } from '../types';
import { room, tileMaps } from '../world/state';
import { updateSeatedCharacters, vacateFurniture } from '../world/characters';
import { discardFurniture } from '../world/furnitureActions';
import { addFurniture, canPlace, findOnWall, isInsideRoom, rebuildTileMaps, removeFurniture } from '../world/room';
import { getNewState } from '../world/teleporters';
import { setPressedItem, setUpCataloguePicker } from './cataloguePicker';
import { getElement } from './elements';
import { getPlacementSpot } from './placementSpot';
import { fillStylePicker, updateStylePicker } from './stylePicker';
import { uiState } from './uiState';

const floorStyles = getElement('floorStyles');
const wallStyles = getElement('wallStyles');

/** Shows which item and styles are in use. */
export function updateBuildPanel(): void {
  const { placement } = uiState;
  setPressedItem(placement && !placement.movedFurniture ? placement.type : null);
  updateStylePicker(floorStyles, 'floor');
  updateStylePicker(wallStyles, 'wall');
}

/** Stops placing. A piece that was being moved goes back to where it was. */
export function cancelPlacement(): void {
  const movedFurniture = uiState.placement?.movedFurniture;
  uiState.placement = null;

  if (movedFurniture) {
    room.furniture.push(movedFurniture);
    rebuildTileMaps();
    uiState.selectedFurniture = movedFurniture;
  }
}

/** Lets go of the piece that is being placed, moved or was selected. */
export function deselect(): void {
  cancelPlacement();
  uiState.selectedFurniture = null;
  updateBuildPanel();
}

/** Puts down the piece that is being placed, if it fits where it is. */
export function putDown(): void {
  const { placement } = uiState;
  const spot = getPlacementSpot();

  if (!placement || !spot) {
    return;
  }

  const { type, movedFurniture } = placement;
  const { x, y, rotation } = spot;

  if (!canPlace(CATALOGUE[type], x, y, rotation, movedFurniture)) {
    playErrorBlip();

    return;
  }

  if (movedFurniture) {
    Object.assign(movedFurniture, { x, y, rotation });
    cancelPlacement();
  } else {
    addFurniture(type, x, y, rotation, getNewState(CATALOGUE[type])); // Keep placing, so several can be put down in a row.
  }

  playBlip(700, 0.06);
  saveGame();
  updateBuildPanel();
}

/** Selects the clicked piece, or else whatever is on the clicked tile or part of the wall. */
export function selectAt(furniture: Furniture | undefined, { x, y }: Point, wallPoint: WallPoint | null): void {
  const furnitureOnTile = isInsideRoom(x, y) ? (tileMaps.solid[y][x] ?? tileMaps.flat[y][x]) : null;
  uiState.selectedFurniture = furniture ?? furnitureOnTile ?? (wallPoint && findOnWall(wallPoint));
  updateBuildPanel();
}

/** Turns the selected piece to the next rotation that fits. */
function rotateSelected(furniture: Furniture): void {
  const { type, x, y } = furniture;
  const rotations = [1, 2, 3].map((step) => (furniture.rotation + step) % 4);
  const rotation = rotations.find((option) => canPlace(CATALOGUE[type], x, y, option, furniture));

  if (rotation === undefined) {
    playErrorBlip();

    return;
  }

  furniture.rotation = rotation;
  rebuildTileMaps();
  updateSeatedCharacters(furniture);
  playBlip(600, 0.05);
  saveGame();
}

/** Rotates the piece that is being placed, or else the selected one. Items on a wall can't turn. */
export function rotate(): void {
  const { placement, selectedFurniture } = uiState;

  if (placement) {
    placement.rotation = CATALOGUE[placement.type].isOnWall ? placement.rotation : (placement.rotation + 1) % 4;
  } else if (selectedFurniture && !CATALOGUE[selectedFurniture.type].isOnWall) {
    rotateSelected(selectedFurniture);
  }
}

/** Lifts the selected piece. It stays visible where it was, so that a finger can drag it from there. */
export function moveSelected(): void {
  const { selectedFurniture } = uiState;

  if (selectedFurniture) {
    const { type, x, y, rotation } = selectedFurniture;
    vacateFurniture(selectedFurniture);
    removeFurniture(selectedFurniture);
    uiState.placement = { type, rotation, position: { x, y }, movedFurniture: selectedFurniture };
    uiState.selectedFurniture = null;
    updateBuildPanel();
  }
}

export function removeSelected(): void {
  const { selectedFurniture } = uiState;

  if (!selectedFurniture) {
    return;
  }

  discardFurniture(selectedFurniture);
  uiState.selectedFurniture = null;
  playBlip(300, 0.08);
  saveGame();
  updateBuildPanel();
}

function emptyRoom(): void {
  cancelPlacement();
  [...room.furniture].forEach(discardFurniture);
  uiState.selectedFurniture = null;
  playBlip(300, 0.08);
  saveGame();
  updateBuildPanel();
}

function startPlacing(type: string): void {
  cancelPlacement();
  uiState.placement = { type, rotation: 0, position: null };
  uiState.selectedFurniture = null;
  updateBuildPanel();
}

export function setUpBuildPanel(): void {
  setUpCataloguePicker(startPlacing);
  fillStylePicker(floorStyles, 'floor');
  fillStylePicker(wallStyles, 'wall');
  getElement('emptyRoomButton').onclick = emptyRoom;
}
