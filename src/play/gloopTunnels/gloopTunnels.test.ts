import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createRandom } from '../../random';
import type { Point } from '../../types';
import { getCoins, restoreWallet } from '../../unlocks';
import { getPosition, placeAt, player, walkTo } from '../../world/characters';
import { furnishPublicRooms } from '../../world/publicRooms';
import { goToRoom, travelTo } from '../../world/rooms';
import { clubhouse, nightCity, room } from '../../world/state';
import { collection } from '../collection';
import { type Level } from '../level';
import { listFloor, listSpots, measureSteps } from '../maze/dungeon';
import { type Creature, isFriendly, listWarnings, run, tapCreature } from '../maze/run';
import { play, restorePlay } from '../playState';
import { findActivityAt, startActivity, stopActivity } from '../runActivity';
import { runFor, runUntil } from '../simulate';
import { GLOOP_TUNNELS, isMapReady } from './gloopTunnels';

const keyOf = ({ x, y }: Point) => `${x},${y}`;

function getPlayerSpot(): Point {
  const [x, y] = getPosition(player);

  return { x: Math.round(x), y: Math.round(y) };
}

function getDistance(first: Point, second: Point): number {
  return Math.max(Math.abs(first.x - second.x), Math.abs(first.y - second.y));
}

/** Goes where the run takes the player, as the screen does in the game. */
function takeTrip(): void {
  const trip = play.trip!;
  play.trip = null;
  travelTo(trip);
}

/** Starts a run from the night city, through the manhole there. */
function begin(level: Level): void {
  goToRoom(nightCity);
  startActivity(GLOOP_TUNNELS, level);
  runUntil(() => play.trip !== null, 30);
  takeTrip();
  runUntil(isMapReady, 1);
}

/**
 * The first blob of the chamber with the player, with its mouth open where it stands. The others of the chamber have
 * their mouths open too, so that none of them lands on the player.
 */
function openFirstBlob(): Creature {
  const blobs = run.creatures.filter(({ chamber, isBig }) => chamber === run.chamberIndex && !isBig);
  blobs.forEach((blob) => Object.assign(blob, { state: 'dazed', timeLeft: 30, path: [], attack: null }));

  return blobs[0];
}

/**
 * Puts the player on a free spot of the floor of the current chamber that is as far from a blob as asked, or else as far
 * as there is. Returns how far that is.
 */
function putPlayerAway(blob: Creature, distance: number): number {
  const spots = listFloor(run.dungeon!.chambers[run.chamberIndex])
    .filter((floor) => !run.taken[floor.y][floor.x])
    .map((floor) => ({ floor, away: getDistance(floor, { x: blob.x, y: blob.y }) }))
    .filter(({ away }) => away <= distance)
    .sort((first, second) => second.away - first.away);
  placeAt(player, spots[0].floor);

  return spots[0].away;
}

/** Walks out of a warning, if the player is in one. Returns whether they had to. */
function dodge(): boolean {
  const unsafe = new Set(listWarnings().map(({ tile }) => keyOf(tile)));
  const spot = getPlayerSpot();

  if (!unsafe.has(keyOf(spot))) {
    return false;
  }

  const steps = measureSteps(run.taken, spot);
  let safest: Point | null = null;

  steps.forEach((row, y) =>
    row.forEach((step, x) => {
      if (step !== null && !unsafe.has(keyOf({ x, y })) && (!safest || step < steps[safest.y][safest.x]!)) {
        safest = { x, y };
      }
    }),
  );

  if (safest) {
    walkTo(player, (safest as Point).x, (safest as Point).y);
  }

  return true;
}

/** Walks out of warnings, and otherwise tosses a snack to the nearest blob with its mouth open, a few times a second. */
function playUntil(isDone: () => boolean, seconds: number): boolean {
  for (let time = 0; time < seconds && !isDone(); time += 0.3) {
    if (!dodge()) {
      const open = run.creatures.find(
        ({ state, needsLeft }) => (state === 'dazed' || state === 'jolt') && needsLeft > 0,
      );

      if (open) {
        tapCreature(open.id);
      }
    }

    runFor(0.3);
  }

  return isDone();
}

