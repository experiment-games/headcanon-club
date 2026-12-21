import { texts } from '../../languages/texts';
import { playBlip, playErrorBlip, playSlide } from '../../sound';
import type { Furniture } from '../../types';
import { clock, inventorsYard, room } from '../../world/state';
import type { Activity, CloseUp } from '../activity';
import { walkToStation } from '../carrying';
import { countMistake, getCurrentEase } from '../challenge';
import { completeTask } from '../completeTask';
import { play } from '../playState';
import { drawStack, FOCUS, PICTURE, resetView } from './drawStack';
import { createStack, press, type Stack, updateStack } from './stack';

// The player stacks crates with a crane. Every stack that is done is a task.

const CRANE_TYPE = 'craneCabin';

/** Every crate sounds a bit higher than the one below it. */
const FIRST_NOTE = 262;
const NOTE_STEP = 1.1225;

/** Null until the player is in the cabin. */
let stack: Stack | null = null;

function goToCrane(crane: Furniture | undefined): void {
  if (crane && !stack) {
    walkToStation(crane, () => {
      if (play.activity === CRANE_STACKING) {
        resetView();
        stack = createStack();
      }
    });
  }
}

function findCrane(): Furniture | undefined {
  return room.furniture.find(({ type }) => type === CRANE_TYPE);
}

const CLOSE_UP: CloseUp = {
  picture: PICTURE,
  focus: FOCUS,
  keySpeed: 0,
  draw(context, view) {
    if (stack) {
      const hasGuide = play.hasHelp || play.level === 'easy';
      drawStack(context, stack, { view, ease: getCurrentEase(), hasGuide, now: clock.now });
    }
  },
  pointAt() {},
  moveBy() {},
  press() {
    if (stack && press(stack)) {
      playSlide(520, 260, 0.2, 0.06);
    }
  },
  isWaiting: () => stack?.isStarted === false,
};

export const CRANE_STACKING: Activity = {
  id: 'craneStacking',
  name: texts.activities.craneStacking.name,
  icon: 'crane',
  group: 'sport',
  hint: texts.activities.craneStacking.hint,
  countIcon: 'crane',
  countLabel: texts.activities.craneStacking.countLabel,
  coinsPerLevel: { easy: 1, medium: 1, hard: 2, veryHard: 3 },
  home: inventorsYard,
  startsAt: CRANE_TYPE,
  start: () => goToCrane(findCrane()),

  stop() {
    stack = null;
  },

  update(seconds) {
    if (!stack) {
      return;
    }

    const event = updateStack(stack, getCurrentEase(), seconds);

    if (event === 'missed') {
      playErrorBlip();
      countMistake();
    } else if (event) {
      playBlip(FIRST_NOTE * NOTE_STEP ** stack.crates.length, 0.12);
    }

    if (event === 'finished') {
      playSlide(440, 990, 0.35);
      completeTask();
    }
  },

  clickFurniture(furniture) {
    if (furniture.type !== CRANE_TYPE) {
      return false;
    }

    goToCrane(furniture);

    return true;
  },

  getCloseUp: () => (stack ? CLOSE_UP : null),
};
