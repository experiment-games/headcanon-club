import { beforeEach, describe, expect, it } from 'vitest';
import { getCoins, restoreWallet } from '../../unlocks';
import { player } from '../../world/characters';
import { takeOff } from '../../world/flying';
import { furnishPublicRooms } from '../../world/publicRooms';
import { findOnFloor } from '../../world/room';
import { goToRoom } from '../../world/rooms';
import { castle, grounds, room } from '../../world/state';
import { getDoneCount, play, restorePlay } from '../playState';
import { findActivityAt, startActivity, stopActivity } from '../runActivity';
import { runFor, runUntil } from '../simulate';
import { BROOM_FLIGHT } from './broomFlight';

const getCloseUp = () => BROOM_FLIGHT.getCloseUp!();

beforeEach(() => {
  goToRoom(grounds);
  stopActivity();
  restorePlay(undefined);
  restoreWallet();
  furnishPublicRooms();
  goToRoom(castle);
});

describe('broom flight', () => {
  it('starts at the circle, and opens once the player is in the middle of it', () => {
    const circle = room.furniture.find(({ type }) => type === 'broomCircle')!;
    expect(findActivityAt(findOnFloor({ x: circle.x + 2, y: circle.y + 2 })!)).toBe(BROOM_FLIGHT);
    startActivity(BROOM_FLIGHT);
    expect(getCloseUp()).toBeNull();
    expect(BROOM_FLIGHT.listLitTiles!()[0].tile).toEqual({ x: circle.x + 2, y: circle.y + 2 });

    expect(runUntil(() => getCloseUp() !== null)).toBe(true);
    stopActivity();
    expect(getCloseUp()).toBeNull();
  });

  it('can also be started by someone who is flying already', () => {
    takeOff(player);
    startActivity(BROOM_FLIGHT);

    expect(player.isFlying).toBe(false);
    expect(runUntil(() => getCloseUp() !== null)).toBe(true);
  });

  it('waits for the first click, and then counts rings that were missed', () => {
    startActivity(BROOM_FLIGHT, 'easy');
    runUntil(() => getCloseUp() !== null);
    runFor(10);
    expect(play.mistakeCount).toBe(0);

    getCloseUp()!.press();
    getCloseUp()!.moveBy({ x: -500, y: 500 });
    expect(runUntil(() => play.mistakeCount > 2)).toBe(true);
    expect([getCoins(), getDoneCount(BROOM_FLIGHT)]).toEqual([0, 0]);
  });
});
