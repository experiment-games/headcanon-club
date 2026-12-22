import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CATALOGUE } from '../furniture/catalogue';
import { BEAT_SECONDS } from '../sound';
import type { Furniture } from '../types';
import { movePlayerTo, placeAt, player, updateCharacter, walkTo } from '../world/characters';
import { discardFurniture } from '../world/furnitureActions';
import { addFurniture, canPlace, switchRoom } from '../world/room';
import { ROOM_SHAPES } from '../world/roomShapes';
import { createOwnRoom } from '../world/rooms';
import { furnishPublicRooms } from '../world/publicRooms';
import { clock, grounds, inventorsYard, ownRooms, room, tileMaps } from '../world/state';
import { listSparks, MOST_SPARKS, REST_SECONDS, touchByHand, updateSparks } from './sparks';
import { canToggleWire, listWiresFrom, MOST_WIRES, toggleWire } from './wires';

const FRAME_SECONDS = 1 / 60;

function runFor(seconds: number): void {
  for (const end = clock.now + seconds; clock.now < end;) {
    clock.now += FRAME_SECONDS;
    clock.beat += FRAME_SECONDS / BEAT_SECONDS;
    updateSparks();
  }
}

function addWires(...pieces: Furniture[]): void {
  pieces.slice(1).forEach((piece, i) => expect(toggleWire(pieces[i], piece)).toBe(true));
}

/** When something changed, while the time runs on. A hand can touch something before each frame. */
function listChangeTimes(read: () => unknown, seconds: number, touch?: (frame: number) => void): number[] {
  const times: number[] = [];

  for (let frame = 0; frame * FRAME_SECONDS < seconds; frame++) {
    const before = read();
    touch?.(frame);
    runFor(FRAME_SECONDS);

    if (read() !== before) {
      times.push(clock.now);
    }
  }

  return times;
}

function findShortestGap(times: number[]): number {
  return Math.min(...times.slice(1).map((time, i) => time - times[i]));
}

beforeEach(() => {
  vi.stubGlobal('matchMedia', () => ({ matches: false }));
  movePlayerTo(grounds);
  updateSparks();
  ownRooms.length = 0;
  movePlayerTo(createOwnRoom(ROOM_SHAPES.big));
  placeAt(player, { x: 0, y: 9 }, 0);
  clock.now += 100;
  clock.beat = 0;
  updateSparks();
});

afterEach(() => vi.unstubAllGlobals());

describe('a wire', () => {
  it('goes away when it is made again, from either side', () => {
    const [lever, lamp] = [addFurniture('lever', 2, 2), addFurniture('lamp', 5, 2)];

    expect(toggleWire(lever, lamp)).toBe(true);
    expect(toggleWire(lamp, lever)).toBe(false);
    expect(room.wires).toEqual([]);
  });

  it('ends at what a spark can do something with', () => {
    const [chair, lamp, plant] = [addFurniture('chair', 2, 2), addFurniture('lamp', 4, 2), addFurniture('plant', 6, 2)];
    toggleWire(lamp, chair);

    expect(listWiresFrom(chair).map(({ to }) => to)).toEqual([lamp]);
    expect(canToggleWire(lamp, plant)).toBe(false);
    expect(canToggleWire(lamp, lamp)).toBe(false);
    expect(canToggleWire(chair, addFurniture('floorPlate', 8, 2))).toBe(false);
  });

  it('goes away with either of its ends', () => {
    const [lever, lamp, jukebox] = [
      addFurniture('lever', 2, 2),
      addFurniture('lamp', 4, 2),
      addFurniture('jukebox', 6, 2),
    ];
    addWires(lever, lamp, jukebox);
    discardFurniture(lamp);

    expect(room.wires).toEqual([]);
  });

  it('is one of a limited number', () => {
    const chimes = Array.from({ length: 10 }, (_chime, i) => addFurniture('chime', i, 4));
    const lamps = Array.from({ length: 10 }, (_lamp, i) => addFurniture('lamp', i, 6));
    chimes.forEach((chime) => lamps.forEach((lamp) => toggleWire(chime, lamp)));

    expect(room.wires).toHaveLength(MOST_WIRES);
  });

  it('wears off in a public room, except for those that are always there', () => {
    switchRoom(grounds);
    updateSparks();
    grounds.wires = [{ from: addFurniture('lever', 2, 2), to: addFurniture('lamp', 4, 2) }];
    switchRoom(ownRooms[0]);
    updateSparks();

    expect(grounds.wires).toEqual([]);

    furnishPublicRooms();
    const { length } = inventorsYard.wires;
    switchRoom(inventorsYard);
    updateSparks();
    const [first, second] = ['lever', 'bubbleMachine'].map((type) =>
      room.furniture.find((piece) => piece.type === type)!,
    );
    expect(toggleWire(first, second)).toBe(true);
    switchRoom(grounds);
    updateSparks();

    expect(length).toBeGreaterThan(0);
    expect(inventorsYard.wires).toHaveLength(length);
  });
});

