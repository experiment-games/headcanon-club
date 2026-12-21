import { texts } from '../languages/texts';
import { pickRandom } from '../random';
import { playBlip, playErrorBlip } from '../sound';
import type { Character, Point, Point3D } from '../types';
import { isLeaping } from '../world/animation';
import { getPosition, isStandingStill, leapTo, placeAt, player, walkTo, wave } from '../world/characters';
import { room, sportsGrounds } from '../world/state';
import type { Activity, LitTile, Marker } from './activity';
import { countMistake } from './challenge';
import { completeTask } from './completeTask';
import { showEffect } from './effects';
import type { Level } from './level';
import { play } from './playState';

// The player races two bots to the other end of the track, and back again the next time. Every jump decides how fast
// someone is until the next one. Only the winner earns a coin. The places are shown until the next run, and then forgotten.

type JumpTiming = 'early' | 'perfect' | 'late';

/** In seconds per tile, from the jump until the next one. */
const STEP_AFTER_JUMP: Record<JumpTiming, number> = { early: 0.27, perfect: 0.165, late: 0.27 };
const FIRST_STEP = 0.21;

/** The tiles before a hurdle that are good to jump from. The ones on both sides of them are too early or too late. */
const PERFECT_TILES: Record<Level, number> = { easy: 2, medium: 1, hard: 1, veryHard: 1 };
const EXTRA_TILES_WITH_HELP = 1;

/** How far from the hurdle bots jump, in tiles. */
const BOT_JUMP_DISTANCES: Record<JumpTiming, number> = { early: 3.2, perfect: 2.2, late: 1.3 };

/** How well bots do at least, from 0 to 1, and how much better they can be. They have another form in every run. */
const LOWEST_FORM: Record<Level, number> = { easy: 0, medium: 0.3, hard: 0.6, veryHard: 0.8 };
const FORM_DIFFERENCE = 0.4;

/** The chances of a bot in the worst and in the best form. */
const PERFECT_CHANCE = { worst: 0.1, best: 0.75 };
const MISS_CHANCE = { worst: 0.3, best: 0 };

/** How long a bot stands in front of a hurdle that it was too late for. */
const MINIMUM_MISS_SECONDS = 0.5;
const EXTRA_MISS_SECONDS = 0.6;

/** How far behind a hurdle someone lands. */
const LANDING_DISTANCE = 2;

/** The colours and notes of the countdown. Everyone runs when the last one is over. */
const COUNTDOWN = [
  { colour: '#ff7a6b', note: 392 },
  { colour: '#ffc94d', note: 392 },
];
const COUNT_SECONDS = 0.6;
const GO_NOTE = 784;

/** How close to the other end of the track the player has to be to start there instead, in tiles. */
const OTHER_END_DISTANCE = 4;

/** How far ahead there is something to see while running, in tiles. */
const SIGHT_DISTANCE = 6;

const START_COLOUR = '#ffc94d';
const JUMP_COLOURS: Record<JumpTiming, string> = { early: '#ffc94d', perfect: '#3fcf6b', late: '#ffc94d' };

const PLACE_ICONS = ['first', 'second', 'third'] as const;

interface Track {
  left: number;
  right: number;
  /** The y of each lane. The player has the middle one. */
  lanes: number[];
}

const run = {
  phase: 'gathering' as 'gathering' | 'countdown' | 'running',
  /** Since the countdown started. */
  seconds: 0,
  /** The end of the track where everyone is going, or where they wait for the next run. */
  endX: 0,
  /** The hurdle that the player stands in front of, if they were too late for it. */
  missedHurdle: null as number | null,
  /** Everyone who still has to finish, and everyone who did in the order of their places. */
  racers: [] as Character[],
  finishers: [] as Character[],
};

/** What a bot is going to do at the next hurdle. */
interface BotPlan {
  hurdleX: number;
  timing: JumpTiming;
  /** How long it stands still first, if it misses the jump. */
  waitSeconds: number;
}

const botPlans = new Map<Character, BotPlan>();

/** How well each bot does in this run, from 0 to 1. */
const botForms = new Map<Character, number>();

function getTrack(): Track | null {
  const ends = sportsGrounds.furniture.filter(({ type }) => type === 'finishLine');

  if (!ends.length) {
    return null;
  }

  const columns = ends.map(({ x }) => x);
  const lanes = [...new Set(ends.map(({ y }) => y))].sort((first, second) => first - second);

  return { left: Math.min(...columns), right: Math.max(...columns), lanes };
}

