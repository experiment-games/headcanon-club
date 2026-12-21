import type { IconName } from '../drawing/icons';
import { texts } from '../languages/texts';
import { pickRandom } from '../random';
import { playBlip, playSlide } from '../sound';
import { digging, HOLE_DISTANCE, removeHoles, updateDigging } from '../treasure/digging';
import { createTreasureMap, listTilesAround, type TreasureMap } from '../treasure/treasureMap';
import type { Point } from '../types';
import { findNextTreasure, type Item, pickUp } from '../unlocks';
import { player } from '../world/characters';
import { clock, pirateCove, room } from '../world/state';
import type { Activity } from './activity';
import { countMistake, getCurrentEase } from './challenge';
import { completeTask } from './completeTask';
import { showEffect } from './effects';
import { type EaseRange, pickByEase } from './level';
import { play } from './playState';

// The player gets a picture of a spot, finds out in which place it is, and looks for it there. Close to it, the shovel starts to wiggle. Every map shows what is
// buried there, so it is never a gamble: something to place or to wear that they don't have yet, or else only the coin.

/** How far from the spot a hole can be, and from where the shovel wiggles, in tiles. */
const DIG_REACH: EaseRange = { veryHard: 1, hard: 1, medium: 1.5, easy: 2.4 };
const WIGGLE_REACH: EaseRange = { veryHard: 1.6, hard: 2.5, medium: 4.5, easy: 7 };

/** How often the shovel moves at the edge of that and at the spot itself, per second. */
const SLOWEST_WIGGLE = 2;
const FASTEST_WIGGLE = 11;

/** How long the treasure is there before the next map, how long it takes to come out of the ground, and how high. */
const TREASURE_SECONDS = 4;
const RISE_SECONDS = 0.7;
const RISE_HEIGHT = 11;

/** With help, light lies on the ground around the spot, but the spot isn't in the middle of it. */
const HELP_REACH = 3.2;
const HELP_OFFSET = 2;
const HELP_COLOUR = '#ffc94d';

/** What someone digs up who isn't looking for anything. It is only for fun, and nobody keeps it. */
const ODD_THINGS: IconName[] = ['shoe', 'toy', 'spoon', 'bell', 'feather', 'cake'];
const ODD_CHANCE = 0.4;

export const hunt = {
  map: null as TreasureMap | null,
  /** The furniture or clothing at the spot of the map. Null if the player has all of it. */
  prize: null as Item | null,
  /** The hole with the treasure, until the next map. */
  found: null as (Point & { at: number; prize: Item | null }) | null,
};

let helpMiddle: Point = { x: 0, y: 0 };

/** The last maps, so that the next ones lead somewhere else. */
const lastMaps: TreasureMap[] = [];
const REMEMBERED_MAPS = 10;

function getOffset(): number {
  return Math.round((Math.random() * 2 - 1) * HELP_OFFSET);
}

function takeNextMap(): void {
  const map = createTreasureMap(play.level, player, lastMaps);
  Object.assign(hunt, { map, prize: findNextTreasure(), found: null });

  if (map) {
    helpMiddle = { x: map.spot.x + getOffset(), y: map.spot.y + getOffset() };
    lastMaps.push(map);
    lastMaps.splice(0, lastMaps.length - REMEMBERED_MAPS);
  }
}

/** How far a tile of the current place is from the treasure. It is infinite in any other place. */
function getDistance({ room: place, spot }: TreasureMap, { x, y }: Point): number {
  return place === room ? Math.hypot(x - spot.x, y - spot.y) : Infinity;
}

/** Whether the map tells which place it is of, instead of letting the player find out. */
export function isPlaceShown(): boolean {
  return play.level === 'easy' || play.hasHelp;
}

/** Shakes the shovel close to the spot: faster and faster. */
function isShovelTilted(): boolean {
  const reach = pickByEase(WIGGLE_REACH, getCurrentEase());
  const distance = hunt.map && !hunt.found && !digging.current ? getDistance(hunt.map, player) : Infinity;

  if (distance > reach) {
    return false;
  }

  const speed = SLOWEST_WIGGLE + (FASTEST_WIGGLE - SLOWEST_WIGGLE) * (1 - distance / reach);

  return Math.floor(clock.now * speed) % 2 === 1;
}

function digForFun(): void {
  const isOdd = Math.random() < ODD_CHANCE;
  showEffect(player, isOdd ? pickRandom(ODD_THINGS) : 'puff');
  playBlip(isOdd ? 660 : 160, 0.08);
}

function digForTreasure(hole: Point): void {
  const { map, prize, found } = hunt;

  if (!map || found) {
    digForFun();

    return;
  }

  if (getDistance(map, hole) > pickByEase(DIG_REACH, getCurrentEase())) {
    showEffect(player, 'puff');
    playBlip(160, 0.1);
    countMistake();

    return;
  }

  if (prize) {
    pickUp(prize);
  }

  hunt.found = { ...hole, at: clock.now, prize };
  playSlide(330, 990, 0.5);
  completeTask();
}

export const TREASURE_MAPS: Activity = {
  id: 'treasureMaps',
  name: texts.activities.treasureMaps.name,
  icon: 'treasureMap',
  group: 'game',
  hint: texts.activities.treasureMaps.hint,
  countIcon: 'chest',
  countLabel: texts.activities.treasureMaps.countLabel,
  home: pirateCove,
  isEverywhere: true,
  start: takeNextMap,

  stop() {
    Object.assign(hunt, { map: null, prize: null, found: null });

    if (player.heldProp === 'shovel' || player.heldProp === 'shovelTilted') {
      player.heldProp = null;
    }
  },

  clear() {
    removeHoles();

    // The treasure stays behind in its hole, and the player has it already.
    if (hunt.found) {
      takeNextMap();
    }
  },

  /** Digging is always possible with a shovel, also without a map. */
  update() {
    const hole = updateDigging();
    const isHunting = play.activity === TREASURE_MAPS;

    if (hole) {
      (isHunting ? digForTreasure : digForFun)(hole);
    }

    if (!isHunting) {
      return;
    }

    player.heldProp = isShovelTilted() ? 'shovelTilted' : 'shovel';

    if (hunt.found && clock.now - hunt.found.at > TREASURE_SECONDS) {
      takeNextMap();
    }
  },

  listLitTiles() {
    return hunt.map?.room === room && play.hasHelp && !hunt.found
      ? listTilesAround(helpMiddle, HELP_REACH).map((tile) => ({ tile, colour: HELP_COLOUR }))
      : [];
  },

  listFlyingProps() {
    if (!hunt.found) {
      return [];
    }

    const { x, y, at } = hunt.found;
    const rise = Math.min(1, (clock.now - at) / RISE_SECONDS);

    return [{ prop: 'chest', x: x + 0.5 + HOLE_DISTANCE, y: y + 0.5 + HOLE_DISTANCE, z: rise * RISE_HEIGHT }];
  },
};