describe('a hand', () => {
  it('never has a light flash quickly, also together with sparks', () => {
    const [lever, lamp] = [addFurniture('lever', 4, 2), addFurniture('lamp', 5, 2)];
    addWires(lever, lamp);
    let changes = 0;

    for (let i = 0; i < 60; i++) {
      const before = lamp.state;
      touchByHand(i % 2 ? lamp : lever);
      runFor(0.05);
      changes += before === lamp.state ? 0 : 1;
    }

    expect(changes).toBeGreaterThan(1);
    expect(changes).toBeLessThanOrEqual(Math.ceil(3 / REST_SECONDS) + 1);
  });

  it('still touches a light that rests, so that nobody walks to it instead', () => {
    const lamp = addFurniture('lamp', 5, 2);

    expect([touchByHand(lamp), touchByHand(lamp)]).toEqual([true, true]);
    expect(lamp.state).toBe(0);

    runFor(REST_SECONDS + FRAME_SECONDS);
    touchByHand(lamp);
    expect(lamp.state).toBe(1);
  });

  it('never has the music flash quickly, also with several jukeboxes', () => {
    const jukeboxes = [addFurniture('jukebox', 2, 2), addFurniture('jukebox', 4, 2), addFurniture('jukebox', 6, 2)];
    const times = listChangeTimes(
      () => room.musicOn,
      3,
      (frame) => touchByHand(jukeboxes[frame % jukeboxes.length]),
    );

    expect(times.length).toBeGreaterThan(1);
    expect(findShortestGap(times)).toBeGreaterThanOrEqual(REST_SECONDS);
  });

  it('goes through the notes of a chime as quickly as it likes', () => {
    const chime = addFurniture('chime', 5, 2);
    touchByHand(chime);
    touchByHand(chime);

    expect(chime.state).toBe(2);
  });

  it('does nothing with a plant', () => {
    expect(touchByHand(addFurniture('plant', 5, 2))).toBe(false);
  });
});

