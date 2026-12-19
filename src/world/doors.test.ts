import { beforeEach, describe, expect, it } from 'vitest';
import { CATALOGUE } from '../furniture/catalogue';
import { findRoomBehind, getEntranceTile, getExit } from './doors';
import { findPath } from './pathfinding';
import { furnishPublicRooms, PUBLIC_ROOMS } from './publicRooms';
import { createOwnRoom, goToRoom, travelTo } from './rooms';
import { ROOM_SHAPES } from './roomShapes';
import { grounds, gym, ownRooms, room, sportsGrounds } from './state';
import { isDoorAt } from './room';
import { player } from './characters';

const listEntrances = () => room.furniture.filter(({ type }) => CATALOGUE[type].entrance);

beforeEach(() => {
  goToRoom(grounds);
  ownRooms.length = 0;
  furnishPublicRooms();
});

describe('the buildings on the grounds', () => {
  it('lead to every other public room, and one to the rooms of the player', () => {
    const roomsBehind = listEntrances().map(findRoomBehind);
    const otherRooms = PUBLIC_ROOMS.map((publicRoom) => publicRoom.room).filter((publicRoom) => publicRoom !== grounds);

    expect(new Set(roomsBehind)).toEqual(new Set([...otherRooms, null]));
    expect(roomsBehind).toHaveLength(otherRooms.length + 1);
  });

  it('can be reached from the gate', () => {
    for (const building of listEntrances()) {
      const tile = getEntranceTile(building)!;

      expect(findPath(grounds.shape.door, tile)?.at(-1), building.type).toEqual(tile);
    }
  });
});

describe('leaving a room', () => {
  it.each(PUBLIC_ROOMS.filter(({ building }) => building))('goes to the building of $name', ({ room: left }) => {
    const { room: exitRoom, tile } = getExit(left);
    const building = listEntrances().find((furniture) => findRoomBehind(furniture) === left)!;

    expect(exitRoom).toBe(grounds);
    expect(tile).toEqual(getEntranceTile(building));
  });

  it('goes from a room of the player to the guesthouse', () => {
    const guesthouse = listEntrances().find((furniture) => !findRoomBehind(furniture))!;
    const ownRoom = createOwnRoom(ROOM_SHAPES.small);
    goToRoom(ownRoom);
    travelTo(getExit(ownRoom));

    expect(room).toBe(grounds);
    expect(player).toMatchObject(getEntranceTile(guesthouse)!);
  });

  it('is possible through the gate of a place outside', () => {
    goToRoom(sportsGrounds);

    expect(listEntrances().map(getEntranceTile)).toEqual([sportsGrounds.shape.door]);
  });
});

describe('isDoorAt', () => {
  it('only finds the opening of the door', () => {
    goToRoom(gym);
    const { x, y } = gym.shape.door;
    const wall = gym.shape.walls.find(({ side, position }) => side === 'left' && position === x)!;

    expect(isDoorAt({ wall, distance: y + 0.5, height: 20 })).toBe(true);
    expect(isDoorAt({ wall, distance: y + 1.5, height: 20 })).toBe(false);
    expect(isDoorAt({ wall, distance: y + 0.5, height: 70 })).toBe(false);
    expect(isDoorAt({ wall, distance: y + 0.5, height: -5 })).toBe(false);
    expect(isDoorAt({ wall: gym.shape.walls.at(-1)!, distance: y + 0.5, height: 20 })).toBe(false);
  });
});
