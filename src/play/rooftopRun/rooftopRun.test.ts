import { beforeEach, describe, expect, it } from 'vitest';
import { getCoins, restoreWallet } from '../../unlocks';
import { furnishPublicRooms } from '../../world/publicRooms';
import { goToRoom } from '../../world/rooms';
import { grounds, nightCity, room } from '../../world/state';
import { play, restorePlay } from '../playState';
import { findActivityAt, startActivity, stopActivity } from '../runActivity';
import { runFor, runUntil } from '../simulate';
import { ROOFTOP_RUN } from './rooftopRun';

const getCloseUp = () => ROOFTOP_RUN.getCloseUp!();

beforeEach(() => {
  goToRoom(grounds);
  stopActivity();
  restorePlay(undefined);
  restoreWallet();
  furnishPublicRooms();
  goToRoom(nightCity);
});

describe('rooftop skating', () => {
  it('starts at the lift, once the player is there', () => {
    const lift = room.furniture.find(({ type }) => type === 'roofLift')!;
    expect(findActivityAt(lift)).toBe(ROOFTOP_RUN);
    startActivity(ROOFTOP_RUN);

    expect(getCloseUp()).toBeNull();
    expect(runUntil(() => getCloseUp() !== null)).toBe(true);
    stopActivity();
    expect(getCloseUp()).toBeNull();
  });

  it('waits for the player, and counts falls as mistakes without taking anything away', () => {
    startActivity(ROOFTOP_RUN);
    runUntil(() => getCloseUp() !== null);
    runFor(5);
    expect([getCloseUp()!.isWaiting(), play.mistakeCount]).toEqual([true, 0]);

    getCloseUp()!.press();
    expect(runUntil(() => play.mistakeCount > 2)).toBe(true);
    expect([getCloseUp()!.isWaiting(), getCoins()]).toEqual([false, 0]);
  });
});
