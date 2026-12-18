import { ROOM_DEPTH, ROOM_WIDTH, TILE_HALF_HEIGHT, WALL_HEIGHT } from '../config';
import { fillPolygon } from '../drawing/pixels';
import { CATALOGUE } from '../furniture/catalogue';
import { getCoveredTiles, getFootprint } from '../furniture/geometry';
import type { Context2D, Furniture, Point } from '../types';
import { getElement } from '../ui/elements';
import { getPlacementSpot } from '../ui/placementSpot';
import { uiState } from '../ui/uiState';
import { player } from '../world/characters';
import { canPlace, isInsideRoom } from '../world/room';
import { characters, clock, room } from '../world/state';
import { drawBackground } from './background';
import { backgroundCanvas, lightCanvas, roomCanvas, roomContext } from './canvases';
import { drawStandingItems, getSeatHeight } from './drawList';
import { drawJobMarkers } from './jobMarkers';
import { drawLighting } from './lighting';
import { getDarkness } from './sky';
import { getCharacterPosition, toScreen, view } from './view';
import { drawWallFurniture, drawWallPreview, highlightWallSpot } from './wallFurniture';

/** Fills a diamond shape inside a tile. */
function fillDiamond(context: Context2D, { x, y }: Point, halfWidth: number, halfHeight: number, colour: string): void {
  const [screenX, top] = toScreen(x, y);
  const middle = top + TILE_HALF_HEIGHT;

  fillPolygon(
    context,
    [
      [screenX, middle - halfHeight],
      [screenX + halfWidth, middle],
      [screenX, middle + halfHeight],
      [screenX - halfWidth, middle],
    ],
    colour,
  );
}

function highlightTiles(context: Context2D, tiles: Point[], colour: string): void {
  for (const tile of tiles) {
    if (isInsideRoom(tile.x, tile.y)) {
      fillDiamond(context, tile, 14, 7, colour);
    }
  }
}

function drawFlatFurniture(context: Context2D): void {
  const surroundings = { musicOn: room.musicOn, beat: clock.beat };

  // Larger items go underneath smaller ones.
  const flatFurniture = room.furniture
    .filter((furniture) => CATALOGUE[furniture.type].isFlat)
    .sort(
      (first, second) =>
        CATALOGUE[second.type].width - CATALOGUE[first.type].width || first.x + first.y - second.x - second.y,
    );

  for (const furniture of flatFurniture) {
    const definition = CATALOGUE[furniture.type];

    if (definition.isFlat) {
      const { width, depth } = getFootprint(definition, furniture.rotation);
      definition.draw(context, toScreen(furniture.x, furniture.y), width, depth, furniture, surroundings);
    }
  }
}

/** Shows where a new or moved piece would go, and whether it fits. */
function drawPlacement(context: Context2D): void {
  const { placement } = uiState;
  const spot = getPlacementSpot();

  if (!placement || !spot) {
    return;
  }

  const { x, y, rotation } = spot;
  const definition = CATALOGUE[placement.type];
  const fits = canPlace(definition, x, y, rotation, placement.movedFurniture);
  const colour = fits ? 'rgba(79,209,184,.5)' : 'rgba(255,90,90,.55)';

  if (definition.isOnWall) {
    drawWallPreview(context, definition, spot);
    highlightWallSpot(context, definition, spot, colour);

    return;
  }

  if (definition.isFlat) {
    const { width, depth } = getFootprint(definition, rotation);
    const surroundings = { musicOn: room.musicOn, beat: clock.beat };
    context.globalAlpha = 0.7;
    definition.draw(context, toScreen(x, y), width, depth, null, surroundings);
    context.globalAlpha = 1;
  }

  highlightTiles(context, getCoveredTiles(definition, x, y, rotation), colour);
}

function highlightSelected(context: Context2D, furniture: Furniture): void {
  const { type, x, y, rotation } = furniture;
  const definition = CATALOGUE[type];
  const colour = 'rgba(255,201,77,.45)';

  if (definition.isOnWall) {
    highlightWallSpot(context, definition, furniture, colour);
  } else {
    highlightTiles(context, getCoveredTiles(definition, x, y, rotation), colour);
  }
}

