import type { Vector } from '../types';

/** The size of the logo in its file, in pixels. */
export const LOGO_WIDTH = 123;
export const LOGO_HEIGHT = 42;

/** Where the logo is at some moment, in CSS pixels. */
export interface LogoSpot {
  left: number;
  top: number;
  /** How many times its own size it is. */
  size: number;
}

function getMiddle({ left, top, size }: LogoSpot): Vector {
  return [left + (LOGO_WIDTH * size) / 2, top + (LOGO_HEIGHT * size) / 2];
}

/**
 * The spots of the logo on its way from one place to another. It only gets whole sizes on whole pixels, because anything
 * in between would make its pixels uneven.
 */
export function listLogoSpots(from: LogoSpot, to: LogoSpot, count: number): LogoSpot[] {
  const [fromX, fromY] = getMiddle(from);
  const [toX, toY] = getMiddle(to);

  const spots = Array.from({ length: count - 1 }, (_value, i): LogoSpot => {
    const progress = i / (count - 1);

    // Starts and ends slowly.
    const share = progress * progress * (3 - 2 * progress);
    const size = Math.round(from.size + (to.size - from.size) * share);
    const left = Math.round(fromX + (toX - fromX) * share - (LOGO_WIDTH * size) / 2);
    const top = Math.round(fromY + (toY - fromY) * share - (LOGO_HEIGHT * size) / 2);

    return { left, top, size };
  });

  return [...spots, to];
}
