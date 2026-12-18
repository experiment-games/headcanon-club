import { getContext } from '../drawing/canvas';
import { WALLS } from '../drawing/palette';
import { CATALOGUE, type FurnitureDefinition, type SolidDefinition, type WallDefinition } from '../furniture/catalogue';
import { getFurnitureSprites } from '../furniture/furnitureSprites';
import { createFlatImage, createWallImage } from '../furniture/itemImages';
import { getDarkness, getSky } from '../rendering/sky';
import { saveGame } from '../save';
import { playBlip, playErrorBlip } from '../sound';
import type { Furniture, Point, WallPoint } from '../types';
import { room, tileMaps } from '../world/state';
import { updateSeatedCharacters, vacateFurniture } from '../world/characters';
import { setMusic } from '../world/furnitureActions';
import { addFurniture, canPlace, findOnWall, isInsideRoom, rebuildTileMaps, removeFurniture } from '../world/room';
import { getElement, setPressed } from './elements';
import { getPlacementSpot } from './placementSpot';
import { fillStylePicker, updateStylePicker } from './stylePicker';
import { uiState } from './uiState';

const catalogue = getElement('catalogue');
const floorStyles = getElement('floorStyles');
const wallStyles = getElement('wallStyles');

/** Shows which item and styles are in use. */
export function updateBuildPanel(): void {
  const { placement } = uiState;
  const newType = placement?.movedFurniture ? null : placement?.type;

  catalogue.querySelectorAll('button').forEach((button) => setPressed(button, button.dataset.type === newType));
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

/** Puts down the piece that follows the mouse, if it fits. */
export function placeAtMouse(): void {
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
    addFurniture(type, x, y, rotation); // Keep placing, so several can be put down in a row.
  }

  playBlip(700, 0.06);
  saveGame();
  updateBuildPanel();
}

/** Selects the clicked piece, or else whatever is on the clicked tile or part of the wall. */
export function selectAt(furniture: Furniture | undefined, { x, y }: Point, wallPoint: WallPoint): void {
  const furnitureOnTile = isInsideRoom(x, y) ? (tileMaps.solid[y][x] ?? tileMaps.flat[y][x]) : null;
  uiState.selectedFurniture = furniture ?? furnitureOnTile ?? findOnWall(wallPoint);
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
    placement.rotation = (placement.rotation + 1) % 4;
  } else if (selectedFurniture && !CATALOGUE[selectedFurniture.type].isOnWall) {
    rotateSelected(selectedFurniture);
  }
}

export function moveSelected(): void {
  const { selectedFurniture } = uiState;

  if (selectedFurniture) {
    const { type, rotation } = selectedFurniture;
    vacateFurniture(selectedFurniture);
    removeFurniture(selectedFurniture);
    uiState.placement = { type, rotation, movedFurniture: selectedFurniture };
    uiState.selectedFurniture = null;
    updateBuildPanel();
  }
}

export function removeSelected(): void {
  const { selectedFurniture } = uiState;

  if (!selectedFurniture) {
    return;
  }

  vacateFurniture(selectedFurniture);
  removeFurniture(selectedFurniture);
  uiState.selectedFurniture = null;

  if (selectedFurniture.type === 'jukebox' && !room.furniture.some((furniture) => furniture.type === 'jukebox')) {
    setMusic(false);
  }

  playBlip(300, 0.08);
  saveGame();
  updateBuildPanel();
}

function emptyRoom(): void {
  cancelPlacement();

  for (const furniture of [...room.furniture]) {
    vacateFurniture(furniture);
    removeFurniture(furniture);
  }

  uiState.selectedFurniture = null;
  setMusic(false);
  playBlip(300, 0.08);
  saveGame();
  updateBuildPanel();
}

/** Draws both layers of an item, without the empty space above and below it. */
function createSolidThumbnail(definition: SolidDefinition & { id: string }): HTMLCanvasElement {
  const sprites = getFurnitureSprites(definition, 0, 1, 0);
  const { width } = sprites[0];
  const firstPixel = Math.min(...sprites.map(({ mask }) => mask.findIndex((value) => value > 0)));
  const lastPixel = Math.max(...sprites.map(({ mask }) => mask.findLastIndex((value) => value > 0)));
  const top = Math.floor(firstPixel / width);
  const bottom = Math.floor(lastPixel / width);

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = bottom - top + 1;
  const context = getContext(canvas);

  for (const sprite of sprites) {
    context.drawImage(sprite.canvas, 0, -top);
  }

  return canvas;
}

function createWallThumbnail(definition: WallDefinition): HTMLCanvasElement {
  const noon = 12;
  const surroundings = { trim: WALLS[0].trim, sky: getSky(noon), darkness: getDarkness(noon), now: 0 };

  return createWallImage(definition, 'right', surroundings).canvas;
}

function createThumbnail(definition: FurnitureDefinition): HTMLCanvasElement {
  if (definition.isOnWall) {
    return createWallThumbnail(definition);
  }

  return definition.isFlat ? createFlatImage(definition, 0).canvas : createSolidThumbnail(definition);
}

function createCatalogueButton(definition: FurnitureDefinition): HTMLElement {
  const thumbnail = createThumbnail(definition);
  const scale = Math.min(2, 84 / thumbnail.width, 56 / thumbnail.height);
  thumbnail.style.width = `${thumbnail.width * scale}px`;
  thumbnail.style.height = `${thumbnail.height * scale}px`;

  const button = document.createElement('button');
  button.type = 'button';
  button.dataset.type = definition.id;
  button.append(thumbnail, definition.name);

  button.onclick = () => {
    cancelPlacement();
    uiState.placement = { type: definition.id, rotation: 0 };
    uiState.selectedFurniture = null;
    updateBuildPanel();
  };

  return button;
}

export function setUpBuildPanel(): void {
  catalogue.append(...Object.values(CATALOGUE).map(createCatalogueButton));

  fillStylePicker(floorStyles, 'floor');
  fillStylePicker(wallStyles, 'wall');
  getElement('emptyRoomButton').onclick = emptyRoom;
}
