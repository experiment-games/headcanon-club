import { beforeEach, describe, expect, it } from 'vitest';
import { createRandom } from '../../random';
import { createSaveData } from '../../save';
import type { Furniture, Placement, Point } from '../../types';
import { getCoins, isUnlocked, restoreWallet } from '../../unlocks';
import { updateSparks } from '../../wires/sparks';
import { getPosition, player, walkTo } from '../../world/characters';
import { getFacing } from '../../world/pathfinding';
import { furnishPublicRooms } from '../../world/publicRooms';
import { goToRoom, travelTo } from '../../world/rooms';
import { clock, clubhouse, inventorsYard, room } from '../../world/state';
import { toggleHelp } from '../challenge';
import { collection, findGoal, getProgress, getStepsPerGoal, listCollection } from '../collection';
import { effects } from '../effects';
import { type Level, LEVEL_NAMES } from '../level';
import { play, restorePlay } from '../playState';
import { findActivityAt, startActivity, stopActivity } from '../runActivity';
import { runFor, runUntil } from '../simulate';
import {
  type Chamber,
  createDungeon,
  type Dungeon,
  getTakenSpots,
  isInArea,
  isOnEdge,
  listFloor,
  listSpots,
  measureSteps,
} from '../maze/dungeon';
import {
  canBeTapped,
  getFairSeconds,
  getHelpShare,
  HITS_TO_LOSE,
  isFriendly,
  isStunned,
  listWarnings,
  REACTION_SECONDS,
  type Creature,
  run,
  tapCreature,
} from '../maze/run';
import { isMapReady, SCRAPYARD_RUN } from './scrapyardRun';
import { SCRAPYARD_STYLE } from './style';
import { listSpotsInCircle } from '../maze/warnings';

const keyOf = ({ x, y }: Point) => `${x},${y}`;

function getSpot({ x, y }: Point): Point {
  return { x: Math.round(x), y: Math.round(y) };
}

function getDistance(first: Point, second: Point): number {
  return Math.max(Math.abs(first.x - second.x), Math.abs(first.y - second.y));
}

function getPlayerSpot(): Point {
  const [x, y] = getPosition(player);

  return getSpot({ x, y });
}

/** Goes where the run takes the player, as the screen does in the game. */
function takeTrip(): void {
  const trip = play.trip!;
  play.trip = null;
  travelTo(trip);
}

