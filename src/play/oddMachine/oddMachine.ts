import { texts } from '../../languages/texts';
import { playBlip, playChime, playErrorBlip, playSlide } from '../../sound';
import type { Furniture } from '../../types';
import { clock, inventorsYard, room } from '../../world/state';
import type { Activity, CloseUp } from '../activity';
import { walkToStation } from '../carrying';
import { countMistake } from '../challenge';
import { completeTask } from '../completeTask';
import { play } from '../playState';
import { drawMachine } from './drawMachine';
import {
  createMachine,
  FOCUS,
  type Machine,
  type MachineEvent,
  PICTURE,
  pointAt,
  press,
  updateMachine,
} from './machine';

// Parts of the odd machine are missing. The player finds out which ones, so that it does what is on its card.

const MACHINE_TYPE = 'oddMachine';

/** How far the keys move the screwdriver, in pixels per second. */
const KEY_SPEED = 150;

const RING_NOTE = 72;

/** Null until the player is at the machine. */
let machine: Machine | null = null;

function goToMachine(furniture: Furniture | undefined): void {
  if (furniture && !machine) {
    walkToStation(furniture, () => {
      if (play.activity === ODD_MACHINE) {
        machine = createMachine(play.level);
      }
    });
  }
}

function findMachine(): Furniture | undefined {
  return room.furniture.find(({ type }) => type === MACHINE_TYPE);
}

function showEvent(event: MachineEvent): void {
  if (event === 'ring') {
    playChime(RING_NOTE);
  } else if (event === 'pull') {
    playBlip(260, 0.06);
  } else if (event === 'solved') {
    playSlide(440, 990, 0.35);
    completeTask();
  } else if (event === 'missed') {
    playErrorBlip();
    countMistake();
  }
}

const CLOSE_UP: CloseUp = {
  picture: PICTURE,
  focus: FOCUS,
  isBestSideways: true,
  picksWhatIsTouched: true,
  keySpeed: KEY_SPEED,
  draw(context, view) {
    if (machine) {
      drawMachine(context, machine, view, clock.now);
    }
  },
  pointAt(point) {
    if (machine) {
      pointAt(machine, point);
    }
  },
  moveBy({ x, y }) {
    if (machine) {
      pointAt(machine, { x: machine.pointer.x + x, y: machine.pointer.y + y });
    }
  },
  press() {
    const result = machine && press(machine, play.hasHelp);

    if (result) {
      playBlip(result === 'part' ? 520 : 260, 0.06);
    }
  },
  isWaiting: () => machine?.isStarted === false,
};

export const ODD_MACHINE: Activity = {
  id: 'oddMachine',
  name: texts.activities.oddMachine.name,
  icon: 'cog',
  group: 'game',
  hint: texts.activities.oddMachine.hint,
  countIcon: 'cog',
  countLabel: texts.activities.oddMachine.countLabel,
  coinsPerLevel: { easy: 1, medium: 1, hard: 2, veryHard: 3 },
  home: inventorsYard,
  startsAt: MACHINE_TYPE,
  start: () => goToMachine(findMachine()),

  stop() {
    machine = null;
  },

  update(seconds) {
    if (machine) {
      updateMachine(machine, play.level, seconds).forEach(showEvent);
    }
  },

  clickFurniture(furniture) {
    if (furniture.type !== MACHINE_TYPE) {
      return false;
    }

    goToMachine(furniture);

    return true;
  },

  getCloseUp: () => (machine ? CLOSE_UP : null),
};
