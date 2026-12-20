import { CATALOGUE } from '../furniture/catalogue';
import type { Furniture } from '../types';
import { clock } from './state';

// Lets a crane go up and down with whoever stands in its basket, in steps of its state.

/** How long each step takes. Someone in the basket moves along at the same speed. */
const STEP_SECONDS = 0.15;

interface Ride {
  furniture: Furniture;
  /** The state that it goes to. */
  target: number;
  nextStepAt: number;
  onEnd: () => void;
}

let ride: Ride | null = null;

/** The state in which something that lifts people is all the way up. */
export function getTopState({ type }: Furniture): number {
  return (CATALOGUE[type].liftSteps?.length ?? 1) - 1;
}

/** Whether something goes up or down right now, so that nobody can get in or out. */
export function isRiding(): boolean {
  return ride !== null;
}

/** Takes something that lifts people all the way up or down, and then does something. */
export function startRide(furniture: Furniture, isUp: boolean, onEnd: () => void): void {
  ride = { furniture, target: isUp ? getTopState(furniture) : 0, nextStepAt: clock.now + STEP_SECONDS, onEnd };
}

/** Called every frame. */
export function updateLifts(): void {
  if (!ride || clock.now < ride.nextStepAt) {
    return;
  }

  const { furniture, target, onEnd } = ride;

  if (furniture.state === target) {
    ride = null;
    onEnd();
  } else {
    furniture.state += Math.sign(target - furniture.state);
    ride.nextStepAt += STEP_SECONDS;
  }
}