beforeEach(() => {
  // The same maps and the same blobs in every run of the tests.
  vi.spyOn(Math, 'random').mockImplementation(createRandom(7));
  goToRoom(clubhouse);
  stopActivity();
  play.trip = null;
  restorePlay(undefined);
  restoreWallet();
  furnishPublicRooms();
  collection.found = null;
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('the gloop tunnels', () => {
  it('start at the manhole in the night city, which the player walks into', () => {
    goToRoom(nightCity);
    const manhole = room.furniture.find(({ type }) => type === 'manhole')!;

    expect(findActivityAt(manhole)).toBe(GLOOP_TUNNELS);

    startActivity(GLOOP_TUNNELS, 'easy');

    expect(play.trip).toBeNull();
    expect(runUntil(() => play.trip !== null, 30)).toBe(true);
    // The spot in front of the manhole.
    expect(getPlayerSpot()).toEqual({ x: manhole.x + 1, y: manhole.y });
  });

  it('come out at a ladder at the back of the first chamber, and have one at the back of the arena', () => {
    begin('easy');
    const { entryGate, exitGate } = run.dungeon!;

    expect([entryGate[0], exitGate[0]]).toEqual(['drainLadder', 'drainLadder']);
  });

  it('let the player feed a blob from a few steps away, with a snack that takes a moment to get there', () => {
    begin('easy');
    const blob = openFirstBlob();
    const needs = blob.needsLeft;
    expect(putPlayerAway(blob, 3)).toBe(3);

    expect(tapCreature(blob.id)).toBe(true);
    expect(run.tosses).toHaveLength(1);
    expect(blob.needsLeft).toBe(needs);

    runFor(0.6);

    expect(run.tosses).toHaveLength(0);
    expect(blob.needsLeft).toBe(needs - 1);
    // A lost thing pops out and flies to the player.
    expect(run.parts.length).toBeGreaterThan(0);
  });

  it('miss without a cost when the blob closes its mouth before the snack gets there', () => {
    begin('easy');
    const blob = openFirstBlob();
    const needs = blob.needsLeft;
    putPlayerAway(blob, 2);
    tapCreature(blob.id);
    Object.assign(blob, { state: 'roam', timeLeft: 30 });
    runFor(0.6);

    expect(blob.needsLeft).toBe(needs);
    expect(run.parts).toHaveLength(0);
    expect(run.hits).toBe(0);
    expect(getCoins()).toBe(0);
  });

  it('walk the player closer to a blob that is too far away to toss to', () => {
    begin('easy');
    const blob = openFirstBlob();
    // The blob on its floor and the player on the track across the chamber from it, as far apart as they can be.
    const chamber = run.dungeon!.chambers[run.chamberIndex];
    const isFree = ({ x, y }: Point) => !run.taken[y][x];
    const pairs = listFloor(chamber)
      .filter(isFree)
      .flatMap((floor) =>
        listSpots(chamber)
          .filter(isFree)
          .map((spot) => [floor, spot] as const),
      );
    const [blobSpot, playerSpot] = pairs.reduce((best, pair) =>
      getDistance(...pair) > getDistance(...best) ? pair : best,
    );
    Object.assign(blob, blobSpot);
    placeAt(player, playerSpot);

    expect(getDistance(getPlayerSpot(), blobSpot)).toBeGreaterThan(3);

    tapCreature(blob.id);

    expect(run.tosses).toHaveLength(0);
    expect(runUntil(() => run.tosses.length > 0, 10)).toBe(true);
    expect(getDistance(getPlayerSpot(), { x: blob.x, y: blob.y })).toBeLessThanOrEqual(3);
  });

  it('can be won, and then the ladder in the arena takes the player to a new map', () => {
    begin('easy');

    for (let index = 0; index < run.dungeon!.chambers.length - 1; index++) {
      expect(playUntil(() => run.chamberIndex > index, 120)).toBe(true);
      const { entrance } = run.dungeon!.chambers[run.chamberIndex];
      walkTo(player, entrance.x, entrance.y);
      expect(
        runUntil(() => run.creatures.some(({ state }) => state !== 'asleep' && !isFriendly({ state } as never)), 30),
      ).toBe(true);
    }

    expect(playUntil(() => run.isDone, 240)).toBe(true);
    runFor(0.1);

    const [type, x, y] = run.dungeon!.exitGate;
    const ladder = room.furniture.find((piece) => piece.type === type && piece.x === x && piece.y === y)!;
    const previousRoom = room;

    expect(ladder.state).toBe(1);
    expect(GLOOP_TUNNELS.clickFurniture!(ladder)).toBe(true);
    expect(runUntil(() => play.trip !== null, 30)).toBe(true);
    takeTrip();
    runUntil(isMapReady, 1);

    expect(room).not.toBe(previousRoom);
  });
});
