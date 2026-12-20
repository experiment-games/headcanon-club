import { describe, expect, it } from 'vitest';
import { createRandom } from '../random';
import { type BubbleBox, stackBubbles } from './bubbleLayout';

const createBox = (middle: number, bottom: number, width = 100, height = 27): BubbleBox => ({
  middle,
  bottom,
  width,
  height,
});

function stack(boxes: BubbleBox[]): BubbleBox[] {
  const bottoms = stackBubbles(boxes);

  return boxes.map((box, i) => ({ ...box, bottom: bottoms[i] }));
}

function isOverlapping(first: BubbleBox, second: BubbleBox): boolean {
  return (
    Math.abs(first.middle - second.middle) < (first.width + second.width) / 2 &&
    first.bottom > second.bottom - second.height &&
    second.bottom > first.bottom - first.height
  );
}

describe('speech bubbles', () => {
  it('stay where they are if they have enough room', () => {
    expect(stackBubbles([createBox(100, 200), createBox(300, 200), createBox(100, 100)])).toEqual([200, 200, 100]);
  });

  it('move up for a newer one, by as much as it is high', () => {
    const [older, newer] = stack([createBox(100, 200), createBox(100, 200, 250, 62)]);

    expect(newer.bottom).toBe(200);
    expect(older.bottom).toBeLessThan(200 - 62);
  });

  it('also make room for long ones that were said far away from each other', () => {
    const [older, newer] = stack([createBox(100, 200, 250), createBox(320, 200, 250)]);

    expect(newer.bottom).toBe(200);
    expect(isOverlapping(older, newer)).toBe(false);
  });

  it('move up further if there is another one in the place where they go', () => {
    const boxes = stack([createBox(100, 200), createBox(100, 170), createBox(100, 200)]);

    expect(boxes[0].bottom).toBeLessThan(boxes[1].bottom);
    expect(boxes[1].bottom).toBeLessThan(boxes[2].bottom);
    expect(isOverlapping(boxes[0], boxes[1])).toBe(false);
  });

  it('never overlap, never move down, and never move the newest one', () => {
    const random = createRandom(1);

    for (let round = 0; round < 500; round++) {
      const before = Array.from({ length: 10 }, () =>
        createBox(random() * 400, random() * 300, 40 + random() * 210, 27 + random() * 40),
      );
      const after = stack(before);

      expect(after.some((box, i) => after.slice(i + 1).some((other) => isOverlapping(box, other)))).toBe(false);
      expect(after.every(({ bottom }, i) => bottom <= before[i].bottom)).toBe(true);
      expect(after.at(-1)).toEqual(before.at(-1));
    }
  });
});
