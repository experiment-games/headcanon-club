import { beforeEach, describe, expect, it } from 'vitest';
import { isGarment } from '../clothing/wardrobe';
import { CATALOGUE } from '../furniture/catalogue';
import { type Level, LEVEL_NAMES } from '../play/level';
import { getDoneCount, play, restorePlay } from '../play/playState';
import { startActivity, stopActivity } from '../play/runActivity';
import { runFor, runUntil } from '../play/simulate';
import { hunt, isPlaceShown, TREASURE_MAPS } from '../play/treasureMaps';
import type { GroundKind, Point, ShapeData } from '../types';
import {
  createWalletSave,
  findNextTreasure,
  getCoins,
  isUnlocked,
  listTreasures,
  listUnlockables,
  restoreWallet,
} from '../unlocks';
import { placeAt, player, walkTo } from '../world/characters';
import { findPlace, isReachable } from '../world/findPlace';
import { findPath } from '../world/pathfinding';
import { furnishPublicRooms, PUBLIC_ROOMS } from '../world/publicRooms';
import { switchRoom } from '../world/room';
import { goToRoom } from '../world/rooms';
import { createShape, getGround } from '../world/roomShapes';
import { castle, clubhouse, createRoom, grounds, room } from '../world/state';
import { canDigAt, HOLE_SECONDS, holes, startDigging } from './digging';
import {
  createMapHere,
  createTreasureMap,
  hasSign,
  isHidden,
  isRepeated,
  listGround,
  listLandmarks,
  type TreasureMap,
} from './treasureMap';

const TREASURES = listTreasures();

/** A place where nothing stands or lies, with this kind of ground. */
function findGround(kind: GroundKind): Point {
  return findPlace((tile) => getGround(room.shape, tile.x, tile.y) === kind && isReachable(tile));
}

/** A place where anyone can dig and be seen. */
function findSoftSpot(): Point {
  return findPlace((tile) => canDigAt(tile) && !isHidden(tile) && isReachable(tile));
}

function listMaps(level: Level, count: number) {
  return Array.from({ length: count }, () => createTreasureMap(level, player)!);
}

/** Goes to the place of the map, and digs up what is there. */
function digUpTreasure(): void {
  goToRoom(hunt.map!.room);
  digAt(hunt.map!.spot);
}

function digAt(spot: Point): void {
  placeAt(player, spot);
  expect(startDigging(player)).toBe(true);
  runFor(2);
}

/** A place to dig that is nowhere near the treasure. */
function findWrongSpot(): Point {
  const { x, y } = hunt.map!.spot;

  for (let i = 0; i < room.shape.depth * room.shape.width; i++) {
    const tile = { x: i % room.shape.width, y: Math.floor(i / room.shape.width) };

    if (canDigAt(tile) && Math.hypot(tile.x - x, tile.y - y) > 10) {
      return tile;
    }
  }

  throw new Error('There is no other place to dig.');
}

beforeEach(() => {
  furnishPublicRooms();
  goToRoom(clubhouse);
  stopActivity();
  goToRoom(grounds);
  placeAt(player, grounds.shape.door);
  player.isFlying = false;
  restorePlay(undefined);
  restoreWallet();
});

describe.each(LEVEL_NAMES)('a map at the level %s', (level) => {
  it('always leads to a spot where the player can go, dig and be seen', () => {
    for (const { room: place, spot } of listMaps(level, 60)) {
      goToRoom(place);
      expect(canDigAt(spot)).toBe(true);
      expect(isHidden(spot)).toBe(false);
      expect(findPath(room.shape.door, spot)!.at(-1)).toEqual(spot);
    }
  });

  it('shows enough to recognise the spot, and fits nowhere else', () => {
    for (const map of listMaps(level, 60)) {
      goToRoom(map.room);
      const landmarks = listLandmarks(map);

      expect(landmarks.length).toBeGreaterThan(0);
      expect(isRepeated(landmarks, listGround(map))).toBe(false);
    }
  });

  it('is a new one nearly every time', () => {
    const spots = new Set(listMaps(level, 60).map(({ room: place, spot }) => `${place.shape.id} ${spot.x},${spot.y}`));

    expect(spots.size).toBeGreaterThan(42);
  });
});

