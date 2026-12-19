import { TILE_HALF_HEIGHT } from '../config';
import { createFloorSurface } from '../drawing/floors';
import { fillPolygon } from '../drawing/pixels';
import { CATALOGUE } from '../furniture/catalogue';
import { getCoveredTiles, getFootprint } from '../furniture/geometry';
import { getInitialState, getVariant } from '../furniture/states';
import type { Context2D, Point } from '../types';
import { getElement } from '../ui/elements';
import { getPlacementSpot } from '../ui/placementSpot';
import { uiState } from '../ui/uiState';
import { player } from '../world/characters';
import { canPlace, isInsideRoom } from '../world/room';
import { clock, room } from '../world/state';
import { drawBackground, getRoomBounds } from './background';
import { backgroundCanvas, lightCanvas, roomCanvas, roomContext } from './canvases';
import { getLift } from '../world/animation';
import { drawStandingItems } from './drawList';
import { drawJobMarkers } from './jobMarkers';
import { drawLighting } from './lighting';
import { fitRoom, type Size } from './roomFit';
import { drawSelection } from './selection';
import { getDarkness } from './sky';
import { getSurroundings } from './surroundings';
import { getCharacterPosition, toScreen, view } from './view';
import { drawWallFurniture, drawWallPreview, highlightWallSpot } from './wallFurniture';

/** Space to keep free for the toolbar, in CSS pixels. */
const TOOLBAR_HEIGHT = 70;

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
  const surroundings = getSurroundings();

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
      const { x, y, rotation, state } = furniture;
      const floor = createFloorSurface(context, toScreen(x, y), getFootprint(definition, rotation), { x, y });
      definition.draw(floor, surroundings, getVariant(definition, state, surroundings));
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
  const state = placement.movedFurniture?.state ?? getInitialState(definition);
  const colour = fits ? 'rgba(79,209,184,.5)' : 'rgba(255,90,90,.55)';

  if (definition.isOnWall) {
    drawWallPreview(context, definition, spot, state);
    highlightWallSpot(context, definition, spot, colour);

    return;
  }

  if (definition.isFlat) {
    const surroundings = getSurroundings();
    const floor = createFloorSurface(context, toScreen(x, y), getFootprint(definition, rotation), null);
    context.globalAlpha = 0.7;
    definition.draw(floor, surroundings, getVariant(definition, state, surroundings));
    context.globalAlpha = 1;
  }

  highlightTiles(context, getCoveredTiles(definition, x, y, rotation), colour);
}

function drawHighlights(context: Context2D): void {
  const { mode, placement, hoveredTile } = uiState;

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

  for (const character of room.characters) {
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
  const height = player.seat ? getLift(player) + 38 : 48;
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
  const darkness = getDarkness(clock.hour);

  context.clearRect(0, 0, view.width, view.height);
  context.drawImage(backgroundCanvas, 0, 0);
  drawWallFurniture(context);
  drawFlatFurniture(context);
  drawHighlights(context);
  drawDestination(context);
  drawShadows(context);
  drawStandingItems(context);
  drawLighting(context, darkness);
  drawSelection(context);
  drawPlayerMarker(context);
  drawJobMarkers(context);
}

/** The part of the stage that the side panel leaves free. It is the same while the panel is closed. */
function getFreeSize(stage: Size): Size {
  const { offsetLeft, offsetTop } = getElement('sidePanel');
  const isAtBottom = offsetLeft === 0;

  return isAtBottom
    ? { width: stage.width, height: offsetTop }
    : { width: offsetLeft, height: stage.height - TOOLBAR_HEIGHT };
}

/** Fits the current room to the window. The side panel doesn't matter for this, so that the room never moves for it. */
export function resizeRoom(): void {
  const { clientWidth, clientHeight } = getElement('stage');

  if (!clientWidth || !clientHeight) {
    return;
  }

  const stage = { width: clientWidth, height: clientHeight };
  Object.assign(view, fitRoom(stage, getFreeSize(stage), getRoomBounds(room.shape)));

  for (const canvas of [roomCanvas, lightCanvas]) {
    canvas.width = view.width;
    canvas.height = view.height;
  }

  roomCanvas.style.width = `${view.width * view.scale}px`;
  roomCanvas.style.height = `${view.height * view.scale}px`;
  roomContext.imageSmoothingEnabled = false;
  drawBackground();
}
