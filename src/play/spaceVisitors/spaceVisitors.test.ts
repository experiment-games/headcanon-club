import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createRandom } from '../../random';
import { getCoins, restoreWallet } from '../../unlocks';
import { player } from '../../world/characters';
import { furnishPublicRooms } from '../../world/publicRooms';
import { addFurniture } from '../../world/room';
import { createOwnRoom, goToRoom } from '../../world/rooms';
import { ROOM_SHAPES } from '../../world/roomShapes';
import { clubhouse, greenhouse, ownRooms, room } from '../../world/state';
import { getDoneCount, restorePlay } from '../playState';
import { canPlayHere, findActivityAt, startActivity, stopActivity } from '../runActivity';
import { runFor, runUntil } from '../simulate';
import { PICTURE } from './cabinetLook';
import { SPACE_VISITORS } from './spaceVisitors';

const getCloseUp = () => SPACE_VISITORS.getCloseUp!();
const findCabinet = () => room.furniture.find(({ type }) => type === 'arcade')!;

beforeEach(() => {
  vi.spyOn(Math, 'random').mockImplementation(createRandom(1));
  goToRoom(greenhouse);
  stopActivity();
  restorePlay(undefined);
  restoreWallet();
  furnishPublicRooms();
  goToRoom(clubhouse);
});

afterEach(() => {
  vi.restoreAllMocks();
  goToRoom(clubhouse);
  ownRooms.length = 0;
});

describe('space visitors', () => {
  it('opens once the player is at the cabinet, without anyone else', () => {
    room.characters = [player];
    expect(findActivityAt(findCabinet())).toBe(SPACE_VISITORS);
    startActivity(SPACE_VISITORS);
    expect(getCloseUp()).toBeNull();

    expect(runUntil(() => getCloseUp() !== null)).toBe(true);
    const { x, y } = findCabinet();
    expect([player.x, player.y]).toEqual([x, y + 1]);

    stopActivity();
    expect(getCloseUp()).toBeNull();
  });

  it('gives a coin for every fleet', () => {
    startActivity(SPACE_VISITORS);
    runUntil(() => getCloseUp() !== null);
    let time = 0;

    const hasEarned = runUntil(() => {
      time += 0.05;
      getCloseUp()!.pointAt({ x: PICTURE.width * (0.5 + 0.4 * Math.sin(time)), y: 0 });
      getCloseUp()!.press();

      return getCoins() === 3;
    }, 600);

    expect(hasEarned).toBe(true);
    expect(getDoneCount(SPACE_VISITORS)).toBe(3);
  });

  it('can be played in an own room, on the cabinet that was clicked', () => {
    goToRoom(createOwnRoom(ROOM_SHAPES.big));
    expect(canPlayHere(SPACE_VISITORS)).toBe(false);

    addFurniture('arcade', 2, 5);
    const farCabinet = addFurniture('arcade', 8, 2, 1);
    expect(canPlayHere(SPACE_VISITORS)).toBe(true);
    expect(findActivityAt(farCabinet)).toBe(SPACE_VISITORS);

    startActivity(SPACE_VISITORS);
    SPACE_VISITORS.clickFurniture!(farCabinet);
    expect(runUntil(() => getCloseUp() !== null)).toBe(true);
    expect([player.x, player.y]).toEqual([8, 3]);
  });

  it('can also be played from next to a cabinet with something in front of it', () => {
    goToRoom(createOwnRoom(ROOM_SHAPES.big));
    addFurniture('arcade', 5, 5);
    addFurniture('plant', 6, 5);
    startActivity(SPACE_VISITORS);

    expect(runUntil(() => getCloseUp() !== null)).toBe(true);
  });

  it('does not open for a player who walks past on the way to something else', () => {
    startActivity(SPACE_VISITORS);
    runFor(0.1);
    stopActivity();
    runFor(20);

    expect(getCloseUp()).toBeNull();
  });
});
