import { TILE_HALF_HEIGHT, TILE_HALF_WIDTH } from '../config';
import { createSpriteCanvas } from '../drawing/canvas';
import { mixColours } from '../drawing/colour';
import { listPanes } from '../drawing/glassWall';
import { fillPolygon, projectPoint } from '../drawing/pixels';
import type { Context2D, RoomShape, Vector, Wall } from '../types';
import { getWallHeight, hasTile } from '../world/roomShapes';
import { getHourHere, room } from '../world/state';
import { hasGlassWalls } from './gardenView';
import { isSloping, raiseOrigin } from './ledges';
import { getDarkness, getSky } from './sky';
import { view } from './view';

// The light that falls through walls of glass onto the floor, with the shadows of the bars between the panes.

/** How far light gets into the room, and to the side, for every pixel that it comes from higher up. In tiles. */
const REACH = 1 / 13;
const LEAN = 1 / 42;

const SUNLIGHT = '#fff8d8';
const MOONLIGHT = '#8fb4ff';
const SUN_STRENGTH = 0.55;
const MOON_STRENGTH = 0.16;

/** From how dark it is the light comes from the moon. Right then there is none. */
const NIGHT_DARKNESS = 0.5;

/** An hour with a red sky, and in how many steps sunlight gets that colour. */
const SUNSET = 18.5;
const COLOUR_STEPS = 8;

const FILLED = '#ffffff';

interface Light {
  canvas: HTMLCanvasElement;
  /** Where the picture starts, in pixels from tile 0,0. */
  start: Vector;
}

/** Draws the light through all panes of a wall, as if the floor along it went on forever. */
function drawPanesOnFloor(context: Context2D, shapeOrigin: Vector, shape: RoomShape, wall: Wall): void {
  const origin = raiseOrigin(shapeOrigin, wall.base);

  const toFloor = (across: number, height: number) =>
    projectPoint(origin, wall.start + across - height * LEAN, wall.position + height * REACH);

  for (const { left, right, bottom, top } of listPanes(wall.end - wall.start, getWallHeight(shape, wall), null)) {
    const corners = [toFloor(left, bottom), toFloor(right, bottom), toFloor(right, top), toFloor(left, top)];
    fillPolygon(context, corners, FILLED);
  }
}

/** Fills all level floor that is at a height. */
function fillFloor(context: Context2D, shapeOrigin: Vector, shape: RoomShape, height: number): void {
  const origin = raiseOrigin(shapeOrigin, height);

  shape.floors.forEach((row, y) => {
    row.forEach((floor, x) => {
      if (hasTile(shape, x, y) && floor.height === height && !isSloping(floor)) {
        const corners = [
          projectPoint(origin, x, y),
          projectPoint(origin, x + 1, y),
          projectPoint(origin, x + 1, y + 1),
          projectPoint(origin, x, y + 1),
        ];
        fillPolygon(context, corners, FILLED);
      }
    });
  });
}

/** All light on the floor of a room. The sun and the moon are always behind the right walls. */
function createLight(shape: RoomShape, colour: string): Light {
  const { width, depth, highestFloor, walls } = shape;
  const start: Vector = [-depth * TILE_HALF_WIDTH, -highestFloor];
  const origin: Vector = [-start[0], -start[1]];
  const size: Vector = [(width + depth) * TILE_HALF_WIDTH, (width + depth) * TILE_HALF_HEIGHT + highestFloor];
  const light = createSpriteCanvas(...size);

  for (const wall of walls.filter(({ side }) => side === 'right')) {
    const part = createSpriteCanvas(...size);
    const floor = createSpriteCanvas(...size);
    drawPanesOnFloor(part.context, origin, shape, wall);
    fillFloor(floor.context, origin, shape, wall.base);
    part.context.globalCompositeOperation = 'destination-in';
    part.context.drawImage(floor.canvas, 0, 0);
    light.context.drawImage(part.canvas, 0, 0);
  }

  light.context.globalCompositeOperation = 'source-in';
  light.context.fillStyle = colour;
  light.context.fillRect(0, 0, ...size);

  return { canvas: light.canvas, start };
}

let shownLight: { light: Light; shape: RoomShape; colour: string } | null = null;

function getShownLight(colour: string): Light {
  if (shownLight?.shape !== room.shape || shownLight.colour !== colour) {
    shownLight = { light: createLight(room.shape, colour), shape: room.shape, colour };
  }

  return shownLight.light;
}

/** Draws the light on the floor of the current room, if it has glass walls. */
export function drawSunlight(context: Context2D): void {
  if (!hasGlassWalls(room)) {
    return;
  }

  const darkness = getDarkness(getHourHere());
  const isNight = darkness > NIGHT_DARKNESS;
  const strength = (Math.abs(darkness - NIGHT_DARKNESS) / NIGHT_DARKNESS) * (isNight ? MOON_STRENGTH : SUN_STRENGTH);
  const redness = Math.round(darkness * COLOUR_STEPS) / COLOUR_STEPS;
  const colour = isNight ? MOONLIGHT : mixColours(SUNLIGHT, getSky(SUNSET).bottom, redness);
  const { canvas, start } = getShownLight(colour);
  context.globalAlpha = strength;
  context.drawImage(canvas, view.originX + start[0], view.originY + start[1]);
  context.globalAlpha = 1;
}
