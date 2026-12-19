import { createWallSurface, type WallSurface } from '../drawing/walls';
import { CATALOGUE } from '../furniture/catalogue';
import type { Surroundings, WallDefinition, WallSurroundings } from '../furniture/definition';
import { getVariant } from '../furniture/states';
import { getWallSpan } from '../furniture/wallSpots';
import type { Context2D, Room, RoomShape, Spot, Vector, WallSpan } from '../types';
import { room } from '../world/state';
import { getSurroundings, getWallSurroundings } from './surroundings';
import { isAreaInView, view } from './view';
import { getWallOrigin } from './walls';

interface HangingItem {
  definition: WallDefinition;
  surface: WallSurface;
  state: number;
}

function createSurface(
  context: Context2D,
  origin: Vector,
  shape: RoomShape,
  definition: WallDefinition,
  spot: Spot,
): WallSurface | null {
  const span = getWallSpan(definition, spot);

  return span && createWallSurface(context, getWallOrigin(origin, shape, span), span);
}

function createSurfaceInView(context: Context2D, definition: WallDefinition, spot: Spot): WallSurface | null {
  return createSurface(context, [view.originX, view.originY], room.shape, definition, spot);
}

function isInView({ side, position, start, end }: WallSpan): boolean {
  return side === 'left'
    ? isAreaInView({ x: position, y: start }, { width: 0, depth: end - start })
    : isAreaInView({ x: start, y: position }, { width: end - start, depth: 0 });
}

function listHangingItems(context: Context2D, origin: Vector, { furniture, shape }: Room): HangingItem[] {
  return furniture.flatMap((piece) => {
    const definition = CATALOGUE[piece.type];
    const surface = definition.isOnWall ? createSurface(context, origin, shape, definition, piece) : null;

    return definition.isOnWall && surface ? [{ definition, surface, state: piece.state }] : [];
  });
}

function listItemsInView(context: Context2D): HangingItem[] {
  return listHangingItems(context, [view.originX, view.originY], room).filter(({ surface }) => isInView(surface));
}

function drawHangingItem(
  { definition, surface, state }: HangingItem,
  wallSurroundings: WallSurroundings,
  surroundings: Surroundings,
): void {
  definition.draw(surface, wallSurroundings, getVariant(definition, state, surroundings));
}

/** Draws everything that hangs on the walls of the current room. */
export function drawWallFurniture(context: Context2D): void {
  for (const item of listItemsInView(context)) {
    drawHangingItem(item, getWallSurroundings(), getSurroundings());
  }
}

/** Draws everything that hangs on the walls of any room, for a picture of it. */
export function drawPicturedWallFurniture(
  context: Context2D,
  origin: Vector,
  picturedRoom: Room,
  wallSurroundings: WallSurroundings,
  surroundings: Surroundings,
): void {
  for (const item of listHangingItems(context, origin, picturedRoom)) {
    drawHangingItem(item, wallSurroundings, surroundings);
  }
}

export function drawWallPreview(context: Context2D, definition: WallDefinition, spot: Spot, state: number): void {
  const surface = createSurfaceInView(context, definition, spot);

  if (surface) {
    context.globalAlpha = 0.7;
    drawHangingItem({ definition, surface, state }, getWallSurroundings(), getSurroundings());
    context.globalAlpha = 1;
  }
}

export function highlightWallSpot(context: Context2D, definition: WallDefinition, spot: Spot, colour: string): void {
  const { depth, bottom, top } = definition;
  createSurfaceInView(context, definition, spot)?.fill(0, depth, bottom, top, colour);
}

/** The screen corners of all glass in the walls, to let light through. */
export function getGlassCorners(context: Context2D): Vector[][] {
  return listItemsInView(context).flatMap(({ definition: { glass }, surface }) => {
    if (!glass) {
      return [];
    }

    const { left, right, bottom, top } = glass;

    return [
      [
        surface.toScreen(left, bottom),
        surface.toScreen(right, bottom),
        surface.toScreen(right, top),
        surface.toScreen(left, top),
      ],
    ];
  });
}
