import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createRandom } from '../../random';
import type { Character } from '../../types';
import { getCoins, restoreWallet } from '../../unlocks';
import { isStandingStill, player, walkTo } from '../../world/characters';
import { furnishPublicRooms } from '../../world/publicRooms';
import { addFurniture } from '../../world/room';
import { createOwnRoom, goToRoom } from '../../world/rooms';
import { ROOM_SHAPES } from '../../world/roomShapes';
import { clubhouse, gym, ownRooms, room } from '../../world/state';
import { getDoneCount, play, restorePlay } from '../playState';
import { findActivityAt, startActivity, stopActivity } from '../runActivity';
import { runFor, runUntil } from '../simulate';
import { PICTURE } from './tableLook';
import { TABLE_FOOTBALL } from './tableFootball';

const getCloseUp = () => TABLE_FOOTBALL.getCloseUp!();
const findTable = () => room.furniture.find(({ type }) => type === 'foosball')!;
const findOpponent = () => room.characters.find(({ thinkDelay }) => thinkDelay === Infinity) as Character;

beforeEach(() => {
  vi.spyOn(Math, 'random').mockImplementation(createRandom(1));
  goToRoom(clubhouse);
  stopActivity();
  restorePlay(undefined);
  restoreWallet();
  furnishPublicRooms();
  goToRoom(gym);
});

afterEach(() => {
  vi.restoreAllMocks();
  ownRooms.length = 0;
});

describe('table football', () => {
  it('starts with a click on the table, but only in its home', () => {
    expect(findActivityAt(findTable())).toBe(TABLE_FOOTBALL);

    goToRoom(createOwnRoom(ROOM_SHAPES.big));

    expect(findActivityAt(addFurniture('foosball', 4, 4))).toBeUndefined();
  });

  it('shows the table from up close once both are on their own side of it', () => {
    startActivity(TABLE_FOOTBALL);
    expect(getCloseUp()).toBeNull();
    expect(runUntil(() => getCloseUp() !== null)).toBe(true);

    const opponent = findOpponent();
    const { x, y } = findTable();
    expect((player.y - y) * (opponent.y - y)).toBe(-1);
    expect([x, x + 1]).toContain(player.x);
    expect([x, x + 1]).toContain(opponent.x);
  });

  it('waits for a player who walks away first', () => {
    startActivity(TABLE_FOOTBALL);
    walkTo(player, 8, 2);
    runFor(20);
    expect(isStandingStill(player)).toBe(true);
    expect(getCloseUp()).toBeNull();

    expect(TABLE_FOOTBALL.clickTile!(TABLE_FOOTBALL.listLitTiles!()[0].tile)).toBe(true);
    expect(runUntil(() => getCloseUp() !== null)).toBe(true);
  });

  it('gives a coin for every goal of the player, and nothing for the others', () => {
    startActivity(TABLE_FOOTBALL);
    runUntil(() => getCloseUp() !== null);
    let time = 0;

    const hasScored = runUntil(() => {
      time += 0.05;
      getCloseUp()!.pointAt({ x: 0, y: PICTURE.height * (0.6 + 0.3 * Math.sin(time * 2)) });
      getCloseUp()!.press();

      return getCoins() === 5;
    }, 600);

    expect(hasScored).toBe(true);
    expect(getDoneCount(TABLE_FOOTBALL)).toBe(5);
  });

  it('lets the opponent go when the player stops', () => {
    startActivity(TABLE_FOOTBALL);
    runUntil(() => getCloseUp() !== null);
    const opponent = findOpponent();
    stopActivity();

    expect(play.activity).toBeNull();
    expect(getCloseUp()).toBeNull();
    expect(opponent.thinkDelay).toBeLessThan(10);
  });
});
