import { texts } from '../../languages/texts';
import { playBlip, playErrorBlip, playSlide } from '../../sound';
import type { Furniture } from '../../types';
import { player } from '../../world/characters';
import { clock, nightCity, room } from '../../world/state';
import type { Activity, CloseUp } from '../activity';
import { walkToStation } from '../carrying';
import { countMistake, getCurrentEase } from '../challenge';
import { collection } from '../collection';
import { completeTask } from '../completeTask';
import { play } from '../playState';
import { drawRun } from './drawRun';
import { FOCUS, PICTURE } from './paint';
import { createRun, press, type Run, type RunEvent, TRICKS_PER_LINE, updateRun } from './run';

// The player takes the lift to the roofs, and skates over them. Every row of tricks without a fall is a task.

const LIFT_TYPE = 'roofLift';

/** Every trick of a row sounds a bit higher than the one before it. */
const FIRST_NOTE = 494;
const NOTE_STEP = 1.1225;

/** Null until the player is up there. */
let run: Run | null = null;

function goUp(lift: Furniture | undefined): void {
  if (lift && !run) {
    walkToStation(lift, () => {
      if (play.activity === ROOFTOP_RUN) {
        playSlide(220, 660, 0.5);
        run = createRun(getCurrentEase());
      }
    });
  }
}

function findLift(): Furniture | undefined {
  return room.furniture.find(({ type }) => type === LIFT_TYPE);
}

function playNote(step: number, duration = 0.12): void {
  playBlip(FIRST_NOTE * NOTE_STEP ** step, duration);
}

function showEvent(event: RunEvent, trickCount: number): void {
  if (event === 'jump') {
    playSlide(300, 620, 0.16, 0.07);
  } else if (event === 'spin') {
    playSlide(620, 980, 0.2, 0.06);
  } else if (event === 'missed') {
    countMistake();
    playErrorBlip();
  } else if (event === 'finished') {
    const { found } = collection;
    completeTask();

    // The card of what they collected covers the roofs, so the run starts again when they are ready.
    if (collection.found !== found) {
      run = createRun(getCurrentEase());
    }

    [0, 110, 220].forEach((delay, i) => setTimeout(() => playNote(TRICKS_PER_LINE + i * 3), delay));
  } else {
    playNote(trickCount, event === 'slide' ? 0.2 : 0.1);
  }
}

function pressRun(): void {
  if (run) {
    const { trickCount } = run;
    press(run).forEach((event) => showEvent(event, trickCount));
  }
}

const CLOSE_UP: CloseUp = {
  picture: PICTURE,
  focus: FOCUS,
  isBestSideways: true,
  keySpeed: 0,
  draw(context, view) {
    if (run) {
      const hasGuide = play.hasHelp || play.level === 'easy';
      drawRun(context, run, getCurrentEase(), { view, skater: player.look, hasGuide, now: clock.now });
    }
  },
  pointAt() {},
  moveBy() {},
  press: pressRun,
  isWaiting: () => run?.isStarted === false,
};

export const ROOFTOP_RUN: Activity = {
  id: 'rooftopRun',
  name: texts.activities.rooftopRun.name,
  icon: 'skates',
  group: 'sport',
  hint: texts.activities.rooftopRun.hint,
  countIcon: 'star',
  countLabel: texts.activities.rooftopRun.countLabel,
  home: nightCity,
  startsAt: LIFT_TYPE,
  start: () => goUp(findLift()),

  stop() {
    run = null;
  },

  update(seconds) {
    if (run) {
      const { trickCount } = run;
      updateRun(run, getCurrentEase(), seconds).forEach((event) => showEvent(event, trickCount));
    }
  },

  clickFurniture(furniture) {
    if (furniture.type !== LIFT_TYPE) {
      return false;
    }

    goUp(furniture);

    return true;
  },

  getCloseUp: () => (run ? CLOSE_UP : null),
};
