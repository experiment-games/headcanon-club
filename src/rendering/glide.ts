import type { Vector } from '../types';

/** A change of more than this in one frame is another place to look at, and not something that moves. In pixels. */
const JUMP_DISTANCE = 12;

/** How fast the view goes to another place, per second and per pixel that is left. */
const GLIDE_SPEED = 6;

export interface Glide {
  /** Where to look now. If the target is suddenly further away than the longest distance, the view goes there at once. */
  follow: (target: Vector, now: number, longestDistance: number) => Vector;
  /** Looks straight at a target, such as in another room. */
  snapTo: (target: Vector, now: number) => Vector;
}

/**
 * Follows something exactly while it moves, so that it stands still on the screen. Only when the target is suddenly
 * somewhere else, the view takes a moment to get there.
 */
export function createGlide(): Glide {
  let previousTarget: Vector | null = null;
  let previousTime = 0;

  /** How far the view still is from the target. */
  let behind: Vector = [0, 0];

  function snapTo(target: Vector, now: number): Vector {
    behind = [0, 0];
    previousTarget = target;
    previousTime = now;

    return target;
  }

  function follow(target: Vector, now: number, longestDistance: number): Vector {
    if (!previousTarget) {
      return snapTo(target, now);
    }

    const [x, y] = target;
    const change: Vector = [previousTarget[0] - x, previousTarget[1] - y];

    if (Math.hypot(...change) > JUMP_DISTANCE) {
      behind = [behind[0] + change[0], behind[1] + change[1]];
    }

    if (Math.hypot(...behind) > longestDistance) {
      return snapTo(target, now);
    }

    const left = Math.exp((previousTime - now) * GLIDE_SPEED);
    behind = [behind[0] * left, behind[1] * left];
    previousTarget = target;
    previousTime = now;

    return [x + behind[0], y + behind[1]];
  }

  return { follow, snapTo };
}
