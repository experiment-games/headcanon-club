import { beforeEach, describe, expect, it } from 'vitest';
import { getCoins, restoreWallet } from '../../unlocks';
import { player } from '../../world/characters';
import { furnishPublicRooms } from '../../world/publicRooms';
import { addFurniture, findOnFloor } from '../../world/room';
import { createOwnRoom, goToRoom } from '../../world/rooms';
import { ROOM_SHAPES } from '../../world/roomShapes';
import { clubhouse, grounds, ownRooms, room } from '../../world/state';
import { getDoneCount, play, restorePlay } from '../playState';
import { canPlayHere, findActivityAt, startActivity, stopActivity } from '../runActivity';
import { runFor, runUntil } from '../simulate';
import { PICTURE, WATER_TOP } from './drawLake';
import { FISHING } from './fishing';

const getCloseUp = () => FISHING.getCloseUp!();
const findSpot = () => room.furniture.find(({ type }) => type === 'fishingSpot')!;

beforeEach(() => {
  goToRoom(clubhouse);
  stopActivity();
  restorePlay(undefined);
  restoreWallet();
  furnishPublicRooms();
  ownRooms.length = 0;
  goToRoom(grounds);
});

describe('fishing', () => {
  it('starts with a click on the water, and opens once the player is next to it', () => {
    const { x, y } = findSpot();
    expect(findActivityAt(findOnFloor({ x: x + 1, y: y + 1 })!)).toBe(FISHING);
    startActivity(FISHING);
    expect(getCloseUp()).toBeNull();

    expect(runUntil(() => getCloseUp() !== null)).toBe(true);
    expect(player).toMatchObject({ x: x - 1, y: y + 1, facing: 0, heldProp: 'fishingRod' });

    stopActivity();
    expect(getCloseUp()).toBeNull();
    expect(player.heldProp).toBeNull();
  });

  it('lights up the place to stand, until the player is there', () => {
    startActivity(FISHING, 'easy');
    const [{ tile }] = FISHING.listLitTiles!();
    player.path = [];
    player.goal = null;
    runFor(2);
    expect(getCloseUp()).toBeNull();

    expect(FISHING.clickTile!(tile)).toBe(true);
    expect(runUntil(() => getCloseUp() !== null)).toBe(true);
    expect(FISHING.listLitTiles!()).toEqual([]);
  });

  it('counts a fish that gets away as a mistake, and gives no coin for it', () => {
    startActivity(FISHING, 'easy');
    runUntil(() => getCloseUp() !== null);
    getCloseUp()!.pointAt({ x: PICTURE.width / 2, y: WATER_TOP + 55 });
    getCloseUp()!.press();

    expect(runUntil(() => play.mistakeCount === 1, 300)).toBe(true);
    runFor(60);
    expect(play.mistakeCount).toBe(1);
    expect([getCoins(), getDoneCount(FISHING)]).toEqual([0, 0]);
  });

  it('does not open for a player who stops on the way', () => {
    startActivity(FISHING);
    runFor(0.1);
    stopActivity();
    runFor(30);

    expect(getCloseUp()).toBeNull();
  });

  it('is only on the grounds, also if the water would be in an own room', () => {
    goToRoom(createOwnRoom(ROOM_SHAPES.big));
    addFurniture('fishingSpot', 3, 3);

    expect(canPlayHere(FISHING)).toBe(false);
  });
});