function getPlayerLane({ lanes }: Track): number {
  return lanes[Math.floor(lanes.length / 2)];
}

function listBots(): Character[] {
  return sportsGrounds.characters.filter(({ role }) => role === 'runner');
}

function getDirection(runner: Character): number {
  return Math.sign(run.endX - getPosition(runner)[0]);
}

/** The next hurdle in someone's lane, and how far away it is. Nobody can turn around in the air, so that counts as landed. */
function findHurdle(runner: Character): { x: number; distance: number } | undefined {
  const direction = getDirection(runner);
  const [currentX] = getPosition(runner);
  const fromX = isLeaping(runner) ? runner.nextTile!.x : currentX;

  return sportsGrounds.furniture
    .filter(({ type, y }) => type === 'hurdle' && y === Math.round(runner.y))
    .map(({ x }) => ({ x, distance: (x - fromX) * direction }))
    .filter(({ distance }) => distance > 0)
    .sort((first, second) => first.distance - second.distance)
    .at(0);
}

/** Sends someone who has landed or just started to the next hurdle, or else to the end. */
function keepRunning(runner: Character): void {
  if (runner.nextTile || runner.path.length) {
    return;
  }

  const direction = getDirection(runner);
  const hurdle = findHurdle(runner);
  const stopX = hurdle ? hurdle.x - direction : run.endX;

  for (let { x } = runner; x !== stopX; x += direction) {
    runner.path.push({ x: x + direction, y: runner.y });
  }
}

/** Lets someone jump over a hurdle. How well that goes decides how fast they are after it. */
function jump(runner: Character, hurdleX: number, timing: JumpTiming): void {
  const landing = { x: hurdleX + getDirection(runner) * LANDING_DISTANCE, y: runner.y };
  runner.runStepDuration = STEP_AFTER_JUMP[timing];
  leapTo(runner, landing);
  showEffect(runner, timing === 'perfect' ? 'star' : 'dust');
}

function getPerfectTiles(): number {
  return PERFECT_TILES[play.level] + (play.hasHelp ? EXTRA_TILES_WITH_HELP : 0);
}

/** What a jump is like from a tile, counted from the hurdle. Null if it is too far away to jump at all. */
function getTiming(tileCount: number): JumpTiming | null {
  if (tileCount <= 1) {
    return 'late';
  }

  if (tileCount <= 1 + getPerfectTiles()) {
    return 'perfect';
  }

  return tileCount === 2 + getPerfectTiles() ? 'early' : null;
}

function getChance({ worst, best }: { worst: number; best: number }, form: number): number {
  return worst + (best - worst) * form;
}

function createPlan(bot: Character, hurdleX: number): BotPlan {
  const form = botForms.get(bot) ?? 0.5;
  const luck = Math.random();
  const isPerfect = luck < getChance(PERFECT_CHANCE, form);
  const isMiss = luck > 1 - getChance(MISS_CHANCE, form);

  if (isMiss) {
    return { hurdleX, timing: 'late', waitSeconds: MINIMUM_MISS_SECONDS + Math.random() * EXTRA_MISS_SECONDS };
  }

  return { hurdleX, timing: isPerfect ? 'perfect' : pickRandom(['early', 'late'] as const), waitSeconds: 0 };
}

function getPlan(bot: Character, hurdleX: number): BotPlan {
  const currentPlan = botPlans.get(bot);

  if (currentPlan?.hurdleX === hurdleX) {
    return currentPlan;
  }

  const plan = createPlan(bot, hurdleX);
  botPlans.set(bot, plan);

  return plan;
}

function updateBotJump(bot: Character, seconds: number): void {
  const hurdle = findHurdle(bot);

  if (!hurdle || isLeaping(bot)) {
    return;
  }

  const plan = getPlan(bot, hurdle.x);

  if (plan.waitSeconds > 0) {
    plan.waitSeconds -= isStandingStill(bot) ? seconds : 0;
  } else if (hurdle.distance <= BOT_JUMP_DISTANCES[plan.timing]) {
    jump(bot, hurdle.x, plan.timing);
  }
}

