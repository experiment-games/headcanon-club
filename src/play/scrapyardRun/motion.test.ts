import { describe, expect, it } from 'vitest';
import { getDropSeconds, getDropState, placeDrops } from './drops';
import { PART_REST_HEIGHT } from './spareParts';
import { getSpotFill, listSpotsInCircle, listSpotsInLine } from './warnings';

describe('warnings', () => {
  it('fill from the outer ring to the middle, which is full when the robot lands', () => {
    expect(getSpotFill(0.5, 2, 2)).toBe(1);
    expect(getSpotFill(0.5, 0, 2)).toBe(0);
    expect(getSpotFill(1, 0, 2)).toBe(1);
    expect(getSpotFill(0, 2, 2)).toBe(0);
  });

  it('fill a single spot evenly', () => {
    expect(getSpotFill(0.4, 0, 0)).toBeCloseTo(0.4);
  });

  it('make a circle with the middle as ring 0', () => {
    const spots = listSpotsInCircle({ x: 5, y: 5 }, 1);

    expect(spots).toContainEqual({ tile: { x: 5, y: 5 }, ring: 0 });
    expect(spots.filter(({ ring }) => ring === 1)).toHaveLength(4);
  });

  it('end a line where the robot stops', () => {
    const spots = listSpotsInLine({ x: 0, y: 0 }, { x: 1, y: 0 }, 3);

    expect(spots.at(-1)).toEqual({ tile: { x: 3, y: 0 }, ring: 0 });
  });
});

describe('drops', () => {
  const from = { x: 3, y: 3, z: 14 };
  const catcher = { x: 6, y: 4 };

  it('land apart from each other', () => {
    const landings = placeDrops(from, 5).map(({ landing }) => `${landing.x.toFixed(2)},${landing.y.toFixed(2)}`);

    expect(new Set(landings).size).toBe(5);
  });

  it('go up in an arc, but not when the player asked for less movement', () => {
    const [drop] = placeDrops(from, 1);

    expect(getDropState(drop, 0.25, catcher, false).point.z).toBeGreaterThan(from.z);
    expect(getDropState(drop, 0.25, catcher, true).point.z).toBeLessThanOrEqual(from.z);
  });

  it('are caught one after another, where the catcher is', () => {
    const drops = placeDrops(from, 3);
    const times = drops.map(getDropSeconds);

    expect(times[1]).toBeGreaterThan(times[0]);
    expect(getDropState(drops[2], times[1], catcher, false).isCaught).toBe(false);
    expect(getDropState(drops[2], times[2] + 0.01, catcher, false)).toMatchObject({ isCaught: true, point: catcher });
  });

  it('lie on the floor before they are pulled', () => {
    const [drop] = placeDrops(from, 1);

    expect(getDropState(drop, 0.8, catcher, false).point).toEqual({ ...drop.landing, z: PART_REST_HEIGHT });
  });
});
