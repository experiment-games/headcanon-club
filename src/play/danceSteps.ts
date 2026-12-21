import { DANCE_COLOURS } from '../drawing/palette';
import { CATALOGUE } from '../furniture/catalogue';
import { texts } from '../languages/texts';
import { pickRandom } from '../random';
import { playBlip, playErrorBlip } from '../sound';
import type { Point, Point3D } from '../types';
import { player, walkTo } from '../world/characters';
import { clubhouse, room } from '../world/state';
import type { Activity, LitTile } from './activity';
import { countMistake } from './challenge';
import { completeTask } from './completeTask';
import type { Level } from './level';
import { isNewTo, play } from './playState';

/** How many steps the first dance and the longest ones have. */
const LENGTHS: Record<Level, { first: number; longest: number }> = {
  easy: { first: 2, longest: 4 },
  medium: { first: 3, longest: 6 },
  hard: { first: 4, longest: 8 },
  veryHard: { first: 5, longest: 10 },
};

/** The steps get longer after this many dances. */
const DANCES_PER_EXTRA_STEP = 2;

const REST_SECONDS = 1.6;

/** How long each step is shown, including the dark before the next one. */
const SHOW_SECONDS = 0.7;
const LIT_SECONDS = 0.5;

/** How long the player can think before the next step starts to blink. There is no limit after that. */
const HINT_SECONDS = 6;
const HINT_SECONDS_WITH_HELP = 2;
const BLINKS_PER_SECOND = 2;

/** Notes that sound good in any order. */
const NOTES = [262, 294, 330, 392, 440, 523, 587, 659, 784];

/** First the steps are shown, and then the player follows them. */
const dance = {
  phase: 'resting' as 'resting' | 'showing' | 'following',
  /** Since the phase started, or since the last step while following. */
  seconds: 0,
  steps: [] as Point[],
  /** How many steps were shown, or followed. */
  stepCount: 0,
};

function isSameTile(first: Point | undefined, second: Point): boolean {
  return first?.x === second.x && first.y === second.y;
}

function listDanceTiles(): Point[] {
  return room.furniture.filter(({ type }) => CATALOGUE[type].isDanceFloor).map(({ x, y }) => ({ x, y }));
}

function playNote(tile: Point): void {
  const index = listDanceTiles().findIndex((danceTile) => isSameTile(danceTile, tile));
  playBlip(NOTES[index % NOTES.length], 0.22);
}

function enterPhase(phase: typeof dance.phase, seconds = 0): void {
  Object.assign(dance, { phase, seconds, stepCount: 0 });
}

function createSteps(): Point[] {
  const tiles = listDanceTiles();
  const { first, longest } = LENGTHS[play.level];
  const length = Math.min(longest, first + Math.floor(play.doneThisTime / DANCES_PER_EXTRA_STEP));
  const steps: Point[] = [];

  for (let i = 0; i < length; i++) {
    steps.push(pickRandom(tiles.filter((tile) => !isSameTile(steps.at(-1), tile))));
  }

  return steps;
}

function start(): void {
  enterPhase('resting');

  // Anyone on the dance floor finds something else to do.
  for (const character of room.characters) {
    if (!character.isPlayer && listDanceTiles().some((tile) => isSameTile(tile, character))) {
      character.gesture = null;
      character.thinkDelay = 0;
    }
  }
}

function stepOn(tile: Point): void {
  if (play.activity !== DANCE_STEPS || dance.phase !== 'following') {
    return;
  }

  if (!isSameTile(dance.steps[dance.stepCount], tile)) {
    playErrorBlip();
    countMistake();
    enterPhase('showing', -REST_SECONDS / 2);

    return;
  }

  playNote(tile);
  dance.stepCount++;
  dance.seconds = 0;

  if (dance.stepCount === dance.steps.length) {
    enterPhase('resting');
    player.gesture = 'dance';
    completeTask();
  }
}

function updateShowing(): void {
  const shownCount = Math.floor(dance.seconds / SHOW_SECONDS) + 1;

  if (shownCount > dance.steps.length) {
    enterPhase('following');
  } else if (shownCount > dance.stepCount) {
    dance.stepCount = shownCount;
    playNote(dance.steps[shownCount - 1]);
  }
}

/** The tile that is lit right now, if any. */
function getLitTile(): Point | undefined {
  const { phase, seconds, steps, stepCount } = dance;

  if (phase === 'showing' && seconds >= 0 && seconds % SHOW_SECONDS < LIT_SECONDS) {
    return steps[stepCount - 1];
  }

  if (phase !== 'following') {
    return undefined;
  }

  const hintSeconds = play.hasHelp || isNewTo(DANCE_STEPS) ? HINT_SECONDS_WITH_HELP : HINT_SECONDS;

  if (seconds > hintSeconds) {
    return Math.floor(seconds * BLINKS_PER_SECOND) % 2 ? steps[stepCount] : undefined;
  }

  return stepCount && seconds < LIT_SECONDS ? steps[stepCount - 1] : undefined;
}

function listLitTiles(): LitTile[] {
  const litTile = getLitTile();

  return listDanceTiles().map((tile, i) => ({
    tile,
    colour: isSameTile(litTile, tile) ? DANCE_COLOURS[i % DANCE_COLOURS.length] : null,
  }));
}

/** The whole dance floor, because every tile can light up. */
function listSights(): Point3D[] {
  return listDanceTiles().flatMap(({ x, y }) => [
    { x, y, z: 0 },
    { x: x + 1, y, z: 0 },
    { x, y: y + 1, z: 0 },
    { x: x + 1, y: y + 1, z: 0 },
  ]);
}

export const DANCE_STEPS: Activity = {
  id: 'danceSteps',
  name: texts.activities.danceSteps.name,
  icon: 'note',
  group: 'sport',
  hint: texts.activities.danceSteps.hint,
  countIcon: 'note',
  countLabel: texts.activities.danceSteps.countLabel,
  home: clubhouse,
  needsDanceFloor: true,
  start,
  stop: () => enterPhase('resting'),
  update(seconds) {
    if (play.activity !== DANCE_STEPS) {
      return;
    }

    dance.seconds += seconds;

    if (dance.phase === 'resting' && dance.seconds > REST_SECONDS) {
      dance.steps = createSteps();
      enterPhase('showing');
    }

    if (dance.phase === 'showing') {
      updateShowing();
    }
  },
  clickTile(tile) {
    if (dance.phase !== 'following' || !listDanceTiles().some((danceTile) => isSameTile(danceTile, tile))) {
      return false;
    }

    return walkTo(player, tile.x, tile.y, { onArrive: () => stepOn(tile) });
  },
  listLitTiles,
  listSights,
};