/** Runs to where everyone is going, also after the player has finished or stopped. */
function updateBot(bot: Character, seconds: number): void {
  if (!bot.nextTile && bot.x === run.endX) {
    bot.runStepDuration = null;
    bot.facing = run.endX === getTrack()?.left ? 0 : 4;
    botPlans.delete(bot);
  } else {
    bot.runStepDuration ??= FIRST_STEP;
    keepRunning(bot);
    updateBotJump(bot, seconds);
  }
}

/** Everyone starts at the same moment, towards the other end. */
function go(track: Track): void {
  run.phase = 'running';
  run.endX = run.endX === track.left ? track.right : track.left;
  run.racers = [player, ...listBots()];
  run.racers.forEach((racer) => {
    racer.runStepDuration = FIRST_STEP;
  });
  listBots().forEach((bot) =>
    botForms.set(bot, Math.min(1, LOWEST_FORM[play.level] + Math.random() * FORM_DIFFERENCE)),
  );
  playBlip(GO_NOTE, 0.25);
}

/** Puts the bots in their lanes at the end where everyone is going. */
function placeBotsAtEnd(track: Track): void {
  const botLanes = track.lanes.filter((lane) => lane !== getPlayerLane(track));
  listBots().forEach((bot, i) => placeAt(bot, { x: run.endX, y: botLanes[i] }));
}

/** Lets a player who went to the other end between two runs start there, such as with the teleporter. The bots come along. */
function followPlayer(track: Track): void {
  const otherEnd = run.endX === track.left ? track.right : track.left;

  if (Math.abs(player.x - otherEnd) <= OTHER_END_DISTANCE) {
    run.endX = otherEnd;
    forgetPlaces();
    placeBotsAtEnd(track);
    listBots().forEach((bot) => showEffect(bot, 'star'));
  }
}

function updateCountdown(seconds: number): void {
  const track = getTrack();
  const isEveryoneReady = [player, ...listBots()].every((runner) => isStandingStill(runner) && runner.x === run.endX);

  // Bots who are still at the other end come running first.
  if (!track || !isEveryoneReady) {
    return;
  }

  const previousCount = Math.ceil(run.seconds / COUNT_SECONDS);
  run.seconds += seconds;
  const count = Math.ceil(run.seconds / COUNT_SECONDS);
  player.facing = run.endX === track.left ? 0 : 4;

  if (count > COUNTDOWN.length) {
    go(track);
  } else if (count > previousCount) {
    playBlip(COUNTDOWN[count - 1].note, 0.12);
  }
}

/** Gives a place to everyone who has just arrived. */
function updatePlaces(): void {
  const arrivals = run.racers.filter((racer) => !racer.nextTile && racer.x === run.endX);

  for (const racer of arrivals) {
    run.finishers.push(racer);
    wave(racer);
  }

  run.racers = run.racers.filter((racer) => !arrivals.includes(racer));
}

function forgetPlaces(): void {
  run.racers = [];
  run.finishers = [];
}

/** Only a win is a finished task. */
function finish(): void {
  const hasWon = run.finishers[0] === player;
  run.phase = 'gathering';
  player.runStepDuration = null;
  run.finishers.forEach(wave);

  if (hasWon) {
    completeTask();
  } else {
    countMistake();
  }
}

function updatePlayer(): void {
  keepRunning(player);

  if (!isStandingStill(player)) {
    return;
  }

  if (player.x === run.endX) {
    finish();

    return;
  }

  const hurdleX = findHurdle(player)?.x ?? null;

  if (run.missedHurdle !== hurdleX) {
    run.missedHurdle = hurdleX;
    countMistake();
    playErrorBlip();
  }
}

function isStartTile({ x, y }: Point): boolean {
  const track = getTrack();

  return run.phase === 'gathering' && track !== null && x === run.endX && y === getPlayerLane(track);
}

function lineUp(): void {
  if (play.activity === HURDLES && isStartTile(player)) {
    Object.assign(run, { phase: 'countdown', seconds: 0, missedHurdle: null });
    forgetPlaces();
  }
}

function getCountdownColour(): string {
  const count = Math.max(1, Math.ceil(run.seconds / COUNT_SECONDS));

  return COUNTDOWN[Math.min(count, COUNTDOWN.length) - 1].colour;
}

