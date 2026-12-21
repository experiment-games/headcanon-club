import type { Area } from '../../drawing/paint';
import type { Point } from '../../types';
import type { Level } from '../level';
import { createMystery, type Mystery } from './mystery';

// The board with a case on it: the clues on the left, and pictures of everyone who was there on the right. Positions are
// in low-resolution pixels, with 0,0 in the middle of the picture.

export const PICTURE: Area = { left: -136, top: -84, width: 272, height: 168 };
export const FOCUS: Area = { left: -130, top: -80, width: 260, height: 160 };

export const PORTRAIT = { width: 34, height: 58 };
export const CLUE_CARD = { width: 32, height: 50 };

const CLUE_COLUMNS = 2;
const CLUE_STEP = { x: 37, y: 57 };
const CLUES_MIDDLE: Point = { x: -89, y: 8 };

const PORTRAIT_STEP = { x: 42, y: 68 };
const PORTRAITS_MIDDLE: Point = { x: 42, y: 2 };

/** How many portraits are next to each other, by how many there are. */
const PORTRAIT_COLUMNS: Record<number, number> = { 4: 4, 6: 3, 8: 4 };

/**
 * The row of stamps below what was taken, while there is a wrong clue: a check for every clue that is right, and a cross
 * for the one that isn't. The magnifying glass is on it from this far away.
 */
const TALLY_MIDDLE: Point = { x: -89, y: FOCUS.top + FOCUS.height - 8 };
const TALLY_STEP = 14;
const TALLY_REACH = 9;

/** How long the answer is shown before the next case. */
const ANSWER_SECONDS = 2.8;

export interface Board {
  isStarted: boolean;
  mystery: Mystery;
  /** Where the magnifying glass is. */
  pointer: Point;
  /** Who the player picked. Null while they are still thinking. */
  picked: number | null;
  /** How long the answer has been there. */
  answerSeconds: number;
}

export function createBoard(level: Level): Board {
  return {
    isStarted: false,
    mystery: createMystery(level),
    pointer: { x: PORTRAITS_MIDDLE.x, y: FOCUS.top + FOCUS.height - 14 },
    picked: null,
    answerSeconds: 0,
  };
}

/** Puts cards of one size in rows around a middle. */
function getPlace(
  index: number,
  count: number,
  columns: number,
  middle: Point,
  step: Point,
  { width, height }: { width: number; height: number },
): Area {
  const rows = Math.ceil(count / columns);
  const column = index % columns;
  const row = Math.floor(index / columns);

  return {
    left: Math.round(middle.x + (column - (columns - 1) / 2) * step.x - width / 2),
    top: Math.round(middle.y + (row - (rows - 1) / 2) * step.y - height / 2),
    width,
    height,
  };
}

export function getPortraitPlace({ suspects }: Mystery, index: number): Area {
  const { length } = suspects;

  return getPlace(index, length, PORTRAIT_COLUMNS[length], PORTRAITS_MIDDLE, PORTRAIT_STEP, PORTRAIT);
}

export function getCluePlace({ clues }: Mystery, index: number): Area {
  return getPlace(index, clues.length, CLUE_COLUMNS, CLUES_MIDDLE, CLUE_STEP, CLUE_CARD);
}

function isInside({ x, y }: Point, { left, top, width, height }: Area): boolean {
  return x >= left && x < left + width && y >= top && y < top + height;
}

/** Where every stamp of the row below what was taken is. None without a wrong clue. */
export function listTallyPlaces({ clues, wrongClueCount }: Mystery): Point[] {
  if (!wrongClueCount) {
    return [];
  }

  const start = TALLY_MIDDLE.x - ((clues.length - 1) * TALLY_STEP) / 2;

  return clues.map((_clue, i) => ({ x: start + i * TALLY_STEP, y: TALLY_MIDDLE.y }));
}

/** Above the middle of the row of stamps, where something can tell what it means. */
export const TALLY_TOP: Point = { x: TALLY_MIDDLE.x, y: TALLY_MIDDLE.y - TALLY_REACH };

/** Whether the magnifying glass is on the row of stamps, before the answer. */
export function isOnTally({ mystery, pointer, picked }: Board): boolean {
  const isNear = ({ x, y }: Point) => Math.abs(pointer.x - x) <= TALLY_REACH && Math.abs(pointer.y - y) <= TALLY_REACH;

  return picked === null && listTallyPlaces(mystery).some(isNear);
}

/** Who the magnifying glass is on. Null for nobody, and for someone who is left out. */
export function findPointedSuspect({ mystery, pointer }: Board, leftOut: number[]): number | null {
  const index = mystery.suspects.findIndex((_suspect, i) => isInside(pointer, getPortraitPlace(mystery, i)));

  return index < 0 || leftOut.includes(index) ? null : index;
}

export function pointAt(board: Board, { x, y }: Point): void {
  const { left, top, width, height } = PICTURE;
  board.pointer = {
    x: Math.max(left, Math.min(left + width - 1, x)),
    y: Math.max(top, Math.min(top + height - 1, y)),
  };
}

/** Starts the first case, or picks who the magnifying glass is on. Returns how that went, if it did anything. */
export function press(board: Board, leftOut: number[]): 'solved' | 'missed' | null {
  if (!board.isStarted) {
    board.isStarted = true;

    return null;
  }

  const index = findPointedSuspect(board, leftOut);

  if (board.picked !== null || index === null) {
    return null;
  }

  board.picked = index;
  board.answerSeconds = 0;

  return index === board.mystery.culprit ? 'solved' : 'missed';
}

/** Goes on to the next case once the player has seen the answer. */
export function updateBoard(board: Board, level: Level, seconds: number): void {
  if (board.picked === null) {
    return;
  }

  board.answerSeconds += seconds;

  if (board.answerSeconds >= ANSWER_SECONDS) {
    Object.assign(board, { mystery: createMystery(level), picked: null, answerSeconds: 0 });
  }
}