function begin(level: Level, hasHelp = false): void {
  goToRoom(inventorsYard);
  startActivity(SCRAPYARD_RUN, level);

  if (hasHelp) {
    toggleHelp();
  }

  // The player walks into the gate in the yard first.
  runUntil(() => play.trip !== null, 30);
  takeTrip();
  runUntil(isMapReady, 1);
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

/** Which robots the player tightens bolts of. */
type Choice = (robot: Creature) => boolean;

/** Walks out of a warning, and otherwise tightens a bolt of the nearest dizzy robot, a few times a second. */
function playWell(isChosen: Choice): void {
  if (dodge()) {
    return;
  }

  const dizzy = run.creatures.find(
    (robot) => (robot.state === 'dazed' || robot.state === 'jolt') && robot.marks > 0 && isChosen(robot),
  );

  if (dizzy) {
    tapCreature(dizzy.id);
  }
}

function playUntil(isDone: () => boolean, seconds: number, isChosen: Choice = () => true): boolean {
  for (let time = 0; time < seconds && !isDone(); time += 0.3) {
    playWell(isChosen);
    runFor(0.3);
  }

  return isDone();
}

/** The piece in the current room that was placed as a gate. */
function findGate([type, x, y]: Placement): Furniture {
  return room.furniture.find((piece) => piece.type === type && piece.x === x && piece.y === y)!;
}

/** How many steps the nearest walkable spot behind a spot is, in the columns of the screen that a piece there covers. */
function measureClearance(tiles: string[], spot: Point): number {
  let nearest = Infinity;

  tiles.forEach((row, y) =>
    [...row].forEach((letter, x) => {
      const steps = spot.x + spot.y - x - y;
      const isInColumn = Math.abs(spot.x - spot.y - (x - y)) <= 1;

      if ((letter === 'm' || letter === '=') && isInColumn && steps > 0) {
        nearest = Math.min(nearest, steps);
      }
    }),
  );

  return nearest;
}

/** Walks into the chamber that is next, through the corridor that just opened. */
function walkIntoNextChamber(): void {
  const { entrance } = run.dungeon!.chambers[run.chamberIndex];
  walkTo(player, entrance.x, entrance.y);
  expect(
    runUntil(() => run.creatures.some(({ state }) => state !== 'asleep' && !isFriendly({ state } as never)), 30),
  ).toBe(true);
}

beforeEach(() => {
  goToRoom(clubhouse);
  stopActivity();
  play.trip = null;
  restorePlay(undefined);
  restoreWallet();
  furnishPublicRooms();
  collection.found = null;
});

describe('the maps of the scrapyard', () => {
  const chamberCounts = Array.from({ length: 60 }, (_value, i) => 3 + (i % 5));
  const dungeons = chamberCounts.map((count, i) => createDungeon(createRandom(i), count, 3, SCRAPYARD_STYLE));

  /** Which way the corridor goes from each room to the next. */
  const listDirections = ({ chambers }: Dungeon) =>
    chambers.slice(1).map(({ entrance }, i) => {
      const [, gateX, gateY] = chambers[i].barricade[0];
      const deltaX = entrance.x - gateX;
      const deltaY = entrance.y - gateY;

      return Math.abs(deltaX) > Math.abs(deltaY) ? (deltaX > 0 ? '+x' : '-x') : deltaY > 0 ? '+y' : '-y';
    });

  it('have the chambers that are asked for, and then an arena', () => {
    dungeons.forEach(({ chambers }, i) => {
      expect(chambers.map(({ isArena }) => isArena)).toEqual([...Array(chamberCounts[i]).fill(false), true]);
    });
  });

  it('never cross themselves, and keep every room apart from the others', () => {
    for (const { chambers } of dungeons) {
      chambers.forEach((chamber, i) =>
        chambers.slice(i + 1).forEach((other) => {
          const distance = Math.min(
            ...listSpots(chamber).flatMap(({ x, y }) =>
              listSpots(other).map((spot) => Math.max(Math.abs(spot.x - x), Math.abs(spot.y - y))),
            ),
          );

          expect(distance).toBeGreaterThanOrEqual(3);
        }),
      );
    }
  });

  it('go in every direction, sometimes straight on and sometimes around a corner', () => {
    const directions = dungeons.map(listDirections);
    const turns = directions.flatMap((row) => row.slice(1).map((direction, i) => direction !== row[i]));

    expect(new Set(directions.flat())).toEqual(new Set(['+x', '-x', '+y', '-y']));
    expect(turns).toContain(true);
    expect(turns).toContain(false);
  });

  it('have rooms of all kinds of shapes and sizes', () => {
    const chambers = dungeons.flatMap((dungeon) => dungeon.chambers);
    const isBox = ({ spots, width, depth }: Chamber) => spots.size === width * depth;

    expect(chambers.some(isBox)).toBe(true);
    expect(chambers.filter((chamber) => !isBox(chamber)).length).toBeGreaterThan(chambers.length / 3);
    expect(new Set(chambers.map(({ width, depth }) => `${width}x${depth}`)).size).toBeGreaterThan(10);
  });

  it('have chambers small enough to see all of one on a phone', () => {
    for (const { chambers } of dungeons) {
      for (const { isArena, width, depth } of chambers) {
        expect(width + depth).toBeLessThanOrEqual(isArena ? 20 : 16);
      }
    }
  });

  it('have a track along the whole edge of every chamber', () => {
    for (const { chambers, shape } of dungeons) {
      for (const chamber of chambers) {
        for (const spot of listSpots(chamber)) {
          expect(shape.tiles[spot.y][spot.x]).toBe(isOnEdge(spot, chamber) ? '=' : 'm');
        }
      }
    }
  });

  it('can be walked through once the barricades are gone, and leave no spot closed in', () => {
    for (const { shape, furniture, chambers } of dungeons) {
      const barricades = chambers.flatMap(({ barricade }) => barricade);
      const taken = getTakenSpots(
        shape.tiles,
        furniture.filter((piece) => !barricades.includes(piece)),
      );
      const steps = measureSteps(taken, { x: shape.door[0], y: shape.door[1] });

      expect(taken.flat().filter((isTaken) => !isTaken).length).toBe(
        steps.flat().filter((step) => step !== null).length,
      );
    }
  });

  it('close the way to the next chamber with a barricade', () => {
    for (const { shape, furniture, chambers } of dungeons) {
      const steps = measureSteps(getTakenSpots(shape.tiles, furniture), { x: shape.door[0], y: shape.door[1] });

      for (const chamber of chambers.slice(1)) {
        expect(steps[chamber.entrance.y][chamber.entrance.x]).toBeNull();
      }
    }
  });

  it('start robots on the floor of their chamber, away from where the player comes in', () => {
    for (const { shape, furniture, chambers } of dungeons) {
      for (const chamber of chambers.filter(({ isArena }) => !isArena)) {
        const steps = measureSteps(getTakenSpots(shape.tiles, furniture), chamber.entrance);

        expect(chamber.creatureStarts.length).toBeGreaterThan(0);

        for (const start of chamber.creatureStarts) {
          expect(isInArea(start, chamber) && !isOnEdge(start, chamber)).toBe(true);
          expect(steps[start.y][start.x]).toBeGreaterThanOrEqual(3);
        }
      }
    }
  });

  it('have more robots in a larger chamber, and never a crowd', () => {
    const chambers = dungeons.flatMap((dungeon) => dungeon.chambers.filter(({ isArena }) => !isArena));
    const bySize = chambers.toSorted((first, second) => listFloor(first).length - listFloor(second).length);
    const counts = bySize.map(({ creatureStarts }) => creatureStarts.length);

    expect(counts).toEqual(counts.toSorted((first, second) => first - second));
    expect(counts[0]).toBeLessThan(3);
    expect(counts.at(-1)).toBeGreaterThan(3);
    expect(counts.at(-1)).toBeLessThanOrEqual(4);
  });

  it('have a swirl gate at the back of the first chamber and of the arena, where it hides nobody', () => {
    for (const { shape, furniture, chambers, entryGate, exitGate, exit } of dungeons) {
      const door = { x: shape.door[0], y: shape.door[1] };
      const gates: [Placement, Point, Chamber][] = [
        [entryGate, door, chambers[0]],
        [exitGate, exit, chambers.at(-1)!],
      ];

      for (const [gate, front, chamber] of gates) {
        const [, x, y, rotation] = gate;
        const covered = [0, 1, 2].map((step) => (rotation === 0 ? { x, y: y + step } : { x: x + step, y }));

        expect(furniture).toContain(gate);
        // The gate is in the wall right behind the spot of the track in front of its middle.
        expect(front.x - covered[1].x + front.y - covered[1].y).toBe(1);
        expect(isOnEdge(front, chamber)).toBe(true);

        for (const spot of covered) {
          expect(shape.tiles[spot.y][spot.x]).toBe(',');
          expect(measureClearance(shape.tiles, spot)).toBeGreaterThanOrEqual(6);
        }
      }

      // The player comes out of the open one.
      expect(entryGate[4]).toBe(1);
      expect(exitGate[4]).toBe(0);
    }
  });

  it('leave room around the big robot', () => {
    for (const { shape, furniture, chambers } of dungeons) {
      const taken = getTakenSpots(shape.tiles, furniture);
      const [middle] = chambers.at(-1)!.creatureStarts;

      for (const { tile } of listSpotsInCircle(middle, 3)) {
        expect(taken[tile.y][tile.x]).toBe(false);
      }
    }
  });
});

describe('a warning', () => {
  it('lasts long enough to walk out of the middle of it', () => {
    const shapes = [{ spots: listSpotsInCircle({ x: 5, y: 5 }, 2), outerRing: 2 }];

    expect(getFairSeconds(shapes, 0)).toBeGreaterThanOrEqual(3 * 0.39 + REACTION_SECONDS);
  });

  it('lasts at least as long as the level asks', () => {
    expect(getFairSeconds([{ spots: [], outerRing: 0 }], 3)).toBe(3);
  });
});

describe('the scrapyard run', () => {
  it('starts at the swirl gate in the inventors yard, which the player walks through', () => {
    goToRoom(inventorsYard);
    const gate = room.furniture.find(({ type }) => type === 'swirlGate')!;

    expect(gate.state).toBe(1);
    expect(findActivityAt(gate)).toBe(SCRAPYARD_RUN);

    startActivity(SCRAPYARD_RUN, 'easy');

    expect(play.trip).toBeNull();
    expect(runUntil(() => play.trip !== null, 30)).toBe(true);
    // The spot in front of the middle of the gate.
    expect(getPlayerSpot()).toEqual({ x: gate.x + 1, y: gate.y + 1 });
  });

  it('takes the player into a map of its own, and keeps going there', () => {
    begin('medium');

    expect(room).not.toBe(inventorsYard);
    expect(SCRAPYARD_RUN.ownsRoom!(room)).toBe(true);
    expect(play.activity).toBe(SCRAPYARD_RUN);
  });

  it('has more chambers at a harder level', () => {
    const leastCounts: Record<Level, number> = { easy: 3, medium: 4, hard: 5, veryHard: 6 };

    for (const level of LEVEL_NAMES) {
      for (let tries = 0; tries < 4; tries++) {
        begin(level);
        const count = run.dungeon!.chambers.filter(({ isArena }) => !isArena).length;

        expect(count).toBeGreaterThanOrEqual(leastCounts[level]);
        expect(count).toBeLessThanOrEqual(leastCounts[level] + 1);
        stopActivity();
      }
    }
  });

  it('only wakes the robots of the chamber that the player is in', () => {
    begin('medium');
    runFor(1);

    for (const robot of run.creatures) {
      expect(robot.state === 'asleep').toBe(robot.chamber > 0);
    }
  });

  it.each(LEVEL_NAMES)('can be won at the level %s', (level) => {
    begin(level);
    const coins = getCoins();

    expect(playUntil(() => run.chamberIndex > 0, 120)).toBe(true);
    expect(getCoins()).toBeGreaterThan(coins);
  });

  it('can be won with help', () => {
    begin('veryHard', true);

    expect(playUntil(() => run.chamberIndex > 0, 120)).toBe(true);
  });

  it('keeps every robot in its chamber, on a spot of its own, also where they land and warn', () => {
    begin('veryHard');
    let checks = 0;

    for (let step = 0; step < 600; step++) {
      // The robots keep their wires crossed, so that they keep on landing.
      if (step % 3 === 0) {
        dodge();
      }

      runFor(0.1);
      const attacks = run.creatures.flatMap(({ attack }) => (attack ? [attack] : []));
      const landings = attacks.map(({ landing }) => keyOf(landing));
      const warned = attacks.flatMap(({ shapes }) =>
        shapes.flatMap(({ spots }) => spots.map(({ tile }) => keyOf(tile))),
      );
      const standing = run.creatures.filter(({ path, state }) => !path.length && state !== 'leap');

      expect(new Set(landings).size).toBe(landings.length);
      expect(new Set(warned).size).toBe(warned.length);
      expect(new Set(standing.map((robot) => keyOf(getSpot(robot)))).size).toBe(standing.length);

      for (const robot of run.creatures.filter((candidate) => !isFriendly(candidate))) {
        expect(isInArea(getSpot(robot), run.dungeon!.chambers[robot.chamber])).toBe(true);
      }

      checks += attacks.length > 1 ? 1 : 0;
    }

    // Robots also warned at the same time, or the test would prove nothing.
    expect(checks).toBeGreaterThan(0);
  });

  /** Makes a robot dizzy right where the player stands, so that a tap reaches it. */
  function putDazedCreatureAtPlayer(robot: Creature): void {
    const { x, y } = getPlayerSpot();
    Object.assign(robot, { x, y, state: 'dazed', timeLeft: 30, path: [], attack: null });
  }

  it('stuns the player after a hit, so that tapping a robot fixes nothing until that is over', () => {
    begin('hard');
    expect(runUntil(() => run.hits > 0, 60)).toBe(true);
    const robot = run.creatures.find((candidate) => candidate.chamber === 0 && canBeTapped(candidate))!;
    const repairs = robot.needsLeft;

    expect(isStunned()).toBe(true);
    putDazedCreatureAtPlayer(robot);
    tapCreature(robot.id);
    expect(robot.needsLeft).toBe(repairs);

    expect(runUntil(() => !isStunned(), 10)).toBe(true);
    putDazedCreatureAtPlayer(robot);
    tapCreature(robot.id);
    expect(robot.needsLeft).toBe(repairs - 1);
  });

  it('stuns the player longer at a harder level', () => {
    begin('easy');
    expect(runUntil(() => run.hits > 0, 60)).toBe(true);
    const easySeconds = run.stunSeconds;
    stopActivity();
    play.trip = null;

    begin('veryHard');
    expect(runUntil(() => run.hits > 0, 60)).toBe(true);

    expect(run.stunSeconds).toBeGreaterThan(easySeconds);
  });

  it('takes many taps to fix the big robot, which shows how far along that is', () => {
    begin('medium');
    const big = run.creatures.find(({ isBig }) => isBig)!;
    const shares: number[] = [];
    let taps = 0;

    expect(big.needsTotal).toBeGreaterThanOrEqual(40);

    while (big.needsLeft > 0 && taps < 100) {
      putDazedCreatureAtPlayer(big);
      tapCreature(big.id);
      shares.push(getHelpShare(big));
      taps++;
    }

    expect(taps).toBe(big.needsTotal);
    expect(shares).toEqual(shares.toSorted((first, second) => first - second));
    expect(shares.at(-1)).toBe(1);
    expect(big.marks).toBe(0);
    expect(isFriendly(big)).toBe(true);
  });

  it('turns the big robot towards the player', () => {
    begin('easy');

    for (let index = 0; index < run.dungeon!.chambers.length - 1; index++) {
      expect(playUntil(() => run.chamberIndex > index, 120)).toBe(true);
      walkIntoNextChamber();
    }

    const big = run.creatures.find(({ isBig }) => isBig)!;
    const getFacingToPlayer = () => {
      const spot = getPlayerSpot();

      return getFacing(Math.sign(spot.x - big.x), Math.sign(spot.y - big.y));
    };

    big.facing = (getFacingToPlayer() + 4) % 8;

    expect(runUntil(() => big.facing === getFacingToPlayer(), 10)).toBe(true);
  });

  it('pushes the player out of where a robot lands', () => {
    begin('easy');
    let spotWhenHit = getPlayerSpot();

    runUntil(() => {
      spotWhenHit = run.hits ? spotWhenHit : getPlayerSpot();

      return run.hits > 0;
    }, 60);
    runFor(1);

    // Another robot can land on the player right after, which also pushes them on.
    expect(run.hits).toBeGreaterThan(0);
    expect(keyOf(getPlayerSpot())).not.toBe(keyOf(spotWhenHit));
  });

  it('pushes the player out of every warning after a hit, and not into the next one', () => {
    begin('veryHard');
    let pushes = 0;

    for (let seconds = 0; seconds < 240; seconds += 0.05) {
      const hits = run.hits;
      const attacks = run.creatures.flatMap(({ attack }) => (attack ? [attack] : []));
      runFor(0.05);

      // The third hit starts the room over, which puts the player at the entrance and isn't a push. Only the warnings
      // that were there before the hit and are still to come matter: a newer one gives the player all its time.
      if (run.hits > hits && player.nextTile) {
        const coming = attacks.filter((attack) => run.creatures.some((robot) => robot.attack === attack));
        const warned = coming.flatMap(({ shapes }) =>
          shapes.flatMap(({ spots }) => spots.map(({ tile }) => keyOf(tile))),
        );

        expect(warned).not.toContain(keyOf(player.nextTile));
        pushes++;
      }
    }

    expect(pushes).toBeGreaterThan(10);
  });

  it('starts the chamber over after a few hits, but gives nothing for it', () => {
    begin('hard');
    const robotIds = run.creatures.filter(({ chamber }) => chamber === 0).map(({ id }) => id);
    let hits = 0;

    // Two robots can land on the player at the same moment, so the count can skip a number before it starts over.
    const isStartedOver = runUntil(() => {
      hits = Math.max(hits, run.hits);

      return run.creatures.every(({ id }) => !robotIds.includes(id));
    }, 120);

    expect(isStartedOver).toBe(true);
    expect(hits).toBeGreaterThan(0);
    expect(hits).toBeLessThan(HITS_TO_LOSE);
    expect(run.hits).toBe(0);
    expect(run.chamberIndex).toBe(0);
    expect(getCoins()).toBe(0);
  });

  it('opens the way to every next chamber, then to the big robot, and in the end to a new map', () => {
    begin('easy');

    for (let index = 0; index < run.dungeon!.chambers.length - 1; index++) {
      const { barricade } = run.dungeon!.chambers[index];

      expect(playUntil(() => run.chamberIndex > index, 120)).toBe(true);
      expect(room.furniture.filter(({ x, y }) => barricade.some(([, bx, by]) => bx === x && by === y))).toEqual([]);
      walkIntoNextChamber();
    }

    expect(run.creatures.filter(({ isBig, state }) => isBig && state !== 'asleep')).toHaveLength(1);
    expect(playUntil(() => run.isDone, 180)).toBe(true);
    runFor(0.1);

    const gate = findGate(run.dungeon!.exitGate);
    const getGateMarker = () => SCRAPYARD_RUN.listMarkers!().find(({ target }) => target === gate);

    expect(gate.state).toBe(1);
    expect(getGateMarker()).toMatchObject({ kind: 'source', hasArrow: false });

    // An arrow points at the gate when the player doesn't go there.
    runFor(3.5);
    expect(getGateMarker()?.hasArrow).toBe(true);

    const previousRoom = room;
    expect(SCRAPYARD_RUN.clickFurniture!(gate)).toBe(true);
    expect(getGateMarker()?.hasArrow).toBe(false);
    expect(runUntil(() => play.trip !== null, 30)).toBe(true);
    updateSparks();
    takeTrip();
    runUntil(isMapReady, 1);

    // Every frame of the game does this, also right after the player went from one map of the run to the next.
    expect(updateSparks).not.toThrow();
    expect(room).not.toBe(previousRoom);
  });

  it('keeps the gate in the arena locked until the big robot is happy', () => {
    begin('easy');
    const gate = findGate(run.dungeon!.exitGate);
    effects.length = 0;

    expect(SCRAPYARD_RUN.clickFurniture!(gate)).toBe(true);
    expect(gate.state).toBe(0);
    expect(player.path).toEqual([]);
    expect(effects.map(({ icon }) => icon)).toContain('padlock');
    expect(SCRAPYARD_RUN.listMarkers!().some(({ target }) => target === gate)).toBe(false);
  });

  it('closes the gate that the player came out of behind them', () => {
    begin('easy');
    const gate = findGate(run.dungeon!.entryGate);

    expect(gate.state).toBe(1);
    expect(keyOf(getPlayerSpot())).toBe(keyOf({ x: run.dungeon!.shape.door[0], y: run.dungeon!.shape.door[1] }));

    runFor(2);

    expect(gate.state).toBe(0);
  });

  it('keeps the robots that were fixed on the track, out of the way, where taps go through them', () => {
    begin('easy');
    expect(playUntil(() => run.chamberIndex > 0, 120)).toBe(true);
    runFor(6);

    const helpers = run.creatures.filter(({ state }) => state === 'follow');

    expect(helpers.length).toBeGreaterThan(0);
    expect(helpers.some(canBeTapped)).toBe(false);

    for (const helper of helpers.filter(({ path }) => !path.length)) {
      const { x, y } = getSpot(helper);

      expect(run.dungeon!.shape.tiles[y][x]).toBe('=');
      expect(getDistance(getSpot(helper), getPlayerSpot())).toBeGreaterThanOrEqual(2);
    }
  });

  it('lets the helpers cheer when a chamber is done', () => {
    begin('easy');
    expect(playUntil(() => run.chamberIndex > 0, 120)).toBe(true);

    expect(run.cheerUntil).toBeGreaterThan(clock.now);
  });

  it('fills the blueprint with every part that the player catches', () => {
    begin('easy');
    expect(playUntil(() => run.chamberIndex > 0, 120)).toBe(true);
    runFor(3);

    expect(run.caughtCount).toBeGreaterThan(0);
    expect(getProgress(SCRAPYARD_RUN)).toBe(run.caughtCount);
  });

  it('finishes a piece only once the robots of the chamber are happy, when the card covers nothing', () => {
    const goal = findGoal(SCRAPYARD_RUN)!;
    play.collecting.scrapyardRun = { goal: goal.id, done: getStepsPerGoal(SCRAPYARD_RUN) - 1 };
    begin('easy');
    let isFoundWhileBusy = false;

    playUntil(() => {
      isFoundWhileBusy ||= collection.found !== null && run.chamberIndex === 0;

      return run.chamberIndex > 0;
    }, 120);
    runFor(3);

    expect(isFoundWhileBusy).toBe(false);
    expect(collection.found).toMatchObject({ item: goal });
    expect(isUnlocked(goal)).toBe(true);
  });

  it('counts the parts that waited for a calm moment when the player stops', () => {
    const goal = findGoal(SCRAPYARD_RUN)!;
    play.collecting.scrapyardRun = { goal: goal.id, done: getStepsPerGoal(SCRAPYARD_RUN) - 1 };
    begin('easy');

    // Tightens one bolt of a robot, which then still has its wires crossed when the part arrives. A tap while the
    // player walks to a robot would tighten another bolt when they get there.
    const isHeld = playUntil(
      () => run.heldParts > 0,
      120,
      (robot) => robot.marks > 1 && !player.goal,
    );

    expect(isHeld).toBe(true);
    stopActivity();

    expect(isUnlocked(goal)).toBe(true);
    expect(listCollection(SCRAPYARD_RUN)).toContain(goal);
  });

  it('takes the player back to the inventors yard when they stop', () => {
    begin('medium');
    stopActivity();
    takeTrip();

    expect(room).toBe(inventorsYard);
  });

  it('stops when the player goes somewhere else', () => {
    begin('medium');
    goToRoom(clubhouse);

    expect(play.activity).toBeNull();
    expect(play.trip).toBeNull();
    expect(room).toBe(clubhouse);
  });

  it('is saved as the inventors yard, because its maps are new every time', () => {
    begin('medium');

    expect(createSaveData().currentRoom).toBe('inventorsYard');
  });
});
