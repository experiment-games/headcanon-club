import type { Vector } from '../types';
import type { Bounds } from './roomBounds';
import type { View } from './view';

/** Everyone is at least this large, on every screen. On a small one, the view shows a part of the room. */
const MINIMUM_SCALE = 3;
const MAXIMUM_SCALE = 4;

/**
 * How much of a room has to fit before everything gets larger than the minimum, in low-resolution pixels. Every room that
 * a player can make fits in this.
 */
const VISIBLE_WIDTH = 384;
const VISIBLE_HEIGHT = 250;

/** Space to keep free on each side of the room, in low-resolution pixels. */
const MARGIN_X = 4;
const MARGIN_Y = 11;

/** How much higher than the middle the room is, in CSS pixels, because the toolbar is larger than what is at the top. */
const RAISE = 14;

/** Space to keep between what the player has to see and the edges of the screen, in low-resolution pixels. */
const SIGHT_MARGIN = 6;

/** The same with a main sight, which has icons around it that are drawn on, such as a flying book. */
const MAIN_SIGHT_MARGIN = 36;

/** Space below the middle of the view for the legs of the player, in low-resolution pixels. */
const LEGS_HEIGHT = 30;

export interface Size {
  width: number;
  height: number;
}

/** The screen that shows the room, in CSS pixels. */
export interface Stage {
  size: Size;
  /** The part that stays free when a panel opens. It starts at the top left. */
  free: Size;
  /** Where the room isn't covered by what is at the top and the toolbar. */
  clear: { top: number; bottom: number };
}

interface Lengths {
  view: number;
  free: number;
  room: number;
  margin: number;
  /** What to look at, from the start of the room, and where in the view that should be. */
  focus: number;
  middle: number;
}

/**
 * Where the room starts in the view, along one axis. It is in the middle, or as far from there as the free part needs.
 * If it doesn't fit, the view looks at the focus instead, except close to the ends of the room.
 */
function getStart({ view, free, room, margin, focus, middle }: Lengths): number {
  const lastFitting = free - margin - room;

  if (lastFitting < margin) {
    return Math.max(lastFitting, Math.min(margin, middle - focus));
  }

  return Math.min((view - room) / 2, lastFitting);
}

/** The height at which to look at something: the middle of what is clear, but never so low that a panel covers the player. */
export function getMiddleY({ free, clear }: Stage, scale: number): number {
  return Math.min((clear.top + clear.bottom) / 2, free.height - LEGS_HEIGHT * scale);
}

/**
 * Fits a room in the free part of the stage, at the largest whole scale. The focus is what to look at if the room doesn't
 * fit, in low-resolution pixels from tile 0,0. Only developers choose the scale themselves.
 */
export function fitRoom(
  stage: Stage,
  bounds: Bounds,
  [focusX, focusY]: Vector,
  chosenScale: number | null = null,
): View {
  const { size, free } = stage;
  const { left, right, top, bottom } = bounds;
  const roomWidth = right - left;
  const roomHeight = bottom - top;

  const fittingScale = Math.floor(
    Math.min(
      free.width / (Math.min(VISIBLE_WIDTH, roomWidth) + MARGIN_X * 2),
      free.height / (Math.min(VISIBLE_HEIGHT, roomHeight) + MARGIN_Y * 2),
    ),
  );

  const scale = chosenScale ?? Math.max(MINIMUM_SCALE, Math.min(MAXIMUM_SCALE, fittingScale));
  const width = Math.ceil(size.width / scale);
  const height = Math.ceil(size.height / scale);

  const startX = getStart({
    view: width,
    free: free.width / scale,
    room: roomWidth,
    margin: MARGIN_X,
    focus: Math.round(focusX) - left,
    middle: free.width / scale / 2,
  });
  const startY = getStart({
    view: height - (RAISE * 2) / scale,
    free: free.height / scale,
    room: roomHeight,
    margin: MARGIN_Y,
    focus: Math.round(focusY) - top,
    middle: getMiddleY(stage, scale) / scale,
  });

  return { scale, width, height, originX: Math.round(startX - left), originY: Math.round(startY - top) };
}

/** Where to look along one axis. The reach is how far from there something can still be seen. */
function getFocusAlong(player: number, sights: number[], reach: number): number {
  const first = Math.min(...sights);
  const last = Math.max(...sights);

  if (last - first > reach * 2) {
    return (first + last) / 2;
  }

  const middle = (Math.min(player, first) + Math.max(player, last)) / 2;

  return Math.max(last - reach, Math.min(first + reach, middle));
}

function isWithin(values: number[], reach: number): boolean {
  return Math.max(...values) - Math.min(...values) <= reach * 2;
}

/**
 * Where to look to see everything that the player has to see, and the player too if that fits. If it doesn't fit, the
 * view looks at the main sight, if there is one.
 */
export function getFocusOn(
  sights: Vector[],
  [playerX, playerY]: Vector,
  stage: Stage,
  scale: number,
  main: Vector | null = null,
): Vector {
  const { free, clear } = stage;
  const middleY = getMiddleY(stage, scale);
  const margin = main ? MAIN_SIGHT_MARGIN : SIGHT_MARGIN;
  const reachX = free.width / 2 / scale - margin;
  const reachY = Math.min(middleY - clear.top, clear.bottom - middleY) / scale - margin;
  const sightsX = sights.map(([x]) => x);
  const sightsY = sights.map(([, y]) => y);

  if (main && !(isWithin(sightsX, reachX) && isWithin(sightsY, reachY))) {
    return main;
  }

  return [getFocusAlong(playerX, sightsX, reachX), getFocusAlong(playerY, sightsY, reachY)];
}
