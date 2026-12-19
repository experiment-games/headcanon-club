import { createWallSurface, type WallSurface } from '../drawing/walls';
import { CATALOGUE } from '../furniture/catalogue';
import type { WallDefinition } from '../furniture/definition';
import { getVariant } from '../furniture/states';
import { getWallSpan } from '../furniture/wallSpots';
import type { Context2D, Spot, Vector, WallSpan } from '../types';
import { room } from '../world/state';
import { getSurroundings, getWallSurroundings } from './surroundings';
import { isAreaInView, view } from './view';

interface HangingItem {
  definition: WallDefinition;
  surface: WallSurface;
  state: number;
}

function createSurface(context: Context2D, definition: WallDefinition, spot: Spot): WallSurface | null {
  const span = getWallSpan(definition, spot);

  return span && createWallSurface(context, [view.originX, view.originY], span);
}

function isInView({ side, position, start, end }: WallSpan): boolean {
  return side === 'left'
    ? isAreaInView({ x: position, y: start }, { width: 0, depth: end - start })
    : isAreaInView({ x: start, y: position }, { width: end - start, depth: 0 });
}

function listHangingItems(context: Context2D): HangingItem[] {
  return room.furniture.flatMap((furniture) => {
    const definition = CATALOGUE[furniture.type];
    const surface = definition.isOnWall ? createSurface(context, definition, furniture) : null;

    return definition.isOnWall && surface && isInView(surface) ? [{ definition, surface, state: furniture.state }] : [];
  });
}

function drawHangingItem({ definition, surface, state }: HangingItem): void {
  definition.draw(surface, getWallSurroundings(), getVariant(definition, state, getSurroundings()));
}

/** Draws everything that hangs on the walls. */
export function drawWallFurniture(context: Context2D): void {
  listHangingItems(context).forEach(drawHangingItem);
}

export function drawWallPreview(context: Context2D, definition: WallDefinition, spot: Spot, state: number): void {
  const surface = createSurface(context, definition, spot);

  if (surface) {
    context.globalAlpha = 0.7;
    drawHangingItem({ definition, surface, state });
    context.globalAlpha = 1;
  }
}

export function highlightWallSpot(context: Context2D, definition: WallDefinition, spot: Spot, colour: string): void {
  const { depth, bottom, top } = definition;
  createSurface(context, definition, spot)?.fill(0, depth, bottom, top, colour);
}

/** The screen corners of all glass in the walls, to let light through. */
export function getGlassCorners(context: Context2D): Vector[][] {
  return listHangingItems(context).flatMap(({ definition: { glass }, surface }) => {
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
