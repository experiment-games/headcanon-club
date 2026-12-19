import { updateCharacter } from '../world/characters';
import { clock, room } from '../world/state';
import { updateActivities } from './runActivity';

// Runs the game without drawing it, for tests.

const FRAME_SECONDS = 0.05;

function runFrame(): void {
  clock.now += FRAME_SECONDS;
  updateActivities(FRAME_SECONDS);

  for (const character of [...room.characters]) {
    updateCharacter(character, FRAME_SECONDS);
  }
}

/** Runs the game until something happens. Returns false if it doesn't happen in time. */
export function runUntil(isDone: () => boolean, maximumSeconds = 60): boolean {
  for (let seconds = 0; seconds < maximumSeconds && !isDone(); seconds += FRAME_SECONDS) {
    runFrame();
  }

  return isDone();
}

export function runFor(seconds: number): void {
  runUntil(() => false, seconds);
}
