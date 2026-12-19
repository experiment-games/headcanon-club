import type { Vector } from '../types';
import type { Bounds } from './background';
import type { View } from './view';

const MAXIMUM_SCALE = 4;

/**
 * How much of a room is always visible if the scale allows it, in low-resolution pixels. Every room that a player can
 * make fits in this. The view follows the player through larger ones, where everyone is as large as elsewhere.
 */
const VISIBLE_WIDTH = 384;
const VISIBLE_HEIGHT = 250;

/** Space to keep free on each side of the room, in low-resolution pixels. */
const MARGIN_X = 4;
const MARGIN_Y = 11;

/** How much higher than the middle the room is, in CSS pixels, because the toolbar is larger than what is at the top. */
const RAISE = 14;

export interface Size {
  width: number;
  height: number;
}

interface Lengths {
  view: number;
  free: number;
  room: number;
  margin: number;
  /** Where the player is, from the start of the room. */
  player: number;
}

/**
 * Where the room starts in the view, along one axis. It is in the middle, or as far from there as the free part needs.
 * If it doesn't fit, the player is in the middle instead, except close to the ends of the room.
 */
function getStart({ view, free, room, margin, player }: Lengths): number {
  const lastFitting = free - margin - room;

  if (lastFitting < margin) {
    return Math.max(lastFitting, Math.min(margin, free / 2 - player));
  }

  return Math.min((view - room) / 2, lastFitting);
}

/**
 * Fits a room in the free part of the stage, which starts at the top left, at the largest whole scale. The sizes are in
 * CSS pixels, and the position of the player is in low-resolution pixels from tile 0,0.
 */
export function fitRoom(stage: Size, free: Size, bounds: Bounds, [playerX, playerY]: Vector): View {
  const { left, right, top, bottom } = bounds;
  const roomWidth = right - left;
  const roomHeight = bottom - top;

  const fittingScale = Math.floor(
    Math.min(
      free.width / (Math.min(VISIBLE_WIDTH, roomWidth) + MARGIN_X * 2),
      free.height / (Math.min(VISIBLE_HEIGHT, roomHeight) + MARGIN_Y * 2),
    ),
  );

  const scale = Math.max(1, Math.min(MAXIMUM_SCALE, fittingScale));
  const width = Math.ceil(stage.width / scale);
  const height = Math.ceil(stage.height / scale);

  const startX = getStart({
    view: width,
    free: free.width / scale,
    room: roomWidth,
    margin: MARGIN_X,
    player: Math.round(playerX) - left,
  });
  const startY = getStart({
    view: height - (RAISE * 2) / scale,
    free: free.height / scale,
    room: roomHeight,
    margin: MARGIN_Y,
    player: Math.round(playerY) - top,
  });

  return { scale, width, height, originX: Math.round(startX - left), originY: Math.round(startY - top) };
}
