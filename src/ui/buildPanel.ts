import { TILE_HALF_HEIGHT, TILE_HALF_WIDTH } from '../config';
import { getContext } from '../drawing/canvas';
import { FLOORS, WALLS } from '../drawing/palette';
import { CATALOGUE, type FlatDefinition, type FurnitureDefinition, type SolidDefinition } from '../furniture/catalogue';
import { getFurnitureSprite, LAYERS } from '../furniture/furnitureSprites';
import { drawBackground } from '../rendering/background';
import { saveGame } from '../save';
import { playBlip, playErrorBlip } from '../sound';
import type { Furniture, Point } from '../types';
import { characters, room, tileMaps } from '../world/state';
import { freeStuckCharacters, updateSeatedCharacters, vacateFurniture } from '../world/characters';
import { setMusic } from '../world/furnitureActions';
import {
  addFurniture,
  canPlace,
  furnishDefaultRoom,
  isInsideRoom,
  rebuildTileMaps,
  removeFurniture,
} from '../world/room';
import { getElement, setPressed } from './elements';
import { uiState } from './uiState';

const catalogue = getElement('catalogue');
const floorStyles = getElement('floorStyles');
const wallStyles = getElement('wallStyles');

function pressOnly(container: HTMLElement, isPressed: (button: HTMLElement, index: number) => boolean): void {
  [...container.children].forEach((child, i) => {
    const button = child as HTMLElement;
    setPressed(button, isPressed(button, i));
  });
}

/** Shows what is selected, and which item and styles are in use. */
export function updateBuildPanel(): void {
  const { placement, selectedFurniture } = uiState;
  const newType = placement?.movedFurniture ? null : placement?.type;
  getElement('selectedFurniture').classList.toggle('visible', selectedFurniture !== null && !placement);

  if (selectedFurniture) {
    getElement('selectedFurnitureName').textContent = CATALOGUE[selectedFurniture.type].name;
  }

  pressOnly(catalogue, (button) => button.dataset.type === newType);
  pressOnly(floorStyles, (_button, i) => i === room.floor);
  pressOnly(wallStyles, (_button, i) => i === room.wall);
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

/** Puts down the piece that follows the mouse, if it fits. */
export function placeAt({ x, y }: Point): void {
  const { placement } = uiState;

  if (!placement) {
    return;
  }

  const { type, rotation, movedFurniture } = placement;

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

/** Selects the clicked piece, or else whatever stands or lies on the clicked tile. */
export function selectAt(furniture: Furniture | undefined, { x, y }: Point): void {
  const furnitureOnTile = isInsideRoom(x, y) ? (tileMaps.solid[y][x] ?? tileMaps.flat[y][x]) : null;
  uiState.selectedFurniture = furniture ?? furnitureOnTile;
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

/** Rotates the piece that is being placed, or else the selected one. */
export function rotate(): void {
  const { placement, selectedFurniture } = uiState;

  if (placement) {
    placement.rotation = (placement.rotation + 1) % 4;
  } else if (selectedFurniture) {
    rotateSelected(selectedFurniture);
  }
}

function moveSelected(): void {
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

function removeSelected(): void {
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

function resetRoom(): void {
  for (const character of characters) {
    character.seat = null;
    character.goal = null;
    character.path = [];
  }

  room.floor = 0;
  room.wall = 0;
  furnishDefaultRoom();
  freeStuckCharacters();
  uiState.selectedFurniture = null;
  uiState.placement = null;
  drawBackground();
  saveGame();
  updateBuildPanel();
}

function createFlatThumbnail(definition: FlatDefinition): HTMLCanvasElement {
  const { width, depth } = definition;
  const canvas = document.createElement('canvas');
  canvas.width = (width + depth) * TILE_HALF_WIDTH + 2;
  canvas.height = (width + depth) * TILE_HALF_HEIGHT + 2;
  definition.draw(getContext(canvas), [depth * TILE_HALF_WIDTH + 1, 1], width, depth, null, {
    musicOn: false,
    beat: 0,
  });

  return canvas;
}

/** Draws both layers of an item, without the empty space above and below it. */
function createSolidThumbnail(definition: SolidDefinition & { id: string }): HTMLCanvasElement {
  const sprites = LAYERS.map((layer) => getFurnitureSprite(definition, 0, 1, 0, layer)).filter(
    (sprite) => sprite !== null,
  );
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

function createCatalogueButton(definition: FurnitureDefinition): HTMLElement {
  const thumbnail = definition.isFlat ? createFlatThumbnail(definition) : createSolidThumbnail(definition);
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

function createStyleButton(name: string, background: string, onSelect: () => void): HTMLElement {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'swatch';
  button.title = name;
  button.setAttribute('aria-label', name);
  button.style.background = background;

  button.onclick = () => {
    onSelect();
    drawBackground();
    saveGame();
    updateBuildPanel();
  };

  return button;
}

export function setUpBuildPanel(): void {
  catalogue.append(...Object.values(CATALOGUE).map(createCatalogueButton));

  floorStyles.append(
    ...FLOORS.map(({ name, oddTile, evenTile }, i) =>
      createStyleButton(name, `linear-gradient(135deg,${oddTile} 50%,${evenTile} 50%)`, () => {
        room.floor = i;
      }),
    ),
  );

  wallStyles.append(
    ...WALLS.map(({ name, colour }, i) =>
      createStyleButton(name, colour, () => {
        room.wall = i;
      }),
    ),
  );

  getElement('rotateButton').onclick = rotate;
  getElement('moveButton').onclick = moveSelected;
  getElement('removeButton').onclick = removeSelected;
  getElement('resetButton').onclick = resetRoom;
}
