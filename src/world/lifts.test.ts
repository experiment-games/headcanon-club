import { beforeEach, describe, expect, it } from 'vitest';
import type { Furniture } from '../types';
import { listBuildings } from './buildingVisits';
import { placeAt, player, updateCharacter } from './characters';
import { getBoardingTile } from './doors';
import { getTopState, isRiding, startRide, updateLifts } from './lifts';
import { furnishPublicRooms } from './publicRooms';
import { goToRoom } from './rooms';
import { clock, grounds, inventorsYard, room } from './state';

const FRAME_SECONDS = 1 / 60;

const findCrane = (): Furniture => room.furniture.find(({ type }) => type === 'yardCrane')!;

/** Lets the crane go all the way up or down. Returns how far the feet of the player were from its floor, at most. */
function ride(crane: Furniture, isUp: boolean): number {
  let isDone = false;
  let largestGap = 0;
  startRide(crane, isUp, () => {
    isDone = true;
  });

  for (let i = 0; i < 600 && !isDone; i++) {
    clock.now += FRAME_SECONDS;
    updateLifts();
    updateCharacter(player, FRAME_SECONDS);
    largestGap = Math.max(largestGap, Math.abs(player.animation.lift - (2 + crane.state * 6)));
  }

  expect(isDone).toBe(true);

  return largestGap;
}

beforeEach(() => {
  furnishPublicRooms();
  goToRoom(inventorsYard);
  goToRoom(grounds);
});

describe('the crane', () => {
  it('takes who stands in its basket up and down, and they stay on its floor', () => {
    const crane = findCrane();
    placeAt(player, getBoardingTile(crane)!);
    player.animation.lift = 2;

    expect(ride(crane, true)).toBeLessThanOrEqual(7);
    expect(crane.state).toBe(getTopState(crane));
    expect(player.animation.lift).toBeGreaterThan(45);

    expect(ride(crane, false)).toBeLessThanOrEqual(7);
    expect(crane.state).toBe(0);
    expect(isRiding()).toBe(false);
  });

  it('is only for the player, because its basket has space for one', () => {
    expect(listBuildings().length).toBeGreaterThan(0);
    expect(listBuildings()).not.toContain(findCrane());
  });

  it('stands at both ends of the ride', () => {
    expect(findCrane()).toBeDefined();
    goToRoom(inventorsYard);
    expect(findCrane()).toBeDefined();
  });
});
