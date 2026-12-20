import { DOOR_HEIGHT } from '../config';
import { createFloorSurface } from '../drawing/floors';
import { createWallSurface } from '../drawing/walls';
import { CATALOGUE } from '../furniture/catalogue';
import { getBlockedTiles, getFootprint } from '../furniture/geometry';
import { getVariant } from '../furniture/states';
import { isFrog } from '../magic/charms';
import type { Context2D, Point } from '../types';
import { getElement } from '../ui/elements';
import { getPlacementSpot } from '../ui/placementSpot';
import { isDoorHovered, uiState } from '../ui/uiState';
import { player } from '../world/characters';
import { canPlace, getDoorSpan, isInsideRoom } from '../world/room';
import { hasTile } from '../world/roomShapes';
import { clock, getHourHere, room } from '../world/state';
import { getNewState } from '../world/teleporters';
import { drawActivityMarkers, drawLitTiles } from './activityMarkers';
import { type Bounds, drawBackground, drawForeground, getRoomBounds } from './background';
import { setUpCamera, updateCamera } from './camera';
import { glassCanvas, lightCanvas, roomCanvas, roomContext } from './canvases';
import { getLift } from '../world/animation';
import { drawConfetti } from './confetti';
import { drawStandingItems } from './drawList';
import { drawFlatFurniture } from './flatFurniture';
import { drawGardenView } from './gardenView';
import { drawFlyingEarth, drawHoles } from './holes';
import { drawLighting } from './lighting';
import { drawFloatingShadows } from './floatingShadow';
import { drawMagic } from './magic';
import type { Size } from './roomFit';
import { drawSelection } from './selection';
import { getDarkness } from './sky';
import { drawSoapBubbles } from './soapBubbles';
import { drawSunlight } from './sunlight';
import { getSurroundings } from './surroundings';
import { fillTile, getCharacterPosition, isAreaInView, toScreen, view } from './view';
import { drawWallFurniture, drawWallPreview, highlightWallSpot } from './wallFurniture';
import { getWallOrigin } from './walls';
import { drawWires } from './wires';

/** Space to keep free for the toolbar, in CSS pixels. */
const TOOLBAR_HEIGHT = 70;

/** How much of the land around a place outside the view shows beyond its edge, in low-resolution pixels. */
const OUTSKIRTS_MARGIN = { across: 72, down: 44 };

function highlightTiles(context: Context2D, tiles: Point[], colour: string): void {
  for (const tile of tiles) {
    if (player.isFlying ? hasTile(room.shape, tile.x, tile.y) : isInsideRoom(tile.x, tile.y)) {
      fillTile(context, tile, 14, colour);
    }
  }
}

function drawFlatFurnitureInView(context: Context2D): void {
  const furniture = room.furniture.filter(({ type, x, y, rotation }) =>
    isAreaInView({ x, y }, getFootprint(CATALOGUE[type], rotation)),
  );
  drawFlatFurniture(context, [view.originX, view.originY], room.shape, furniture, getSurroundings());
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
  const state = placement.movedFurniture?.state ?? getNewState(definition);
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

  highlightTiles(context, getBlockedTiles(definition, x, y, rotation), colour);
}

function highlightDoor(context: Context2D): void {
  const span = getDoorSpan();
  const origin = getWallOrigin([view.originX, view.originY], room.shape, span);
  const surface = createWallSurface(context, origin, span);
  surface.fill(0.05, 0.95, 0, DOOR_HEIGHT, 'rgba(255,255,255,.25)');
}

function drawHighlights(context: Context2D): void {
  const { mode, placement, hoveredTile } = uiState;

  if (placement) {
    drawPlacement(context);
  } else if (isDoorHovered()) {
    highlightDoor(context);
  } else if (hoveredTile && mode !== 'build') {
    highlightTiles(context, [hoveredTile], 'rgba(255,255,255,.2)');
  }
}

/** Marks the tile that the player is walking to. While running, there are other tiles to look at. */
function drawDestination(context: Context2D): void {
  const destination = player.path.at(-1) ?? player.nextTile;

  if (destination && player.runStepDuration === null) {
    const shrink = Math.floor(clock.now * 4) % 2;
    fillTile(context, destination, 10 - shrink * 2, 'rgba(255,201,77,.6)');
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

/** How high the arrow is above the feet of the player. */
function getMarkerHeight(): number {
  if (isFrog(player)) {
    return player.look?.clothes.hat ? 40 : 30;
  }

  return player.seat ? 38 : 48;
}

/** Draws the arrow above the player. */
function drawPlayerMarker(context: Context2D): void {
  if (!room.characters.includes(player)) {
    return;
  }

  const [screenX, screenY] = getCharacterPosition(player);
  const height = getLift(player) + getMarkerHeight();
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

/** What the view has to fit of the current room: all of it, and outside some of the land around it. */
function getViewBounds(): Bounds {
  const { left, right, top, bottom } = getRoomBounds(room.shape);
  const { across, down } = room.shape.isOutdoors ? OUTSKIRTS_MARGIN : { across: 0, down: 0 };

  return { left: left - across, right: right + across, top: top - down, bottom: bottom + down };
}

/** What else to draw on top of everything, such as the tools of a developer. */
export const overlays = new Set<(context: Context2D) => void>();

/** Draws one frame. */
export function renderRoom(): void {
  updateCamera();
  const context = roomContext;
  const darkness = getDarkness(getHourHere());

  context.clearRect(0, 0, view.width, view.height);
  drawBackground(context);
  drawGardenView(context);
  drawWallFurniture(context);
  drawFlatFurnitureInView(context);
  drawSunlight(context);
  drawLitTiles(context);
  drawHighlights(context);
  drawDestination(context);
  drawHoles(context);
  drawFloatingShadows(context);
  drawShadows(context);
  drawStandingItems(context);
  drawFlyingEarth(context);
  drawForeground(context);
  drawLighting(context, darkness);
  drawSelection(context);
  drawWires(context);
  drawSoapBubbles(context);
  drawMagic(context);
  drawPlayerMarker(context);
  drawActivityMarkers(context);
  drawConfetti(context);
  overlays.forEach((drawOverlay) => drawOverlay(context));
}

/** The part of the stage that the side panel leaves free. It is the same while the panel is closed. */
export function getFreeSize(stage: Size): Size {
  const { offsetLeft, offsetTop } = getElement('panelSpace');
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

  const size = { width: clientWidth, height: clientHeight };
  const { offsetTop, offsetHeight } = getElement('brand');
  const clear = { top: offsetTop + offsetHeight, bottom: getElement('toolbar').offsetTop };
  setUpCamera({ size, free: getFreeSize(size), clear }, getViewBounds());

  for (const canvas of [roomCanvas, lightCanvas, glassCanvas]) {
    canvas.width = view.width;
    canvas.height = view.height;
  }

  roomCanvas.style.width = `${view.width * view.scale}px`;
  roomCanvas.style.height = `${view.height * view.scale}px`;
  roomContext.imageSmoothingEnabled = false;
}
