import { describe, expect, it } from 'vitest';
import { DOOR_HEIGHT, LEVEL_HEIGHT, WALL_HEIGHT } from '../config';
import { listPanes, type Pane } from './glassWall';

const LENGTH = 5;

function isOverlapping(first: Pane, second: Pane): boolean {
  return (
    first.left < second.right && second.left < first.right && first.bottom < second.top && second.bottom < first.top
  );
}

describe.each([0, 1, 2, 3, 4])('the panes of a wall where the floor is %i levels lower', (levels) => {
  const height = WALL_HEIGHT + levels * LEVEL_HEIGHT;

  it.each([null, 0, 2, LENGTH - 1])('stay within the wall and apart from each other, with the door at %s', (door) => {
    const panes = listPanes(LENGTH, height, door);

    for (const pane of panes) {
      expect(pane.left).toBeGreaterThan(0);
      expect(pane.right).toBeLessThan(LENGTH);
      expect(pane.bottom).toBeGreaterThan(0);
      expect(pane.top).toBeGreaterThan(pane.bottom);
      expect(pane.top).toBeLessThan(height);
      expect(panes.filter((other) => isOverlapping(pane, other))).toEqual([pane]);
    }
  });

  it('are arched along the top, in front of every tile', () => {
    const arched = listPanes(LENGTH, height, null).filter(({ isArched }) => isArched);

    expect(arched).toHaveLength(LENGTH);
    expect(new Set(arched.map(({ top }) => height - top)).size).toBe(1);
  });

  it('leave space for the sign above the door', () => {
    const panes = listPanes(LENGTH, height, 2).filter(({ left }) => Math.floor(left) === 2);

    expect(panes).toHaveLength(2);
    expect(Math.max(...panes.map(({ top }) => top))).toBeLessThan(DOOR_HEIGHT);
  });
});
