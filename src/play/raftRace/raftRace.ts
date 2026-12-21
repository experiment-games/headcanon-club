import { CATALOGUE } from '../../furniture/catalogue';
import { getCoveredTiles } from '../../furniture/geometry';
import { texts } from '../../languages/texts';
import { getDarkness } from '../../rendering/sky';
import { playBlip, playErrorBlip } from '../../sound';
import type { Furniture, Point } from '../../types';
import { coveGuests, placeAt, player, stepInto, walkTo } from '../../world/characters';
import { clock, pirateCove, room } from '../../world/state';
import type { Activity, CloseUp } from '../activity';
import { countMistake, getCurrentEase } from '../challenge';
import { completeTask } from '../completeTask';
import { play } from '../playState';
import { drawRace } from './drawRace';
import { FOCUS, PICTURE } from './paint';
import { createRace, isOver, type Race, startRace, steerTo, updateRace } from './race';

// The player steps onto a raft at the beach, and races two guests between the rocks. Only the winner earns a coin.

const RAFT_TYPE = 'raft';
const PLACE_COLOUR = '#ffc94d';
const WATER_FACING = 2;
const RIVAL_COUNT = 2;

/** How far the keys steer, in pixels per second. */
const KEY_SPEED = 150;

/** How long the places stay at least, so that nobody skips them by accident. */
const SHORTEST_RESULT_SECONDS = 1;

const COUNT_NOTE = 392;
const GO_NOTE = 784;

/** Null until the player is on the raft. */
let race: Race | null = null;

function listRafts(): Furniture[] {
  return room.furniture.filter(({ type }) => type === RAFT_TYPE);
}

/** The tile on the beach where people step onto a raft. */
function getStand({ type, x, y, rotation }: Furniture): Point {
  const definition = CATALOGUE[type];

  return getCoveredTiles(definition, x, y, rotation, [definition.useTile!])[0];
}

function isSameTile(first: Point, second: Point): boolean {
  return first.x === second.x && first.y === second.y;
}

function nextRace(): void {
  race = createRace(getCurrentEase());
}

function goToRaft(raft: Furniture | undefined): void {
  if (!raft || race) {
    return;
  }

  const stand = getStand(raft);

  walkTo(player, stand.x, stand.y, {
    onArrive() {
      if (play.activity === RAFT_RACE && isSameTile(player, stand)) {
        stepInto(player, raft, nextRace);
      }
    },
  });
}

/** Does something with the race, if the player is in it. */
function withRace(act: (currentRace: Race) => void): void {
  if (race) {
    act(race);
  }
}

const CLOSE_UP: CloseUp = {
  picture: PICTURE,
  focus: FOCUS,
  keySpeed: KEY_SPEED,
  draw(context, view) {
    const racers = [player, ...coveGuests.slice(-RIVAL_COUNT)].map(({ look }) => look!);
    const setting = { view, racers, darkness: getDarkness(clock.hour), hasHelp: play.hasHelp, now: clock.now };
    withRace((currentRace) => drawRace(context, currentRace, setting));
  },
  pointAt: ({ x }) => withRace((currentRace) => steerTo(currentRace, x)),
  moveBy: ({ x }) => withRace((currentRace) => steerTo(currentRace, currentRace.rafts[0].target + x)),
  press() {
    if (race?.phase === 'finished' && race.seconds > SHORTEST_RESULT_SECONDS) {
      nextRace();
    } else {
      withRace(startRace);
    }
  },
  isWaiting: () => race?.phase === 'waiting',
};

export const RAFT_RACE: Activity = {
  id: 'raftRace',
  name: texts.activities.raftRace.name,
  icon: 'raft',
  group: 'sport',
  hint: texts.activities.raftRace.hint,
  countIcon: 'raft',
  countLabel: texts.activities.raftRace.countLabel,
  coinsPerLevel: { easy: 1, medium: 1, hard: 2, veryHard: 3 },
  home: pirateCove,
  startsAt: RAFT_TYPE,
  start: () => goToRaft(listRafts()[0]),

  /** Takes the player back to the beach, because nobody can walk away from a raft. */
  stop() {
    race = null;
    const raft = listRafts().find((candidate) => isSameTile(candidate, player));

    if (raft) {
      placeAt(player, getStand(raft), WATER_FACING);
    }
  },

  update(seconds) {
    if (!race) {
      return;
    }

    for (const event of updateRace(race, seconds)) {
      if (event === 'won') {
        completeTask();
      } else if (event === 'lost') {
        countMistake();
      } else if (event === 'bumped') {
        countMistake();
        playErrorBlip();
      } else if (event === 'current') {
        playBlip(880, 0.1);
      } else {
        playBlip(event === 'go' ? GO_NOTE : COUNT_NOTE, event === 'go' ? 0.25 : 0.12);
      }
    }

    if (isOver(race)) {
      nextRace();
    }
  },

  clickTile(tile) {
    const raft = listRafts().find((candidate) => isSameTile(getStand(candidate), tile));
    goToRaft(raft);

    return raft !== undefined;
  },

  clickFurniture(furniture) {
    const isRaft = furniture.type === RAFT_TYPE;

    if (isRaft) {
      goToRaft(furniture);
    }

    return isRaft;
  },

  listLitTiles: () => (race ? [] : listRafts().map((raft) => ({ tile: getStand(raft), colour: PLACE_COLOUR }))),
  getCloseUp: () => (race ? CLOSE_UP : null),
};
