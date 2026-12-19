import { beforeEach, describe, expect, it } from 'vitest';
import { isHidden } from '../treasure/treasureMap';
import type { Character, Furniture } from '../types';
import { getCoins, restoreWallet } from '../unlocks';
import { player, walkTo } from '../world/characters';
import { furnishPublicRooms } from '../world/publicRooms';
import { findPlace, isReachable } from '../world/findPlace';
import { goToRoom } from '../world/rooms';
import { getGround, isInsideShape, isWater } from '../world/roomShapes';
import { grounds, pirateCove, room } from '../world/state';
import { getDoneCount, play, restorePlay } from './playState';
import { findActivityAt, startActivity, stopActivity } from './runActivity';
import { runFor, runUntil } from './simulate';
import { TURTLE_BEACH } from './turtleBeach';

const listTurtles = (): Character[] => room.characters.filter(({ animal }) => animal?.species === 'turtle');
const listReadyNests = () =>
  TURTLE_BEACH.listMarkers!()
    .filter(({ icon }) => icon === 'egg')
    .map(({ target }) => target as Furniture);
const findBigTurtle = () => room.furniture.find(({ type }) => type === 'bigTurtle')!;

function openNest(): Furniture {
  expect(runUntil(() => listReadyNests().length > 0)).toBe(true);
  const [nest] = listReadyNests();
  expect(TURTLE_BEACH.clickFurniture!(nest)).toBe(true);
  expect(runUntil(() => nest.state === 1)).toBe(true);

  return nest;
}

function leadToSea(): void {
  const doneCount = getDoneCount(TURTLE_BEACH);
  TURTLE_BEACH.clickFurniture!(findBigTurtle());
  expect(runUntil(() => getDoneCount(TURTLE_BEACH) > doneCount)).toBe(true);
}

beforeEach(() => {
  goToRoom(grounds);
  stopActivity();
  restorePlay(undefined);
  restoreWallet();
  furnishPublicRooms();
  goToRoom(pirateCove);
});

describe('the turtle beach', () => {
  it('starts at the big turtle, with eggs that wait as long as needed', () => {
    expect(findActivityAt(findBigTurtle())).toBe(TURTLE_BEACH);
    startActivity(TURTLE_BEACH);
    runUntil(() => listReadyNests().length > 0);
    const nests = listReadyNests();
    runFor(120);

    expect(listReadyNests()).toEqual(nests);
    expect(listTurtles()).toEqual([]);
  });

  it('lets a turtle follow the player wherever they go, and nowhere else', () => {
    startActivity(TURTLE_BEACH);
    const nest = openNest();
    const [turtle] = listTurtles();
    expect(nest.state).toBe(1);
    runFor(20);
    expect(Math.hypot(turtle.x - player.x, turtle.y - player.y)).toBeLessThan(3);

    const places = ['treasureChest', 'campfire'].map((type) => {
      const piece = room.furniture.find((furniture) => furniture.type === type)!;

      return findPlace((tile) => Math.hypot(tile.x - piece.x, tile.y - piece.y) < 4 && isReachable(tile));
    });

    for (const { x, y } of places) {
      walkTo(player, x, y);
      runFor(15);
      expect(Math.hypot(turtle.x - x, turtle.y - y)).toBeLessThan(3);
    }

    expect(getDoneCount(TURTLE_BEACH)).toBe(0);
  });

  it('earns a coin for every turtle that gets to the sea, which then swims away', () => {
    startActivity(TURTLE_BEACH);

    for (let i = 0; i < 12; i++) {
      const nest = openNest();
      leadToSea();
      expect(nest.state).toBe(0);
    }

    expect(getCoins()).toBeGreaterThanOrEqual(12);
    expect(getDoneCount(TURTLE_BEACH)).toBe(getCoins());
    readyToLeave();
  });

  it('can lead several turtles at once', () => {
    startActivity(TURTLE_BEACH);
    play.doneThisTime = 1000;
    openNest();
    openNest();
    openNest();
    expect(listTurtles().length).toBeGreaterThanOrEqual(2);
    TURTLE_BEACH.clickFurniture!(findBigTurtle());
    expect(runUntil(() => getDoneCount(TURTLE_BEACH) === 3)).toBe(true);
  });

  it('never leaves a turtle alone on the beach', () => {
    startActivity(TURTLE_BEACH);
    openNest();
    stopActivity();

    expect(runUntil(() => listTurtles().length === 0)).toBe(true);
    expect(getCoins()).toBe(0);
    expect(room.furniture.filter(({ type }) => type === 'turtleNest').every(({ state }) => state === 0)).toBe(true);
  });

  it('has no nest behind something that hides it', () => {
    const nests = room.furniture.filter(({ type }) => type === 'turtleNest');

    expect(nests.length).toBeGreaterThan(3);
    expect(nests.filter(isHidden)).toEqual([]);
  });

  it('has every nest opened from behind, so that the player does not hide who comes out', () => {
    startActivity(TURTLE_BEACH);
    play.doneThisTime = 1000;

    for (const nest of room.furniture.filter(({ type }) => type === 'turtleNest')) {
      expect(runUntil(() => listReadyNests().includes(nest))).toBe(true);
      TURTLE_BEACH.clickFurniture!(nest);
      expect(runUntil(() => nest.state === 1)).toBe(true);
      expect(player).toMatchObject({ x: nest.x, y: nest.y - 1 });
    }
  });

  it('opens no nest for who walks away from it', () => {
    startActivity(TURTLE_BEACH);
    runUntil(() => listReadyNests().length > 0);
    TURTLE_BEACH.clickFurniture!(listReadyNests()[0]);
    runUntil(() => player.gesture === 'dig');
    walkTo(player, 20, 10);
    runFor(5);

    expect([listTurtles().length, player.heldProp]).toEqual([0, null]);
  });

  it('takes nothing along to another place', () => {
    startActivity(TURTLE_BEACH);
    openNest();
    goToRoom(grounds);

    expect(pirateCove.characters.some(({ animal }) => animal)).toBe(false);
    expect(pirateCove.furniture.filter(({ type }) => type === 'turtleNest').every(({ state }) => state === 0)).toBe(
      true,
    );
  });

  it('only lets turtles into the water', () => {
    startActivity(TURTLE_BEACH);
    openNest();
    const [turtle] = listTurtles();
    const isInSea = () => isWater(getGround(room.shape, turtle.x, turtle.y));
    TURTLE_BEACH.clickFurniture!(findBigTurtle());

    expect(runUntil(isInSea)).toBe(true);
    expect(isInsideShape(room.shape, player.x, player.y)).toBe(true);
  });
});

/** Everyone who is still swimming gets out of sight in the end. */
function readyToLeave(): void {
  stopActivity();
  expect(runUntil(() => listTurtles().length === 0)).toBe(true);
}
