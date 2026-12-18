import { WALLS } from '../drawing/palette';
import { createWallSurface, type WallSurface } from '../drawing/walls';
import { CATALOGUE, type WallDefinition, type WallSurroundings } from '../furniture/catalogue';
import { getWallSpan } from '../furniture/wallSpots';
import type { Context2D, Spot, Vector } from '../types';
import { clock, room } from '../world/state';
import { getDarkness, getSky } from './sky';
import { view } from './view';

interface HangingItem {
  definition: WallDefinition;
  surface: WallSurface;
}

function createSurface(context: Context2D, definition: WallDefinition, spot: Spot): WallSurface | null {
  const span = getWallSpan(definition, spot);

  return span && createWallSurface(context, [view.originX, view.originY], span);
}

function listHangingItems(context: Context2D): HangingItem[] {
  return room.furniture.flatMap((furniture) => {
    const definition = CATALOGUE[furniture.type];
    const surface = definition.isOnWall ? createSurface(context, definition, furniture) : null;

    return definition.isOnWall && surface ? [{ definition, surface }] : [];
  });
}

export function getWallSurroundings(): WallSurroundings {
  return {
    trim: WALLS[room.wall].trim,
    sky: getSky(clock.hour),
    darkness: getDarkness(clock.hour),
    now: clock.now,
  };
}

/** Draws everything that hangs on the walls. */
export function drawWallFurniture(context: Context2D): void {
  const surroundings = getWallSurroundings();

  for (const { definition, surface } of listHangingItems(context)) {
    definition.draw(surface, surroundings);
  }
}

export function drawWallPreview(context: Context2D, definition: WallDefinition, spot: Spot): void {
  const surface = createSurface(context, definition, spot);

  if (surface) {
    context.globalAlpha = 0.7;
    definition.draw(surface, getWallSurroundings());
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
