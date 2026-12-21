import { beforeEach, describe, expect, it } from 'vitest';
import { getCoins, restoreWallet } from '../../unlocks';
import { furnishPublicRooms } from '../../world/publicRooms';
import { goToRoom } from '../../world/rooms';
import { detectiveAgency, grounds } from '../../world/state';
import { toggleHelp } from '../challenge';
import { LEVEL_NAMES } from '../level';
import { play, restorePlay } from '../playState';
import { startActivity, stopActivity } from '../runActivity';
import { runUntil } from '../simulate';
import {
  createBoard,
  findPointedSuspect,
  FOCUS,
  getCluePlace,
  getPortraitPlace,
  isOnTally,
  listTallyPlaces,
  pointAt,
  press,
  updateBoard,
} from './board';
import { CASES } from './cases';

/** Points at the middle of someone's picture. */
function pointAtSuspect(board: ReturnType<typeof createBoard>, index: number): void {
  const { left, top, width, height } = getPortraitPlace(board.mystery, index);
  pointAt(board, { x: left + width / 2, y: top + height / 2 });
}

describe('the board', () => {
  it('tells that a clue is wrong while the magnifying glass is on the row of stamps, until the answer', () => {
    const board = createBoard('hard');
    board.isStarted = true;
    const [, second] = listTallyPlaces(board.mystery);
    pointAt(board, second);
    expect(isOnTally(board)).toBe(true);

    pointAtSuspect(board, 0);
    expect(isOnTally(board)).toBe(false);

    pointAt(board, second);
    board.picked = 0;
    expect(isOnTally(board)).toBe(false);
  });

  it('has no row of stamps without a wrong clue', () => {
    expect(listTallyPlaces(createBoard('easy').mystery)).toEqual([]);
  });

  it.each(LEVEL_NAMES)('has a place for everything at the level %s, without overlap', (level) => {
    const { mystery } = createBoard(level);
    const places = [
      ...mystery.suspects.map((_suspect, i) => getPortraitPlace(mystery, i)),
      ...mystery.clues.map((_clue, i) => getCluePlace(mystery, i)),
    ];

    places.forEach((place, i) => {
      expect(place.left).toBeGreaterThanOrEqual(FOCUS.left);
      expect(place.top).toBeGreaterThanOrEqual(FOCUS.top);
      expect(place.left + place.width).toBeLessThanOrEqual(FOCUS.left + FOCUS.width);
      expect(place.top + place.height).toBeLessThanOrEqual(FOCUS.top + FOCUS.height);

      for (const other of places.slice(i + 1)) {
        const isApart =
          place.left + place.width <= other.left ||
          other.left + other.width <= place.left ||
          place.top + place.height <= other.top ||
          other.top + other.height <= place.top;
        expect(isApart).toBe(true);
      }
    });
  });

  it('only takes one answer, and then goes on to another case', () => {
    const board = createBoard('medium');
    press(board, []);
    const { mystery } = board;
    pointAtSuspect(board, (mystery.culprit + 1) % mystery.suspects.length);
    expect(press(board, [])).toBe('missed');
    pointAtSuspect(board, mystery.culprit);
    expect(press(board, [])).toBeNull();

    updateBoard(board, 'medium', 1);
    expect(board.mystery).toBe(mystery);
    updateBoard(board, 'medium', 3);
    expect(board.mystery).not.toBe(mystery);
    expect(board.picked).toBeNull();
  });

  it('does not let someone with help pick who is left out', () => {
    const board = createBoard('easy');
    const [innocent] = board.mystery.innocents;
    pointAtSuspect(board, innocent);

    expect(findPointedSuspect(board, [])).toBe(innocent);
    expect(findPointedSuspect(board, board.mystery.innocents)).toBeNull();
  });
});

describe('solving cases', () => {
  beforeEach(() => {
    goToRoom(grounds);
    stopActivity();
    restorePlay(undefined);
    restoreWallet();
    furnishPublicRooms();
    goToRoom(detectiveAgency);
  });

  it('earns a coin for an answer that is right, and nothing is lost by one that is not', () => {
    startActivity(CASES, 'easy');
    toggleHelp();
    expect(runUntil(() => CASES.getCloseUp!() !== null)).toBe(true);
    const closeUp = CASES.getCloseUp!()!;
    closeUp.press();

    const { mystery } = createBoard('easy');

    for (let i = 0; i < 200 && !(getCoins() && play.mistakeCount); i++) {
      const { left, top } = getPortraitPlace(mystery, i % mystery.suspects.length);
      closeUp.pointAt({ x: left + 5, y: top + 5 });
      closeUp.press();
      runUntil(() => false, 3);
    }

    expect(getCoins()).toBeGreaterThan(0);
    expect(play.mistakeCount).toBeGreaterThan(0);
  });
});
