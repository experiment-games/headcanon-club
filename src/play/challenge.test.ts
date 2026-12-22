import { beforeEach, describe, expect, it } from 'vitest';
import { getCoins, restoreWallet } from '../unlocks';
import { goToRoom } from '../world/rooms';
import { clubhouse } from '../world/state';
import type { Activity } from './activity';
import { ACTIVITIES } from './activityList';
import { BASKETBALL } from './basketball';
import { countMistake, getBest, getCurrentEase, isChallenge, toggleHelp } from './challenge';
import { completeTask } from './completeTask';
import { DANCE_STEPS } from './danceSteps';
import { HURDLES } from './hurdles';
import { GARDEN } from './garden';
import { getEase, type Level, LEVEL_NAMES, MAXIMUM_EASE, MINIMUM_EASE } from './level';
import { createPlaySave, play, restorePlay } from './playState';
import { startActivity, stopActivity } from './runActivity';

function begin(activity: Activity, level: Level = 'medium'): void {
  goToRoom(activity.home);
  startActivity(activity, level);
}

function repeat(count: number, act: () => void): void {
  for (let i = 0; i < count; i++) {
    act();
  }
}

beforeEach(() => {
  goToRoom(clubhouse);
  stopActivity();
  restorePlay(undefined);
  restoreWallet();
});

describe('levels', () => {
  it('are for everything but helping', () => {
    expect(ACTIVITIES.filter(isChallenge).map(({ id }) => id)).toEqual([
      'cafe',
      'bookshop',
      'wandShop',
      'juiceBar',
      'noodles',
      'repairShop',
      'danceSteps',
      'basketball',
      'hurdles',
      'tableFootball',
      'fishing',
      'broomFlight',
      'raftRace',
      'rooftopRun',
      'craneStacking',
      'spaceVisitors',
      'runawayBooks',
      'cases',
      'oddMachine',
      'scrapyardRun',
      'gloopTunnels',
      'treasureMaps',
    ]);
  });

  it('are all different, also with help', () => {
    const eases = LEVEL_NAMES.flatMap((level) => [getEase(level, false), getEase(level, true)]);

    expect(new Set(eases).size).toBe(eases.length);
    expect(Math.max(...eases)).toBe(MAXIMUM_EASE);
    expect(Math.min(...eases)).toBe(MINIMUM_EASE);
  });

  it.each(LEVEL_NAMES)('stay the same at %s, whatever happens', (level) => {
    begin(BASKETBALL, level);
    const ease = getCurrentEase();
    repeat(10, countMistake);
    expect(getCurrentEase()).toBe(ease);

    repeat(10, completeTask);
    expect(getCurrentEase()).toBe(ease);
  });

  it('can be changed while playing', () => {
    begin(BASKETBALL, 'easy');
    startActivity(BASKETBALL, 'hard');

    expect(play).toMatchObject({ activity: BASKETBALL, level: 'hard' });
  });
});

describe('help', () => {
  beforeEach(() => begin(BASKETBALL));

  it('is offered after some mistakes, but only used if the player wants it', () => {
    repeat(2, countMistake);
    expect(play.isHelpOffered).toBe(false);

    countMistake();
    expect(play).toMatchObject({ isHelpOffered: true, hasHelp: false });

    const ease = getCurrentEase();
    toggleHelp();
    expect(getCurrentEase()).toBeGreaterThan(ease);

    toggleHelp();
    expect(getCurrentEase()).toBe(ease);
  });

  it('is not offered to someone who also does well', () => {
    repeat(5, () => {
      repeat(2, countMistake);
      completeTask();
    });

    expect(play.isHelpOffered).toBe(false);
  });

  it('stays until the player turns it off or starts again', () => {
    repeat(3, countMistake);
    toggleHelp();
    repeat(5, completeTask);
    expect(play).toMatchObject({ isHelpOffered: true, hasHelp: true });

    stopActivity();
    startActivity(BASKETBALL);
    expect(play).toMatchObject({ isHelpOffered: false, hasHelp: false, mistakeCount: 0 });
  });
});

describe('the coins for a task', () => {
  it('are those of the level, also with help', () => {
    const coins = LEVEL_NAMES.map((level) => {
      begin(HURDLES, level);
      toggleHelp();
      restoreWallet();
      completeTask();

      return getCoins();
    });

    expect(coins).toEqual(LEVEL_NAMES.map((level) => HURDLES.coinsPerLevel![level]));
    expect(coins.at(-1)).toBeGreaterThan(coins[0]);
  });

  it('are one at every level for an activity that gives no more for a harder one', () => {
    const coins = LEVEL_NAMES.map((level) => {
      begin(DANCE_STEPS, level);
      restoreWallet();
      completeTask();

      return getCoins();
    });

    expect(coins).toEqual(LEVEL_NAMES.map(() => 1));
  });

  it('are one for helping, whatever level was played last', () => {
    begin(HURDLES, 'veryHard');
    begin(GARDEN);
    restoreWallet();
    completeTask();

    expect(getCoins()).toBe(1);
  });
});

describe('the personal best', () => {
  it('is the most tasks in a row without a mistake', () => {
    begin(BASKETBALL);
    repeat(3, completeTask);
    countMistake();
    repeat(2, completeTask);
    expect(getBest(BASKETBALL, 'medium')).toBe(3);

    repeat(2, completeTask);
    expect(getBest(BASKETBALL, 'medium')).toBe(4);
  });

  it('is kept for every level apart', () => {
    begin(BASKETBALL, 'easy');
    repeat(3, completeTask);
    startActivity(BASKETBALL, 'hard');
    completeTask();

    expect(LEVEL_NAMES.map((level) => getBest(BASKETBALL, level))).toEqual([3, 0, 1, 0]);
  });

  it('goes on after a break, also in a saved game', () => {
    begin(BASKETBALL);
    repeat(3, completeTask);
    stopActivity();
    restorePlay(JSON.parse(JSON.stringify(createPlaySave())));
    begin(BASKETBALL);
    completeTask();

    expect(getBest(BASKETBALL, 'medium')).toBe(4);
  });

  it('is left alone by everything that happens with help', () => {
    begin(BASKETBALL);
    repeat(3, completeTask);
    toggleHelp();
    repeat(5, completeTask);
    countMistake();
    expect(getBest(BASKETBALL, 'medium')).toBe(3);

    toggleHelp();
    completeTask();
    expect(getBest(BASKETBALL, 'medium')).toBe(4);
  });

  it('is not there for helping', () => {
    begin(GARDEN);
    completeTask();

    expect(play.rows).toEqual({});
  });

  it.each([null, { current: 1 }, { current: -1, best: 2 }, { current: 1, best: 'many' }])(
    'starts at zero for a saved row like %j',
    (row) => {
      restorePlay({ done: {}, rows: { 'basketball.medium': row } } as never);

      expect(getBest(BASKETBALL, 'medium')).toBe(0);
    },
  );
});