function drawHighlights(context: Context2D): void {
  const { mode, placement, selectedFurniture, hoveredTile } = uiState;

  if (mode === 'build' && selectedFurniture) {
    highlightSelected(context, selectedFurniture);
  }

  if (placement) {
    drawPlacement(context);
  } else if (hoveredTile && mode !== 'build') {
    highlightTiles(context, [hoveredTile], 'rgba(255,255,255,.2)');
  }
}

/** Marks the tile that the player is walking to. */
function drawDestination(context: Context2D): void {
  const destination = player.path.at(-1) ?? player.nextTile;

  if (destination) {
    const shrink = Math.floor(clock.now * 4) % 2;
    fillDiamond(context, destination, 10 - shrink * 2, 5 - shrink, 'rgba(255,201,77,.6)');
  }
}

function drawShadows(context: Context2D): void {
  context.fillStyle = 'rgba(20,14,50,.3)';

  for (const character of characters) {
    if (!character.seat) {
      const [x, y] = getCharacterPosition(character).map(Math.round);
      context.fillRect(x - 5, y - 2, 10, 1);
      context.fillRect(x - 6, y - 1, 12, 2);
      context.fillRect(x - 5, y + 1, 10, 1);
    }
  }
}

/** Draws the arrow above the player. */
function drawPlayerMarker(context: Context2D): void {
  const [screenX, screenY] = getCharacterPosition(player);
  const height = player.seat ? getSeatHeight(player) + 38 : 48;
  const bounce = Math.floor(clock.now * 3) % 2;
  const x = Math.round(screenX);
  const y = Math.round(screenY - height - bounce);

  context.fillStyle = '#1b1730';
  context.fillRect(x - 4, y - 4, 8, 3);
  context.fillRect(x - 2, y - 1, 4, 2);
  context.fillStyle = '#ffc94d';
  context.fillRect(x - 3, y - 3, 6, 1);
  context.fillRect(x - 2, y - 2, 4, 1);
  context.fillRect(x - 1, y - 1, 2, 1);
}

/** Draws one frame. */
export function renderRoom(): void {
  const context = roomContext;
  const darkness = getDarkness(room.hour);

  context.clearRect(0, 0, view.width, view.height);
  context.drawImage(backgroundCanvas, 0, 0);
  drawWallFurniture(context);
  drawFlatFurniture(context);
  drawHighlights(context);
  drawDestination(context);
  drawShadows(context);
  drawStandingItems(context);
  drawLighting(context, darkness);
  drawPlayerMarker(context);
  drawJobMarkers(context);
}

/** Fits the room to the window, at the largest whole scale. */
export function resizeRoom(): void {
  const { clientWidth, clientHeight } = getElement('stage');

  if (!clientWidth || !clientHeight) {
    return;
  }

  const fittingScale = Math.floor(Math.min(clientWidth / 350, (clientHeight - 70) / 272));
  const roomHeight = WALL_HEIGHT + (ROOM_WIDTH + ROOM_DEPTH) * TILE_HALF_HEIGHT + 6;
  view.scale = Math.max(1, Math.min(4, fittingScale));
  view.width = Math.ceil(clientWidth / view.scale);
  view.height = Math.ceil(clientHeight / view.scale);
  view.originX = Math.round(view.width / 2 - (ROOM_WIDTH - ROOM_DEPTH) * 8);
  view.originY = Math.round((view.height - roomHeight) / 2 + WALL_HEIGHT - 14 / view.scale);

  for (const canvas of [roomCanvas, lightCanvas]) {
    canvas.width = view.width;
    canvas.height = view.height;
  }

  roomCanvas.style.width = `${view.width * view.scale}px`;
  roomCanvas.style.height = `${view.height * view.scale}px`;
  roomContext.imageSmoothingEnabled = false;
  drawBackground();
}
