import { texts } from '../../languages/texts';
import { playBlip, playErrorBlip, playSlide } from '../../sound';
import type { Furniture } from '../../types';
import { clock, detectiveAgency, room } from '../../world/state';
import type { Activity, CloseUp } from '../activity';
import { walkToStation } from '../carrying';
import { countMistake } from '../challenge';
import { completeTask } from '../completeTask';
import { play } from '../playState';
import { type Board, createBoard, FOCUS, isOnTally, PICTURE, pointAt, press, TALLY_TOP, updateBoard } from './board';
import { drawBoard } from './drawBoard';

// Somebody took something, always for a nice surprise. The player looks at the clues on the board, and finds out who.

const BOARD_TYPE = 'caseBoard';

/** How far the keys move the magnifying glass, in pixels per second. */
const KEY_SPEED = 150;

/** Null until the player is at the board. */
let board: Board | null = null;

function goToBoard(furniture: Furniture | undefined): void {
  if (furniture && !board) {
    walkToStation(furniture, () => {
      if (play.activity === CASES) {
        board = createBoard(play.level);
      }
    });
  }
}

function findBoard(): Furniture | undefined {
  return room.furniture.find(({ type }) => type === BOARD_TYPE);
}

/** With help, some of those who didn't do it are left out. */
function listLeftOut({ mystery }: Board): number[] {
  return play.hasHelp ? mystery.innocents : [];
}

function pressBoard(): void {
  if (!board) {
    return;
  }

  const result = press(board, listLeftOut(board));

  if (result === 'solved') {
    playSlide(440, 990, 0.3);
    completeTask();
  } else if (result === 'missed') {
    playErrorBlip();
    countMistake();
  } else if (board.picked === null) {
    playBlip(440, 0.05);
  }
}

const CLOSE_UP: CloseUp = {
  picture: PICTURE,
  focus: FOCUS,
  isBestSideways: true,
  picksWhatIsTouched: true,
  keySpeed: KEY_SPEED,
  draw(context, view) {
    if (board) {
      drawBoard(context, board, { view, leftOut: listLeftOut(board), now: clock.now });
    }
  },
  pointAt(point) {
    if (board) {
      pointAt(board, point);
    }
  },
  moveBy({ x, y }) {
    if (board) {
      pointAt(board, { x: board.pointer.x + x, y: board.pointer.y + y });
    }
  },
  press: pressBoard,
  isWaiting: () => board?.isStarted === false,
  getTip: () => (board && isOnTally(board) ? { text: texts.activities.cases.wrongClue, place: TALLY_TOP } : null),
};

export const CASES: Activity = {
  id: 'cases',
  name: texts.activities.cases.name,
  icon: 'magnifier',
  group: 'game',
  hint: texts.activities.cases.hint,
  countIcon: 'magnifier',
  countLabel: texts.activities.cases.countLabel,
  coinsPerLevel: { easy: 1, medium: 1, hard: 2, veryHard: 2 },
  home: detectiveAgency,
  startsAt: BOARD_TYPE,
  start: () => goToBoard(findBoard()),

  stop() {
    board = null;
  },

  update(seconds) {
    if (board) {
      updateBoard(board, play.level, seconds);
    }
  },

  clickFurniture(furniture) {
    if (furniture.type !== BOARD_TYPE) {
      return false;
    }

    goToBoard(furniture);

    return true;
  },

  getCloseUp: () => (board ? CLOSE_UP : null),
};
