import { drawLine } from '../drawing/pixels';
import { CATALOGUE } from '../furniture/catalogue';
import { WAY_COLOURS } from '../furniture/inventorShape';
import { getMiddle } from '../furniture/middle';
import { getModelHeight } from '../furniture/model';
import { getWallSpan } from '../furniture/wallSpots';
import type { Context2D, Furniture, Vector, Wire } from '../types';
import { clock, room } from '../world/state';
import { getSparkAge, isHoldingSpark, listSparks } from '../wires/sparks';
import { spool } from '../wires/spoolState';
import { isWirable, listRoomWires, listWiresFrom } from '../wires/wires';
import { toScreen } from './view';
import { toWallScreen } from './walls';

// Draws the wires and sparks of a room, but only while the player holds the spool. Without it, there is only a little
// flash where a spark arrives.

const INK = '#1b1730';
const COPPER = '#e08a4f';
const BRASS = '#ffd75e';
const WHITE = '#fffdf6';

/** Where a wire goes into a piece: as a share of its height, and how high at most, in pixels. */
const END_SHARE = 0.35;
const HIGHEST_END = 15;

/** How far a wire hangs down in the middle, for every pixel of its length, and at most. */
const SAG = 0.16;
const DEEPEST_SAG = 16;

/** How far apart the dots are that go along a wire to show its direction, in pixels, and how fast they go. */
const DOT_DISTANCE = 16;
const DOT_SPEED = 10;

const FLASH_SECONDS = 0.35;

/** Where wires go into a piece, on the screen. */
export function getWireEnd(furniture: Furniture): Vector {
  const definition = CATALOGUE[furniture.type];

  if (definition.isOnWall) {
    const span = getWallSpan(definition, furniture);

    return span
      ? toWallScreen(span, (span.start + span.end) / 2, (definition.bottom + definition.top) / 2)
      : toScreen(furniture.x, furniture.y);
  }

  const { x, y } = getMiddle(furniture);
  const isOpen = definition.openState === furniture.state;
  const height = isOpen ? 0 : Math.min(HIGHEST_END, getModelHeight(definition) * END_SHARE);

  return toScreen(x + 0.5, y + 0.5, height);
}

/** A point of a wire that hangs between two places, from 0 at its start to 1 at its end. */
function getPointOn([startX, startY]: Vector, [endX, endY]: Vector, progress: number): Vector {
  const length = Math.hypot(endX - startX, endY - startY);
  const sag = Math.min(DEEPEST_SAG, length * SAG) * 4 * progress * (1 - progress);

  return [Math.round(startX + (endX - startX) * progress), Math.round(startY + (endY - startY) * progress + sag)];
}

function drawHangingWire(context: Context2D, start: Vector, end: Vector, colour: string): void {
  const length = Math.hypot(end[0] - start[0], end[1] - start[1]);
  const partCount = Math.max(2, Math.ceil(length / 6));
  const points = Array.from({ length: partCount + 1 }, (_point, i) => getPointOn(start, end, i / partCount));

  for (const [offsetY, lineColour] of [
    [1, INK],
    [-1, INK],
    [0, colour],
  ] as [number, string][]) {
    for (let i = 1; i < points.length; i++) {
      const [fromX, fromY] = points[i - 1];
      const [toX, toY] = points[i];
      drawLine(context, [fromX, fromY + offsetY], [toX, toY + offsetY], lineColour);
    }
  }

  context.fillStyle = WHITE;

  for (let along = (clock.now * DOT_SPEED) % DOT_DISTANCE; along < length; along += DOT_DISTANCE) {
    const [x, y] = getPointOn(start, end, along / length);
    context.fillRect(x - 1, y, 2, 1);
  }
}

/** Wires that take turns have the colours of both ways. */
function getWireColour(wire: Wire): string {
  const isTwoWay = CATALOGUE[wire.from.type].sendsTwoWays;

  return isTwoWay ? WAY_COLOURS[listWiresFrom(wire.from).indexOf(wire) % 2] : COPPER;
}

/** A small socket on everything that a wire can go to. */
function drawSocket(context: Context2D, [left, top]: Vector, colour: string, size: number): void {
  const x = Math.round(left);
  const y = Math.round(top);
  context.fillStyle = INK;
  context.fillRect(x - size - 1, y - size, size * 2 + 3, size * 2 + 1);
  context.fillRect(x - size, y - size - 1, size * 2 + 1, size * 2 + 3);
  context.fillStyle = colour;
  context.fillRect(x - size, y - size, size * 2 + 1, size * 2 + 1);
  context.fillStyle = INK;
  context.fillRect(x, y, 1, 1);
}

/** Draws a star of whole pixels, which gets smaller and larger again. */
function drawStar(context: Context2D, [x, y]: Vector, size: number): void {
  context.fillStyle = BRASS;
  context.fillRect(x - size, y, size * 2 + 1, 1);
  context.fillRect(x, y - size, 1, size * 2 + 1);
  context.fillRect(x - 1, y - 1, 3, 3);
  context.fillStyle = WHITE;
  context.fillRect(x - 1, y, 3, 1);
  context.fillRect(x, y - 1, 1, 3);
}

/** Four sparks that fly away from the place where a spark came in. */
function drawFlash(context: Context2D, furniture: Furniture): void {
  const age = getSparkAge(furniture);

  if (age >= FLASH_SECONDS) {
    return;
  }

  const [x, y] = getWireEnd(furniture).map(Math.round);
  const distance = 3 + Math.floor((age / FLASH_SECONDS) * 7);
  context.fillStyle = age < FLASH_SECONDS / 2 ? WHITE : BRASS;

  for (const [directionX, directionY] of [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ]) {
    context.fillRect(x + directionX * distance, y + Math.round((directionY * distance) / 2), 2, 1);
  }
}

function drawSparks(context: Context2D): void {
  const size = 3 + (Math.floor(clock.now * 8) % 2);

  for (const { wire, startedAt, arrivesAt } of listSparks()) {
    const progress = Math.min(1, (clock.now - startedAt) / (arrivesAt - startedAt));
    drawStar(context, getPointOn(getWireEnd(wire.from), getWireEnd(wire.to), progress), size);
  }

  for (const furniture of room.furniture.filter(isHoldingSpark)) {
    const [x, y] = getWireEnd(furniture).map(Math.round);
    drawStar(context, [x, y], size - 1);
  }
}

/** The wire that the player is making, and what it would go to. */
function drawNewWire(context: Context2D): void {
  const { from, end, target } = spool;

  if (!from) {
    return;
  }

  if (end) {
    drawHangingWire(context, getWireEnd(from), target ? getWireEnd(target) : end, target ? BRASS : COPPER);
  }

  for (const furniture of [from, target]) {
    if (furniture) {
      drawSocket(context, getWireEnd(furniture), WHITE, 2);
    }
  }
}

export function drawWires(context: Context2D): void {
  room.furniture.forEach((furniture) => drawFlash(context, furniture));

  if (!spool.isOut) {
    return;
  }

  for (const wire of listRoomWires(room)) {
    drawHangingWire(context, getWireEnd(wire.from), getWireEnd(wire.to), getWireColour(wire));
  }

  for (const furniture of room.furniture.filter(isWirable)) {
    drawSocket(context, getWireEnd(furniture), BRASS, 1);
  }

  drawNewWire(context);
  drawSparks(context);
}