describe('a spark', () => {
  it('does what a touch does, and goes on from there', () => {
    const [lever, first, second] = [
      addFurniture('lever', 1, 2),
      addFurniture('lamp', 3, 2),
      addFurniture('lamp', 5, 2),
    ];
    addWires(lever, first, second);
    touchByHand(lever);

    expect([first.state, second.state]).toEqual([1, 1]);
    runFor(BEAT_SECONDS * 0.6);
    expect([first.state, second.state]).toEqual([0, 1]);
    runFor(BEAT_SECONDS * 0.6);
    expect([first.state, second.state]).toEqual([0, 0]);
  });

  it('never has a light flash quickly', () => {
    const lamp = addFurniture('lamp', 5, 5);
    const levers = Array.from({ length: 6 }, (_lever, i) => addFurniture('lever', i, 2));
    levers.forEach((lever) => addWires(lever, lamp));
    let changes = 0;

    for (let i = 0; i < 60; i++) {
      const before = lamp.state;
      touchByHand(levers[i % levers.length]);
      runFor(0.05);
      changes += before === lamp.state ? 0 : 1;
    }

    expect(changes).toBeGreaterThan(1);
    expect(changes).toBeLessThanOrEqual(Math.ceil(3 / REST_SECONDS) + 1);
  });

  it('never has the music flash quickly, also through several jukeboxes', () => {
    const lever = addFurniture('lever', 1, 2);
    const jukeboxes = Array.from({ length: 4 }, (_jukebox, i) => addFurniture('jukebox', 2 + i, 4));
    addWires(lever, ...jukeboxes, jukeboxes[0]);
    touchByHand(lever);
    const times = listChangeTimes(() => room.musicOn, 5);

    expect(times.length).toBeGreaterThan(1);
    expect(findShortestGap(times)).toBeGreaterThanOrEqual(REST_SECONDS);
  });

  it('never has lights in the same place take turns quickly', () => {
    const lever = addFurniture('lever', 1, 2);
    const lights = [1, 0, 1, 0].map((state, i) => Object.assign(addFurniture('floodlight', 2 + i, 4), { state }));
    addWires(lever, ...lights);
    touchByHand(lever);
    runFor(2);

    expect(lights.map(({ state }) => state)).toEqual([0, 0, 0, 0]);
  });

  it('still lights up one lamp after the other', () => {
    const lever = addFurniture('lever', 1, 2);
    const lamps = [3, 4, 5].map((x) => Object.assign(addFurniture('lamp', x, 2), { state: 0 }));
    addWires(lever, ...lamps);
    touchByHand(lever);
    runFor(2);

    expect(lamps.map(({ state }) => state)).toEqual([1, 1, 1]);
  });

  it('still switches one lamp on and another off at the same moment', () => {
    const lever = addFurniture('lever', 4, 2);
    const lamps = [3, 5].map((x, i) => Object.assign(addFurniture('lamp', x, 4), { state: i }));
    lamps.forEach((lamp) => addWires(lever, lamp));
    touchByHand(lever);
    runFor(2);

    expect(lamps.map(({ state }) => state)).toEqual([1, 0]);
  });

  it('doesn’t go around in a circle forever', () => {
    const chimes = [addFurniture('chime', 2, 2), addFurniture('chime', 4, 2), addFurniture('chime', 4, 4)];
    const lever = addFurniture('lever', 2, 4);
    addWires(lever, ...chimes, chimes[0]);
    touchByHand(lever);
    runFor(5);
    expect(listSparks()).toHaveLength(1);

    runFor(60);
    expect(listSparks()).toHaveLength(0);
  });

  it('never becomes too many', () => {
    const chimes = Array.from({ length: 9 }, (_chime, i) => addFurniture('chime', i, 4));
    chimes.forEach((from, i) => chimes.slice(i + 1).forEach((to) => toggleWire(from, to)));
    const lever = addFurniture('lever', 1, 1);
    addWires(lever, chimes[0]);

    for (let i = 0; i < 40; i++) {
      touchByHand(lever);
      runFor(0.1);
      expect(listSparks().length).toBeLessThanOrEqual(MOST_SPARKS);
    }
  });

  it('stays behind when the player leaves', () => {
    const [lever, lamp] = [addFurniture('lever', 1, 2), addFurniture('lamp', 8, 2)];
    addWires(lever, lamp);
    touchByHand(lever);
    switchRoom(grounds);
    updateSparks();

    expect(listSparks()).toEqual([]);
  });
});

describe('what people do', () => {
  it('sends one spark from a floor plate that someone steps on', () => {
    const [plate, lamp] = [addFurniture('floorPlate', 4, 4), addFurniture('lamp', 5, 4)];
    addWires(plate, lamp);
    placeAt(player, { x: 4, y: 4 }, 0);
    runFor(2);

    expect([plate.state, lamp.state]).toEqual([1, 0]);

    placeAt(player, { x: 2, y: 4 }, 0);
    runFor(1);
    expect([plate.state, lamp.state]).toEqual([0, 0]);

    placeAt(player, { x: 4, y: 4 }, 0);
    runFor(1);
    expect(lamp.state).toBe(1);
  });

  it('sends one from a floor plate that someone only walks over', () => {
    const [plate, lamp] = [addFurniture('floorPlate', 4, 4), addFurniture('lamp', 4, 8)];
    addWires(plate, lamp);
    placeAt(player, { x: 2, y: 4 }, 0);
    walkTo(player, 6, 4);

    for (let i = 0; i < 180; i++) {
      updateCharacter(player, FRAME_SECONDS);
      runFor(FRAME_SECONDS);
    }

    expect([player.x, lamp.state]).toEqual([6, 0]);
  });

  it('sends a spark from a seat that someone sits on', () => {
    const [chair, lamp] = [addFurniture('chair', 4, 4), addFurniture('lamp', 5, 4)];
    addWires(chair, lamp);
    player.seat = { furniture: chair, index: 0 };
    runFor(1);
    player.seat = null;

    expect(lamp.state).toBe(0);
  });
});