describe('maps', () => {
  it('show less of the place at a harder level', () => {
    const widths = LEVEL_NAMES.map((level) => createTreasureMap(level, player)!.size[0]);

    expect(widths).toEqual(widths.toSorted((first, second) => second - first));
    expect(new Set(widths).size).toBe(widths.length);
  });

  it('never lead to one of the last spots again', () => {
    const lastMaps: TreasureMap[] = [];

    for (let i = 0; i < 40; i++) {
      const map = createMapHere('hard', player, lastMaps)!;
      expect(lastMaps.map(({ spot }) => spot)).not.toContainEqual(map.spot);
      lastMaps.push(map);
    }
  });

  it.each(LEVEL_NAMES)('are of every place outside in turn at the level %s, while the player stays', (level) => {
    const places = PUBLIC_ROOMS.map((publicRoom) => publicRoom.room).filter(({ shape }) => shape.isOutdoors);
    const maps = listMaps(level, 80);

    expect(new Set(maps.map((map) => map.room))).toEqual(new Set(places));
    expect(room).toBe(grounds);
  });

  it('show something that only their place has, unless they are hard', () => {
    for (const map of [...listMaps('easy', 30), ...listMaps('medium', 30)]) {
      goToRoom(map.room);

      expect(hasSign(listLandmarks(map))).toBe(true);
    }
  });

  it('never lead to a spot behind something, where the cross would be on that instead', () => {
    const hedge = room.furniture.find(({ type }) => type === 'hedge')!;
    const bush = room.furniture.find(({ type }) => type === 'bush')!;

    for (const { x, y } of [hedge, bush]) {
      expect(isHidden({ x: x - 1, y: y - 1 })).toBe(true);
    }

    expect(isHidden(findSoftSpot())).toBe(false);
  });

  it('know when the same things stand somewhere else in the same way', () => {
    const hedges = room.furniture.filter(({ type }) => type === 'hedge');
    const fountain = room.furniture.find(({ type }) => type === 'fountain')!;

    expect(isRepeated([hedges[0]], [])).toBe(true);
    expect(isRepeated([hedges[0], fountain], [])).toBe(false);
  });
});

describe('digging', () => {
  it('is for soft and level ground outside', () => {
    const { x, y } = findSoftSpot();
    expect(['grass', 'sand']).toContain(getGround(room.shape, x, y));
    expect(canDigAt(findGround('path'))).toBe(false);

    const slope: ShapeData = { name: 'Slope', door: [0, 0], tiles: [',,,'], levels: ['1>0'], isOutdoors: true };
    switchRoom(createRoom(createShape('slope', slope)));
    expect([0, 1, 2].map((column) => canDigAt({ x: column, y: 0 }))).toEqual([true, false, true]);

    goToRoom(clubhouse);
    expect(canDigAt(findPlace(isReachable))).toBe(false);
  });

  it('is never under something that lies on the ground', () => {
    goToRoom(castle);
    const circle = room.furniture.find(({ type }) => type === 'broomCircle')!;

    expect(canDigAt({ x: circle.x + 4, y: circle.y + 1 })).toBe(false);
  });

  it('makes a hole that closes by itself', () => {
    digAt(findSoftSpot());
    expect(holes).toHaveLength(1);

    runFor(HOLE_SECONDS);
    expect(holes).toEqual([]);
  });

  it('stops when the player walks away', () => {
    placeAt(player, findSoftSpot());
    startDigging(player);
    walkTo(player, room.shape.door.x, room.shape.door.y);
    runFor(3);

    expect(holes).toEqual([]);
    expect(player.gesture).toBeNull();
  });

  it('earns nothing without a map', () => {
    for (let i = 0; i < 10; i++) {
      digAt(findSoftSpot());
    }

    expect([getCoins(), createWalletSave().unlocked.length]).toEqual([0, 0]);
  });

  it('leaves no holes in another room', () => {
    digAt(findSoftSpot());
    goToRoom(castle);

    expect(holes).toEqual([]);
  });
});

