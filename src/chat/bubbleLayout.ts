/** Where a bubble is on the screen, in CSS pixels. */
export interface BubbleBox {
  /** From the left. */
  middle: number;
  bottom: number;
  width: number;
  height: number;
}

/** Space to keep free around a bubble, which has a shadow under it. */
const GAP = 5;

function isInTheWay(box: BubbleBox, other: BubbleBox): boolean {
  const isBeside = Math.abs(box.middle - other.middle) >= (box.width + other.width) / 2 + GAP;
  const isAbove = box.bottom + GAP <= other.bottom - other.height;
  const isBelow = other.bottom + GAP <= box.bottom - box.height;

  return !isBeside && !isAbove && !isBelow;
}

/**
 * Moves bubbles up until none of them overlap, and returns where the bottom of each comes. The oldest is first in the list,
 * and moves out of the way of all that are newer. It can leave the screen that way, so that the newest can always be read.
 */
export function stackBubbles(boxes: BubbleBox[]): number[] {
  const placed: BubbleBox[] = [];

  for (const box of boxes.toReversed()) {
    const moved = { ...box };

    // From the lowest to the highest, because moving out of the way of one can only lead to another that is higher.
    for (const newer of placed.toSorted((first, second) => second.bottom - first.bottom)) {
      if (isInTheWay(moved, newer)) {
        moved.bottom = newer.bottom - newer.height - GAP;
      }
    }

    placed.push(moved);
  }

  return placed.toReversed().map(({ bottom }) => bottom);
}
