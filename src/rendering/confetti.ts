import { DANCE_COLOURS } from '../drawing/palette';
import { getTileNumber } from '../random';
import type { Context2D } from '../types';
import { clock } from '../world/state';
import { view } from './view';

const PIECE_COUNT = 130;

/** How long new pieces come down, and how long each takes to get from the top to the bottom. */
const SHOWER_SECONDS = 1.6;
const FASTEST_FALL = 1.9;
const EXTRA_FALL = 1.5;

const SWAY = 9;
const SWAY_SPEED = 3.2;
const TURNS_PER_SECOND = 2.5;

const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

let startedAt = -Infinity;

/** Lets confetti fall over the whole view. Not for someone who asked for less movement. */
export function throwConfetti(): void {
  if (!reducedMotion.matches) {
    startedAt = clock.now;
  }
}

export function drawConfetti(context: Context2D): void {
  const age = clock.now - startedAt;

  if (age > SHOWER_SECONDS + FASTEST_FALL + EXTRA_FALL) {
    return;
  }

  for (let i = 0; i < PIECE_COUNT; i++) {
    const getNumber = (seed: number) => getTileNumber(i, seed, 21);
    const progress = (age - getNumber(1) * SHOWER_SECONDS) / (FASTEST_FALL + getNumber(2) * EXTRA_FALL);

    if (progress <= 0 || progress >= 1) {
      continue;
    }

    // A piece turns around while it falls, so it is wide, narrow and wide again.
    const isNarrow = Math.floor((age + getNumber(3)) * TURNS_PER_SECOND * 2) % 2 === 0;
    const x = getNumber(4) * view.width + Math.sin(age * SWAY_SPEED + i) * SWAY;
    context.fillStyle = DANCE_COLOURS[i % DANCE_COLOURS.length];
    context.fillRect(Math.round(x), Math.round(progress * view.height) - 3, isNarrow ? 1 : 3, 2);
  }
}
