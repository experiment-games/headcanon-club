import { beforeEach, describe, expect, it } from 'vitest';
import { CATALOGUE } from '../furniture/catalogue';
import type { Room } from '../types';
import {
  findRoomBehind,
  getBoardingTile,
  getEntranceName,
  getEntranceTile,
  getExit,
  getPlaceOutside,
  isWayOut,
} from './doors';
import { findPath, getFacing } from './pathfinding';
import { furnishPublicRooms, PUBLIC_ROOMS } from './publicRooms';
import { createOwnRoom, goToRoom, travelTo } from './rooms';
import { getGround, isWater, ROOM_SHAPES } from './roomShapes';
import {
  castle,
  castleHall,
  dragonNursery,
  grounds,
  detectiveAgency,
  gym,
  inventorsYard,
  musicStudio,
  nightCity,
  ownRooms,
  pirateCove,
  robeTower,
  robotKennel,
  room,
  sportsGrounds,
  wandShop,
  workshop,
} from './state';
import { isDoorAt } from './room';
import { player } from './characters';

const listEntrances = () => room.furniture.filter(({ type }) => CATALOGUE[type].entrance);

beforeEach(() => {
  goToRoom(grounds);
  ownRooms.length = 0;
  furnishPublicRooms();
});

describe('the buildings and gates', () => {
  const places = PUBLIC_ROOMS.map((publicRoom) => publicRoom.room).filter(({ shape }) => shape.isOutdoors);

  it('lead to every public room but the grounds, and one to the rooms of the player', () => {
    const roomsBehind = places.flatMap((place) => {
      goToRoom(place);

      return listEntrances()
        .filter((entrance) => !isWayOut(entrance))
        .map(findRoomBehind);
    });
    const otherRooms = PUBLIC_ROOMS.map((publicRoom) => publicRoom.room).filter((publicRoom) => publicRoom !== grounds);

    expect(new Set(roomsBehind)).toEqual(new Set([...otherRooms, null]));
    expect(roomsBehind).toHaveLength(otherRooms.length + 1);
  });

  it.each(places)('can be reached from where someone comes in: $shape.name', (place) => {
    goToRoom(place);

    for (const building of listEntrances()) {
      const tile = getEntranceTile(building)!;

      expect(findPath(place.shape.door, tile)?.at(-1) ?? place.shape.door, building.type).toEqual(tile);
    }
  });

  it('are called after what is on the other side', () => {
    const [, gate] = [castle, sportsGrounds].map((place) => {
      goToRoom(place);

      return listEntrances().find(isWayOut)!;
    });

    expect(getEntranceName(gate)).toBe('The Club Grounds');
    goToRoom(castle);
    expect(listEntrances().map(getEntranceName)).toEqual([
      'The Club Grounds',
      'The Castle Hall',
      'The Robe Tower',
      'The Dragon Nursery',
      'The Wand Shop',
    ]);
  });
});

/** The place outside where a room has its building. */
function getPlaceOf(inside: Room): Room {
  if ([castleHall, robeTower, dragonNursery, wandShop].includes(inside)) {
    return castle;
  }

  if ([workshop, robotKennel].includes(inside)) {
    return inventorsYard;
  }

  return [detectiveAgency, musicStudio].includes(inside) ? nightCity : grounds;
}

describe('leaving a room', () => {
  it.each(PUBLIC_ROOMS.filter(({ building }) => building))('goes to the building of $name', ({ room: left }) => {
    const { room: exitRoom, tile } = getExit(left);
    goToRoom(exitRoom);
    const building = listEntrances().find((furniture) => findRoomBehind(furniture) === left)!;

    expect(exitRoom).toBe(getPlaceOf(left));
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

describe('the place outside', () => {
  it.each(PUBLIC_ROOMS)('is the one around $name, or that place itself', ({ room: publicRoom }) => {
    const expected = publicRoom.shape.isOutdoors ? publicRoom : getPlaceOf(publicRoom);

    expect(getPlaceOutside(publicRoom)).toBe(expected);
  });

  it('is the grounds for a room of the player', () => {
    expect(getPlaceOutside(createOwnRoom(ROOM_SHAPES.small))).toBe(grounds);
  });
});

describe('the rowing boat', () => {
  it.each([grounds, pirateCove])('lets people step in from the jetty and out again: $shape.name', (place) => {
    goToRoom(place);
    const boat = place.furniture.find(({ type }) => type === 'rowingBoat')!;
    const [tile, boardingTile] = [getEntranceTile(boat)!, getBoardingTile(boat)!];

    expect(getGround(place.shape, tile.x, tile.y)).toBe('jetty');
    expect(isWater(getGround(place.shape, boardingTile.x, boardingTile.y))).toBe(true);
    expect(findPath(boardingTile, tile)).toEqual([tile]);
  });

  it('takes the player back to the pier, looking away from the boat', () => {
    const { room: exitRoom, tile, facing } = getExit(pirateCove);

    expect(exitRoom).toBe(grounds);
    expect(tile).toEqual(getEntranceTile(grounds.furniture.find(({ type }) => type === 'rowingBoat')!));
    expect(facing).toBe(getFacing(0, -1));
  });
});

describe('the monorail', () => {
  const findStation = (place: Room) => place.furniture.find(({ type }) => type === 'monorail')!;

  it.each([grounds, nightCity])('is straight ahead of the steps, with a free way to them: $shape.name', (place) => {
    goToRoom(place);
    const [tile, boardingTile] = [getEntranceTile(findStation(place))!, getBoardingTile(findStation(place))!];

    expect(tile.x).toBe(boardingTile.x);
    expect(findPath(place.shape.door, tile)?.at(-1) ?? place.shape.door).toEqual(tile);
  });

  it('lets people out in front of it at both ends, looking away from the train', () => {
    const { room: exitRoom, tile, facing } = getExit(nightCity);

    expect(exitRoom).toBe(grounds);
    expect(tile).toEqual(getEntranceTile(findStation(grounds)));
    expect(facing).toBe(getFacing(0, 1));
    expect(nightCity.shape.door).toEqual(getEntranceTile(findStation(nightCity)));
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
