import { beforeEach, describe, expect, it } from 'vitest';
import { getCoins, restoreWallet } from '../../unlocks';
import { furnishPublicRooms } from '../../world/publicRooms';
import { goToRoom } from '../../world/rooms';
import { grounds, inventorsYard } from '../../world/state';
import { getEase, LEVEL_NAMES, MAXIMUM_EASE, MINIMUM_EASE } from '../level';
import { play, restorePlay } from '../playState';
import { startActivity, stopActivity } from '../runActivity';
import { runFor, runUntil } from '../simulate';
import { CRANE_STACKING } from './craneStacking';
import {
  CRATE,
  CRATES_PER_STACK,
  createStack,
  getLargestMiss,
  getTargetX,
  press,
  REACH,
  type Stack,
  type StackEvent,
  updateStack,
} from './stack';

const FRAME_SECONDS = 1 / 60;

/** Lets go of the crate once it is this far from where it has to land. Returns how that went. */
function drop(stack: Stack, ease: number, distance: number): StackEvent | null {
  const isThere = () => Math.abs(Math.abs(stack.next.x - getTargetX(stack)) - distance) < 2;

  for (let i = 0; i < 2000; i++) {
    if (!stack.fall && !stack.tumble && isThere()) {
      press(stack);
    }

    const event = updateStack(stack, ease, FRAME_SECONDS);

    if (event) {
      return event;
    }
  }

  return null;
}

function start(): Stack {
  const stack = createStack();
  press(stack);

  return stack;
}

describe('a stack', () => {
  it.each(LEVEL_NAMES)('can be finished at the level %s', (level) => {
    const stack = start();
    const ease = getEase(level, false);
    const events = Array.from({ length: CRATES_PER_STACK }, () => drop(stack, ease, 0));

    expect(events).toEqual([...Array(CRATES_PER_STACK - 1).fill('landed'), 'finished']);
  });

  it('keeps all crates that are on it when one falls off', () => {
    const stack = start();
    drop(stack, 0, 0);
    drop(stack, 0, 0);

    expect(drop(stack, 0, 30)).toBe('missed');
    expect(stack.crates).toHaveLength(2);
    expect(drop(stack, 0, 0)).toBe('landed');
  });

  it('is easier with more space and less speed, and a crate never stands next to another one', () => {
    expect(getLargestMiss(MINIMUM_EASE)).toBeLessThan(getLargestMiss(0));
    expect(getLargestMiss(0)).toBeLessThan(getLargestMiss(MAXIMUM_EASE));
    expect(getLargestMiss(MAXIMUM_EASE)).toBeLessThan(CRATE.width / 2);
  });

  it('leaves the crane time to get above every crate, also after some that lean to one side', () => {
    expect(getLargestMiss(MAXIMUM_EASE) * (CRATES_PER_STACK - 1)).toBeLessThanOrEqual(REACH);
  });

  it('starts again by itself', () => {
    const stack = start();

    for (let i = 0; i < CRATES_PER_STACK; i++) {
      drop(stack, 3, 0);
    }

    for (let i = 0; i < 150; i++) {
      updateStack(stack, 3, FRAME_SECONDS);
    }

    expect(stack.crates).toEqual([]);
    expect(stack.isStarted).toBe(true);
  });
});

describe('stacking with the crane', () => {
  beforeEach(() => {
    goToRoom(grounds);
    stopActivity();
    restorePlay(undefined);
    restoreWallet();
    furnishPublicRooms();
    goToRoom(inventorsYard);
  });

  it('counts a crate that falls off as a mistake, and loses nothing by it', () => {
    startActivity(CRANE_STACKING, 'hard');
    expect(runUntil(() => CRANE_STACKING.getCloseUp!() !== null)).toBe(true);
    const closeUp = CRANE_STACKING.getCloseUp!()!;
    closeUp.press();
    closeUp.press();
    runFor(2);

    expect(play.mistakeCount).toBe(1);
    expect(getCoins()).toBe(0);
    expect(closeUp.isWaiting()).toBe(false);
  });
});