describe('the parts of a machine', () => {
  it('waits in an hourglass', () => {
    const [lever, hourglass, lamp] = [
      addFurniture('lever', 1, 2),
      addFurniture('hourglass', 2, 2, 0, 2),
      addFurniture('lamp', 3, 2),
    ];
    addWires(lever, hourglass, lamp);
    touchByHand(lever);
    runFor(BEAT_SECONDS * 3.9);
    expect(lamp.state).toBe(1);

    runFor(BEAT_SECONDS);
    expect(lamp.state).toBe(0);
  });

  it('lets one in three sparks past a counting cog', () => {
    const [lever, cog, lamp] = [
      addFurniture('lever', 1, 2),
      addFurniture('countingCog', 2, 2),
      addFurniture('lamp', 3, 2),
    ];
    addWires(lever, cog, lamp);

    const states = Array.from({ length: 6 }, () => {
      touchByHand(lever);
      runFor(1);

      return lamp.state;
    });

    expect(states).toEqual([1, 1, 0, 0, 0, 1]);
  });

  it('takes turns at a railway switch', () => {
    const [lever, points, left, right] = [
      addFurniture('lever', 1, 2),
      addFurniture('railwaySwitch', 2, 2),
      addFurniture('lamp', 3, 1),
      addFurniture('lamp', 3, 3),
    ];
    addWires(lever, points, left);
    addWires(points, right);

    const states = Array.from({ length: 3 }, () => {
      touchByHand(lever);
      runFor(1);

      return [left.state, right.state];
    });

    expect(states).toEqual([
      [0, 1],
      [0, 0],
      [1, 0],
    ]);
  });

  it('needs sparks from two pieces to open a twin lock', () => {
    const [first, second, lock, lamp] = [
      addFurniture('lever', 1, 1),
      addFurniture('lever', 1, 3),
      addFurniture('twinLock', 2, 2),
      addFurniture('lamp', 3, 2),
    ];
    addWires(first, lock, lamp);
    addWires(second, lock);

    for (const lever of [first, first]) {
      touchByHand(lever);
      runFor(1);
      expect([lock.state, lamp.state]).toEqual([1, 1]);
    }

    touchByHand(second);
    runFor(1);
    expect([lock.state, lamp.state]).toEqual([0, 0]);
  });

  it('keeps time with a clock, which a lever stops', () => {
    const [clockPiece, cog, lever] = [
      addFurniture('sparkClock', 1, 2, 0, 3),
      addFurniture('countingCog', 2, 2),
      addFurniture('lever', 1, 4),
    ];
    addWires(clockPiece, cog);
    addWires(lever, clockPiece);
    runFor(BEAT_SECONDS * 2.6);
    expect(cog.state).toBe(1);

    touchByHand(lever);
    runFor(BEAT_SECONDS);
    expect(clockPiece.state).toBe(2);
    const { state } = cog;
    runFor(BEAT_SECONDS * 8);
    expect(cog.state).toBe(state);
  });

  it('opens a secret bookcase, which never closes on someone', () => {
    const bookcase = addFurniture('secretBookcase', 4, 4);
    expect(tileMaps.solid[4][4]).toBe(bookcase);

    touchByHand(bookcase);
    expect(tileMaps.solid[4][4]).toBeNull();
    expect(canPlace(CATALOGUE.lamp, 4, 4, 0)).toBe(false);

    placeAt(player, { x: 4, y: 4 }, 0);
    touchByHand(bookcase);
    expect(bookcase.state).toBe(1);

    placeAt(player, { x: 2, y: 4 }, 0);
    touchByHand(bookcase);
    expect(tileMaps.solid[4][4]).toBe(bookcase);
  });
});