function listLitTiles(): LitTile[] {
  const track = getTrack();

  if (!track) {
    return [];
  }

  const playerLane = getPlayerLane(track);

  if (run.phase === 'gathering') {
    return [{ tile: { x: run.endX, y: playerLane }, colour: START_COLOUR }];
  }

  if (run.phase === 'countdown') {
    return track.lanes.map((y) => ({ tile: { x: run.endX, y }, colour: getCountdownColour() }));
  }

  const hurdle = findHurdle(player);

  if (!hurdle) {
    return [];
  }

  // The last tile on each side of the perfect ones is too early or too late.
  return Array.from({ length: getPerfectTiles() + 2 }, (_value, i) => ({
    tile: { x: hurdle.x - getDirection(player) * (i + 1), y: playerLane },
    colour: JUMP_COLOURS[getTiming(i + 1) ?? 'early'],
  }));
}

/** The start, or the player with the track ahead, so that the next hurdle is never a surprise. */
function listSights(): Point3D[] {
  const track = getTrack();

  if (!track) {
    return [];
  }

  const y = getPlayerLane(track) + 0.5;

  if (run.phase === 'gathering') {
    return [{ x: run.endX + 0.5, y, z: 0 }];
  }

  // During the countdown, everyone is still at the end where they arrived.
  const isGoingRight = run.endX === (run.phase === 'countdown' ? track.left : track.right);
  const x = getPosition(player)[0] + 0.5;

  return [
    { x, y, z: 0 },
    { x: x + (isGoingRight ? SIGHT_DISTANCE : -SIGHT_DISTANCE), y, z: 0 },
  ];
}

/** Shows the places of the last run above everyone who finished. */
function listMarkers(): Marker[] {
  return run.finishers.map((finisher, i) => ({ target: finisher, icon: PLACE_ICONS[i], kind: 'result' }));
}

/** The middle of a tile is half a tile from its edges, so a distance is rounded to find the tile that someone is on. */
function jumpWithPlayer(): void {
  const hurdle = findHurdle(player);
  const timing = hurdle && getTiming(Math.round(hurdle.distance));

  if (hurdle && timing && !isLeaping(player)) {
    jump(player, hurdle.x, timing);
    playBlip(timing === 'perfect' ? 988 : 330, 0.1);
    run.missedHurdle = null;
  }
}

export const HURDLES: Activity = {
  id: 'hurdles',
  name: texts.activities.hurdles.name,
  icon: 'shoe',
  group: 'sport',
  hint: texts.activities.hurdles.hint,
  countIcon: 'shoe',
  countLabel: texts.activities.hurdles.countLabel,
  coinsPerLevel: { easy: 1, medium: 1, hard: 2, veryHard: 2 },
  home: sportsGrounds,

  /** The run starts at the nearest end. Bots who are not there yet come running. */
  start() {
    const track = getTrack();

    if (!track) {
      return;
    }

    const isLeftNearest = player.x - track.left < track.right - player.x;
    Object.assign(run, { phase: 'gathering', endX: isLeftNearest ? track.left : track.right });
    botPlans.clear();

    for (const bot of listBots()) {
      bot.path = [];
    }
  },

  /** The bots still run to the end, because their place is at one of the ends. */
  stop() {
    run.phase = 'gathering';
    player.runStepDuration = null;
    player.path = [];
    forgetPlaces();
  },

  /** Puts the bots back at the side of the door, so that they are ready for the next time that the player wants to race. */
  clear() {
    const track = getTrack();

    if (track) {
      run.endX = track.left;
      placeBotsAtEnd(track);
    }
  },

  update(seconds) {
    if (room !== sportsGrounds) {
      return;
    }

    listBots().forEach((bot) => updateBot(bot, seconds));

    if (play.activity !== HURDLES) {
      return;
    }

    if (run.phase === 'countdown') {
      updateCountdown(seconds);

      return;
    }

    updatePlaces();
    const track = getTrack();

    if (run.phase === 'running') {
      updatePlayer();
    } else if (track) {
      followPlayer(track);
    }
  },

  clickAnywhere() {
    if (run.phase === 'running') {
      jumpWithPlayer();
    }

    return run.phase !== 'gathering';
  },

  clickTile(tile) {
    return isStartTile(tile) && walkTo(player, tile.x, tile.y, { onArrive: lineUp });
  },

  listLitTiles,
  listMarkers,
  listSights,
};