describe('the treasure hunt', () => {
  it('has its home where everyone can get a shovel', () => {
    const types = TREASURE_MAPS.home.furniture.map(({ type }) => type);

    expect(types.some((type) => CATALOGUE[type].givesThing === 'shovel')).toBe(true);
  });

  beforeEach(() => {
    startActivity(TREASURE_MAPS, 'medium');
    goToRoom(hunt.map!.room);
  });

  it('gives exactly what the map shows, until the player has everything', () => {
    for (const [i] of TREASURES.entries()) {
      const { map, prize } = hunt;
      expect(prize).not.toBeNull();
      expect(isUnlocked(prize!)).toBe(false);
      digUpTreasure();

      expect(isUnlocked(prize!)).toBe(true);
      expect([getDoneCount(TREASURE_MAPS), getCoins()]).toEqual([i + 1, i + 1]);
      expect(runUntil(() => hunt.map !== map && hunt.found === null)).toBe(true);
    }

    expect(TREASURES.every(isUnlocked)).toBe(true);
    expect(hunt.prize).toBeNull();
    digUpTreasure();
    expect(getCoins()).toBe(TREASURES.length + 1);
  });

  it('goes on after a hole in the wrong place, which is a mistake', () => {
    const { map } = hunt;
    digAt(findWrongSpot());

    expect(play.mistakeCount).toBe(1);
    expect(getDoneCount(TREASURE_MAPS)).toBe(0);
    expect(hunt.map).toBe(map);
  });

  it('goes on in other places, where the same spot is wrong', () => {
    const { map } = hunt;
    goToRoom(clubhouse);
    runFor(1);
    expect(play.activity).toBe(TREASURE_MAPS);
    expect(hunt.map).toBe(map);

    goToRoom([grounds, castle].find((place) => place !== map!.room)!);
    digAt(findWrongSpot());
    expect(hunt.found).toBeNull();
    digUpTreasure();
    expect(hunt.found).not.toBeNull();
  });

  it('takes the next map at once for who leaves with the treasure', () => {
    const { map } = hunt;
    digUpTreasure();
    goToRoom(clubhouse);

    expect(hunt.found).toBeNull();
    expect(hunt.map).not.toBe(map);
  });

  it('tells which place it is to who asked for help', () => {
    expect(isPlaceShown()).toBe(false);
    play.hasHelp = true;
    expect(isPlaceShown()).toBe(true);
  });

  it('shakes the shovel near the spot only', () => {
    const listProps = (spot: Point) => {
      placeAt(player, spot);
      runFor(0.1);
      const props = new Set<string | null>();
      runUntil(() => {
        props.add(player.heldProp);

        return false;
      }, 2);

      return [...props].sort();
    };

    expect(listProps(findWrongSpot())).toEqual(['shovel']);
    expect(listProps(hunt.map!.spot)).toEqual(['shovel', 'shovelTilted']);
  });

  it('lights up the right part of the ground for who asked for help', () => {
    expect(TREASURE_MAPS.listLitTiles!()).toEqual([]);
    play.hasHelp = true;
    const tiles = TREASURE_MAPS.listLitTiles!().map(({ tile }) => tile);

    expect(tiles).toContainEqual(hunt.map!.spot);
  });

  it('puts the shovel away at the end', () => {
    runFor(1);
    stopActivity();
    runFor(1);

    expect(player.heldProp).toBeNull();
    expect(hunt.map).toBeNull();
  });
});

describe('treasures', () => {
  it('are furniture and clothing in turn, and never the robe from the tower', () => {
    const isClothing = TREASURES.map(isGarment);

    expect(isClothing.slice(0, 5)).toContain(true);
    expect(isClothing.slice(0, 5)).toContain(false);
    expect(isClothing.slice(-5)).toContain(true);
    expect(TREASURES.some(({ id }) => id === 'robe')).toBe(false);
    expect(new Set(TREASURES).size).toBe(TREASURES.length);
  });

  it('are free, always come in the same order, and stay', () => {
    expect(TREASURES.length).toBeGreaterThan(4);
    expect(listUnlockables().some(({ id }) => TREASURES.some((treasure) => treasure.id === id))).toBe(false);
    const first = findNextTreasure()!;
    expect(findNextTreasure()).toBe(first);

    startActivity(TREASURE_MAPS);
    digUpTreasure();
    restoreWallet(JSON.parse(JSON.stringify(createWalletSave())));

    expect(isUnlocked(first)).toBe(true);
    expect(findNextTreasure()).not.toBe(first);
  });
});
