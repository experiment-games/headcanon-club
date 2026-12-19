// How easy a game against the computer is. Every time that something goes wrong for the player makes it easier, and every
// success takes that away again, so that it never pays off to fail on purpose.

export const MAXIMUM_EASE = 4;
export const START_EASE = MAXIMUM_EASE / 2;

/** A number at the hardest and at the easiest. */
export interface EaseRange {
  hard: number;
  easy: number;
}

export function pickByEase({ hard, easy }: EaseRange, ease: number): number {
  return hard + (easy - hard) * (ease / MAXIMUM_EASE);
}

export function makeEasier(ease: number): number {
  return Math.min(MAXIMUM_EASE, ease + 1);
}

export function makeHarder(ease: number): number {
  return Math.max(0, ease - 1);
}
