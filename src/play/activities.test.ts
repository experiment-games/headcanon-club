import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CATALOGUE } from '../furniture/catalogue';
import { createRandom } from '../random';
import type { Character, Furniture, Point } from '../types';
import { getCoins, restoreWallet } from '../unlocks';
import { isLeaping } from '../world/animation';
import { getPosition, player, walkTo } from '../world/characters';
import { furnishPublicRooms } from '../world/publicRooms';
import { goToRoom, travelTo } from '../world/rooms';
import { clubhouse, room } from '../world/state';
import { ACTIVITY_GROUPS } from './activity';
import { ACTIVITIES } from './activityList';
import { ANIMAL_SHELTER } from './animalShelter';
import { BASKETBALL } from './basketball';
import { carrying } from './carrying';
import { toggleHelp } from './challenge';
import { DANCE_STEPS } from './danceSteps';
import { DRAGON_NURSERY } from './dragonNursery';
import { GARDEN } from './garden';
import { HURDLES } from './hurdles';
import { type Level, LEVEL_NAMES } from './level';
import { createPlaySave, getDoneCount, getWishLimit, isNewTo, play, restorePlay } from './playState';
import { startActivity, stopActivity } from './runActivity';
import { runFor, runUntil } from './simulate';

function begin(activity: (typeof ACTIVITIES)[number]): void {
  goToRoom(activity.home);
  startActivity(activity);
}

function findFurniture(type: string): Furniture {
  return room.furniture.find((furniture) => furniture.type === type)!;
}

beforeEach(() => {
  goToRoom(clubhouse);
  stopActivity();
  restorePlay(undefined);
  restoreWallet();
  furnishPublicRooms();
});

describe('the activities', () => {
  it('each have their own id', () => {
    expect(new Set(ACTIVITIES.map(({ id }) => id)).size).toBe(ACTIVITIES.length);
  });

  it('are in every group', () => {
    const groups = new Set(ACTIVITIES.map(({ group }) => group));

    expect(groups).toEqual(new Set(Object.keys(ACTIVITY_GROUPS)));
  });

  it.each(ACTIVITIES)('never change the furniture of the room for $name', (activity) => {
    goToRoom(activity.home);
    const furniture = [...room.furniture];
    startActivity(activity);
    activity.prepareRoom?.();
    runFor(10);

    expect(room.furniture).toEqual(furniture);
  });

  it('show a start button for as long as they wait for the player, if they have a close-up', () => {
    const names: string[] = [];

    for (const activity of ACTIVITIES) {
      begin(activity);
      const hasCloseUp = activity.getCloseUp !== undefined && runUntil(() => activity.getCloseUp!() !== null, 30);

      if (hasCloseUp) {
        const closeUp = activity.getCloseUp!()!;
        expect(closeUp.isWaiting(), activity.name).toBe(true);
        closeUp.press();
        expect(closeUp.isWaiting(), activity.name).toBe(false);
        names.push(activity.id);
      }
    }

    expect(names).toEqual([
      'tableFootball',
      'fishing',
      'broomFlight',
      'raftRace',
      'rooftopRun',
      'spaceVisitors',
      'cases',
    ]);
  });

  const activitiesOfOnePlace = ACTIVITIES.filter(({ isEverywhere }) => !isEverywhere);

  it.each(activitiesOfOnePlace)('leave nothing behind when the player goes away from $name', (activity) => {
    begin(activity);
    runFor(10);
    goToRoom(activity.home === clubhouse ? GARDEN.home : clubhouse);

    expect(play.activity).toBeNull();
    expect(player.heldProp).toBeNull();
    expect(activity.listMarkers?.().filter(({ kind }) => kind === 'wish') ?? []).toEqual([]);
    expect(activity.getAim?.() ?? null).toBeNull();
  });

  it('get busier as the player does more, up to a limit', () => {
    expect(getWishLimit()).toBe(1);
    play.doneThisTime = 4;
    expect(getWishLimit()).toBe(2);
    play.doneThisTime = 1000;
    expect(getWishLimit()).toBe(4);
  });
});

describe('the garden', () => {
  const getWish = () => GARDEN.listMarkers!().find(({ kind }) => kind === 'wish')?.target as Furniture | undefined;

  function helpNextPlant(): boolean {
    runUntil(() => getWish() !== undefined);
    const plant = getWish()!;
    const need = CATALOGUE[plant.type].growthNeeds![plant.state];
    const doneCount = getDoneCount(GARDEN);
    GARDEN.clickFurniture!(findFurniture({ seeds: 'seedStand', water: 'waterBarrel', compost: 'compostBin' }[need]));
    runUntil(() => carrying.product !== null);
    GARDEN.clickFurniture!(plant);

    return runUntil(() => getDoneCount(GARDEN) > doneCount);
  }

  beforeEach(() => begin(GARDEN));

  it('can be looked after for as long as the player likes', () => {
    for (let i = 0; i < 25; i++) {
      expect(helpNextPlant()).toBe(true);
    }

    expect(getCoins()).toBe(25);
  });

  it('makes a plant grow once it has what it needs', () => {
    runUntil(() => getWish() !== undefined);
    const plant = getWish()!;
    const { state } = plant;
    helpNextPlant();

    expect(plant.state).toBeGreaterThan(state);
  });

  it('never wilts', () => {
    runUntil(() => getWish() !== undefined);
    const states = room.furniture.map(({ state }) => state);
    runFor(600);

    expect(room.furniture.map(({ state }) => state)).toEqual(states);
    expect(getCoins()).toBe(0);
  });

  it('needs the right thing', () => {
    runUntil(() => getWish() !== undefined);
    const plant = getWish()!;
    GARDEN.clickFurniture!(plant);
    runFor(5);

    expect(getCoins()).toBe(0);
  });
});

describe('the hurdles', () => {
  const getLight = () => HURDLES.listLitTiles!();
  const isRunning = () => player.runStepDuration !== null;
  const isInLight = () => {
    const x = Math.round(getPosition(player)[0]);

    return !isLeaping(player) && getLight().some(({ tile }) => tile.x === x);
  };

  function startRun(): void {
    expect(HURDLES.clickTile!(getLight()[0].tile)).toBe(true);
    expect(runUntil(isRunning)).toBe(true);
  }

  /** Jumps as soon as that is possible, until the end of the track. Returns how many hurdles there were. */
  function finishRun(): number {
    let jumpCount = 0;

    while (isRunning()) {
      runUntil(() => !isRunning() || isInLight());

      if (isRunning()) {
        HURDLES.clickAnywhere!();
        jumpCount++;
        runUntil(() => !isLeaping(player));
      }
    }

    return jumpCount;
  }

  beforeEach(() => begin(HURDLES));

  it('goes to the one end and to the other in turns', () => {
    const [{ tile: firstStart }] = getLight();

    for (let i = 0; i < 4; i++) {
      startRun();

      expect(finishRun()).toBe(6);
      expect(getLight()[0].tile.x === firstStart.x).toBe(i % 2 === 1);
    }
  });

  it('lets someone who is too late stand still for as long as needed, and then go on', () => {
    startRun();
    runFor(120);
    const { x } = player;
    expect(isRunning()).toBe(true);

    HURDLES.clickAnywhere!();
    runUntil(() => !isLeaping(player));
    expect(player.x).toBeGreaterThan(x + 1);

    finishRun();
    expect(player.x).toBe(getLight()[0].tile.x);
  });

  it('has as much light after a miss, and more with help or at the easiest level', () => {
    startRun();
    const { length } = getLight();
    runFor(10);
    expect(getLight()).toHaveLength(length);

    toggleHelp();
    expect(getLight()).toHaveLength(length + 1);

    startActivity(HURDLES, 'easy');
    startRun();
    expect(getLight()).toHaveLength(length + 1);
  });

  it('only lets the player jump from the light', () => {
    startRun();
    HURDLES.clickAnywhere!();

    expect(isLeaping(player)).toBe(false);
  });

  it('starts at the other end once the player is there, and takes the bots along', () => {
    startRun();
    finishRun();
    const [teleporter] = room.furniture.filter(({ type }) => type === 'travelTube');
    const [{ tile: endTile }] = getLight();
    travelTo({ room, tile: teleporter });
    runFor(0.1);
    const [{ tile }] = getLight();

    expect(tile.x).toBeLessThan(endTile.x);
    expect(room.characters.filter(({ role }) => role === 'runner').every(({ x }) => x === tile.x)).toBe(true);
    startRun();
    expect(finishRun()).toBe(6);
  });

  describe('a race', () => {
    const listBots = () => room.characters.filter(({ role }) => role === 'runner');
    const listPlaces = () => HURDLES.listMarkers!().map(({ target }) => target as Character);
    const getPlayerTile = () => Math.round(getPosition(player)[0]);

    /** Jumps from one of the lit tiles, counted from the hurdle. Returns how long the run took. */
    function race(tileIndex: number, waitSeconds = 0): number {
      startRun();
      let seconds = 0;

      while (isRunning()) {
        runFor(0.05);
        seconds += 0.05;

        if (!isLeaping(player) && getLight()[tileIndex]?.tile.x === getPlayerTile()) {
          runFor(waitSeconds);
          HURDLES.clickAnywhere!();
        }
      }

      runUntil(() => listPlaces().length === 3);

      return seconds;
    }

    it('is faster with jumps from the middle of the light than from its edges', () => {
      const perfectSeconds = race(1);
      const earlySeconds = race(2);
      const lateSeconds = race(0);

      expect(perfectSeconds).toBeLessThan(earlySeconds - 1);
      expect(perfectSeconds).toBeLessThan(lateSeconds - 1);
    });

    it('has one colour in the middle of the light, and another one on both sides', () => {
      startRun();
      const [late, perfect, early] = getLight().map(({ colour }) => colour);

      expect(late).toBe(early);
      expect(perfect).not.toBe(early);
    });

    it('can be won with perfect jumps, and only then gives a coin', () => {
      let winCount = 0;

      for (let i = 0; i < 10; i++) {
        race(1);
        winCount += listPlaces()[0] === player ? 1 : 0;
        expect(getCoins()).toBe(winCount);
      }

      expect(winCount).toBeGreaterThan(6);
      race(0, 4);
      expect(listPlaces()[2]).toBe(player);
      expect(getCoins()).toBe(winCount);
    });

    it('goes differently for the bots every time', () => {
      const fasterBots = new Set<Character>();

      for (let i = 0; i < 25; i++) {
        race(1);
        fasterBots.add(listPlaces().find((racer) => racer !== player)!);
      }

      expect(fasterBots).toEqual(new Set(listBots()));
    });

    it('shows the places until the next run', () => {
      race(1);
      expect(new Set(listPlaces())).toEqual(new Set([player, ...listBots()]));
      expect(new Set(HURDLES.listMarkers!().map(({ icon }) => icon)).size).toBe(3);

      startRun();
      expect(listPlaces()).toEqual([]);
    });

    it('does not make the bots wait, but the player can always finish', () => {
      startRun();
      expect(runUntil(() => listPlaces().length === 2)).toBe(true);
      finishRun();

      expect(listPlaces()).toHaveLength(3);
      expect(getCoins()).toBe(0);
    });

    it('counts a lost race as a mistake', () => {
      race(0, 4);
      const { mistakeCount } = play;
      expect(listPlaces()[2]).toBe(player);
      expect(mistakeCount).toBeGreaterThan(0);

      race(0, 4);
      expect(play.mistakeCount).toBeGreaterThan(mistakeCount);
    });

    it('can be won at every level, but less often at a harder one', () => {
      vi.spyOn(Math, 'random').mockImplementation(createRandom(1));

      const countWins = (level: Level) => {
        startActivity(HURDLES, level);
        let winCount = 0;

        for (let i = 0; i < 40; i++) {
          // One jump from the edge of the light, and the others from the middle
          startRun();
          let jumpCount = 0;

          while (isRunning()) {
            runFor(0.05);
            const tileIndex = jumpCount === 0 ? 0 : 1;

            if (!isLeaping(player) && getLight()[tileIndex]?.tile.x === getPlayerTile()) {
              HURDLES.clickAnywhere!();
              jumpCount++;
            }
          }

          winCount += listPlaces()[0] === player ? 1 : 0;
          runUntil(() => listPlaces().length === 3);
        }

        return winCount;
      };

      const [easy, medium, hard] = LEVEL_NAMES.map(countWins);
      vi.restoreAllMocks();

      expect(easy).toBeGreaterThan(medium);
      expect(medium).toBeGreaterThan(hard);
      expect(hard).toBeGreaterThan(0);
    });
  });

  it('can be stopped in the air, and started again', () => {
    startRun();
    runUntil(isInLight);
    HURDLES.clickAnywhere!();
    runFor(0.1);
    stopActivity();
    runFor(2);
    expect(Number.isInteger(player.x)).toBe(true);

    startActivity(HURDLES);
    startRun();
    expect(finishRun()).toBe(6);
  });

  it('has the bots back at the door when the player comes in again', () => {
    startRun();
    finishRun();
    goToRoom(clubhouse);
    goToRoom(HURDLES.home);
    startActivity(HURDLES);
    const [{ tile }] = getLight();

    expect(tile.x).toBeLessThan(10);
    expect(room.characters.filter(({ role }) => role === 'runner').every(({ x }) => x === tile.x)).toBe(true);
  });
});

describe('the animal shelter', () => {
  const getWish = () => ANIMAL_SHELTER.listMarkers!().find(({ kind }) => kind === 'wish');
  const getAnimal = () => getWish()!.target as Character;

  function pickUpWish(): void {
    const { icon } = getWish()!;
    const source = ANIMAL_SHELTER.listMarkers!().find((marker) => marker.kind === 'source' && marker.icon === icon)!;
    ANIMAL_SHELTER.clickFurniture!(source.target as Furniture);
    runUntil(() => carrying.product !== null);
  }

  beforeEach(() => {
    begin(ANIMAL_SHELTER);
    runUntil(() => getWish() !== undefined);
  });

  it('can be looked after for as long as the player likes', () => {
    for (let i = 0; i < 25; i++) {
      expect(runUntil(() => getWish() !== undefined)).toBe(true);
      pickUpWish();
      ANIMAL_SHELTER.clickCharacter!(getAnimal());

      expect(runUntil(() => getDoneCount(ANIMAL_SHELTER) > i)).toBe(true);
    }

    expect(getCoins()).toBe(25);
  });

  it('has animals that stay where they are while they wait, however long it takes', () => {
    const animal = getAnimal();
    const { x, y } = animal;
    runFor(600);

    expect(animal).toMatchObject({ x, y, thinkDelay: Infinity });
    expect(getAnimal()).toBe(animal);
  });

  it('lets animals go again when the player stops', () => {
    const animal = getAnimal();
    stopActivity();

    expect(animal.thinkDelay).toBeLessThan(10);
  });

  it('keeps the player next to the animal, and not on top of it', () => {
    const animal = getAnimal();
    pickUpWish();
    ANIMAL_SHELTER.clickCharacter!(animal);
    runUntil(() => getDoneCount(ANIMAL_SHELTER) > 0);

    expect([player.x, player.y]).not.toEqual([animal.x, animal.y]);
    expect(animal.gesture).toBe('wave');
  });

  it('only helps with what the animal asked for', () => {
    ANIMAL_SHELTER.clickCharacter!(getAnimal());
    runFor(5);

    expect(getCoins()).toBe(0);
  });

  it('leaves other animals for the player to pet', () => {
    const otherAnimal = room.characters.find((character) => character.animal && character !== getAnimal())!;

    expect(ANIMAL_SHELTER.clickCharacter!(otherAnimal)).toBe(false);
  });
});

describe('the dragon nursery', () => {
  const getWish = () => DRAGON_NURSERY.listMarkers!().find(({ kind }) => kind === 'wish')!;
  const getBigDragon = () => findFurniture('bigDragon');

  beforeEach(() => {
    begin(DRAGON_NURSERY);
    runUntil(() => getWish() !== undefined);
  });

  it('has something for every dragon, as often as they like', () => {
    const icons = new Set<string>();

    for (let i = 0; i < 15; i++) {
      runUntil(() => getWish() !== undefined);
      const { icon, target } = getWish();
      const source = DRAGON_NURSERY.listMarkers!().find((marker) => marker.kind === 'source' && marker.icon === icon)!;
      icons.add(icon);
      DRAGON_NURSERY.clickFurniture!(source.target as Furniture);
      expect(runUntil(() => carrying.product?.icon === icon)).toBe(true);
      DRAGON_NURSERY.clickCharacter!(target as Character);
      expect(runUntil(() => getDoneCount(DRAGON_NURSERY) > i)).toBe(true);
    }

    expect(icons).toEqual(new Set(['cocoa', 'blanket', 'polish']));
    expect(getCoins()).toBe(15);
  });

  it('only wakes the big dragon for as long as she warms the cocoa', () => {
    expect(getBigDragon().state).toBe(0);
    DRAGON_NURSERY.clickFurniture!(getBigDragon());
    expect(runUntil(() => carrying.preparation !== null)).toBe(true);
    expect(getBigDragon().state).toBe(1);
    expect(runUntil(() => carrying.product?.id === 'cocoa')).toBe(true);
    expect(getBigDragon().state).toBe(0);
  });

  it('lets her sleep when the player walks away or stops', () => {
    for (const leave of [() => walkTo(player, 5, 8), stopActivity]) {
      DRAGON_NURSERY.clickFurniture!(getBigDragon());
      runUntil(() => carrying.preparation !== null);
      leave();
      runFor(0.5);

      expect(carrying.preparation).toBeNull();
      expect(getBigDragon().state).toBe(0);
    }
  });
});

describe('basketball', () => {
  function goToLight(): void {
    BASKETBALL.clickFurniture!(findFurniture('ballRack'));
    runUntil(() => carrying.product !== null);
    BASKETBALL.clickTile!(BASKETBALL.listLitTiles!()[0].tile);
    runUntil(() => BASKETBALL.getAim!() !== null);
  }

  function isOnTarget(): boolean {
    const { position, targetStart, targetEnd } = BASKETBALL.getAim!()!;

    return position > targetStart && position < targetEnd;
  }

  function throwBall(isHit: boolean): void {
    runUntil(() => isOnTarget() === isHit);
    BASKETBALL.clickAnywhere!();
    runUntil(() => BASKETBALL.listFlyingProps!().length === 0);
  }

  beforeEach(() => begin(BASKETBALL));

  it('gives a coin for every ball in the hoop, from another place each time', () => {
    for (let i = 0; i < 8; i++) {
      const [{ tile }] = BASKETBALL.listLitTiles!();
      goToLight();
      throwBall(true);

      expect(getCoins()).toBe(i + 1);
      expect(BASKETBALL.listLitTiles!()[0].tile).not.toEqual(tile);
    }
  });

  it('gives the ball back after a miss, and only makes it easier with help', () => {
    goToLight();
    const getTargetSize = () => BASKETBALL.getAim!()!.targetEnd - BASKETBALL.getAim!()!.targetStart;
    const size = getTargetSize();
    throwBall(false);

    expect(getCoins()).toBe(0);
    expect(player.heldProp).toBe('basketball');
    expect(getTargetSize()).toBeCloseTo(size);

    toggleHelp();
    throwBall(false);
    expect(getTargetSize()).toBeGreaterThan(size);

    throwBall(true);
    expect(getCoins()).toBe(1);
  });

  it('has a smaller target at a harder level', () => {
    const sizes = LEVEL_NAMES.map((level) => {
      startActivity(BASKETBALL, level);
      goToLight();
      const { targetStart, targetEnd } = BASKETBALL.getAim!()!;

      return targetEnd - targetStart;
    });

    expect(sizes).toEqual(sizes.toSorted((first, second) => second - first));
    expect(new Set(sizes).size).toBe(3);
  });

  it('waits for the player to throw', () => {
    goToLight();
    runFor(300);

    expect(BASKETBALL.getAim!()).not.toBeNull();
  });
});

describe('dance steps', () => {
  const getLitTile = () => DANCE_STEPS.listLitTiles!().find(({ colour }) => colour)?.tile;

  /** Watches until every step was shown. */
  function watch(): Point[] {
    const steps: Point[] = [];
    let previousTile: Point | undefined;
    runUntil(() => getLitTile() !== undefined);

    runUntil(() => {
      const tile = getLitTile();

      if (tile && !previousTile) {
        steps.push(tile);
      }

      previousTile = tile;

      // The dance floor only reacts to clicks once it is the turn of the player.
      return DANCE_STEPS.clickTile!(player);
    });

    return steps;
  }

  function stepOn(tile: Point): void {
    DANCE_STEPS.clickTile!(tile);
    runUntil(() => !player.goal);
  }

  beforeEach(() => {
    begin(DANCE_STEPS);

    // The player has to stand on the dance floor for watch() to see when it is their turn.
    const { x, y } = findFurniture('dance');
    Object.assign(player, { x, y });
  });

  it.each([
    ['easy', [2, 2, 3, 3, 4, 4, 4, 4, 4, 4]],
    ['medium', [3, 3, 4, 4, 5, 5, 6, 6, 6, 6]],
    ['hard', [4, 4, 5, 5, 6, 6, 7, 7, 8, 8]],
  ] as const)('gives a coin for following the steps, which slowly get longer at %s', (level, expectedLengths) => {
    startActivity(DANCE_STEPS, level);
    const lengths: number[] = [];

    for (let i = 0; i < expectedLengths.length; i++) {
      const steps = watch();
      player.goal = null;
      steps.forEach(stepOn);
      lengths.push(steps.length);

      expect(getCoins()).toBe(i + 1);
    }

    expect(lengths).toEqual(expectedLengths);
  });

  it('shows the same steps again after a wrong one', () => {
    const steps = watch();
    player.goal = null;
    const wrongTile = room.furniture.find(
      ({ type, x, y }) => type === 'dance' && (x !== steps[0].x || y !== steps[0].y),
    )!;
    stepOn(wrongTile);

    expect(getCoins()).toBe(0);
    expect(play.mistakeCount).toBe(1);
    expect(watch()).toEqual(steps);
  });

  it('points out the next step sooner with help', () => {
    play.doneCounts = { danceSteps: 10 };
    watch();
    player.goal = null;
    runFor(4);
    expect(getLitTile()).toBeUndefined();

    toggleHelp();
    expect(runUntil(() => getLitTile() !== undefined, 1)).toBe(true);
  });

  it('points out the next step to someone who waits', () => {
    const [firstStep] = watch();
    player.goal = null;
    runUntil(() => getLitTile() !== undefined);

    expect(getLitTile()).toEqual(firstStep);
  });
});

describe('saving', () => {
  it('remembers how often everything was done', () => {
    play.doneCounts = { cafe: 7, garden: 2 };
    restorePlay(JSON.parse(JSON.stringify(createPlaySave())));

    expect(ACTIVITIES.map(getDoneCount)).toEqual([7, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 2, 0, 0, 0]);
    expect(ACTIVITIES.filter(isNewTo).map(({ id }) => id)).toEqual([
      'bookshop',
      'wandShop',
      'juiceBar',
      'noodles',
      'danceSteps',
      'basketball',
      'hurdles',
      'tableFootball',
      'fishing',
      'broomFlight',
      'raftRace',
      'rooftopRun',
      'spaceVisitors',
      'runawayBooks',
      'cases',
      'treasureMaps',
      'animalShelter',
      'dragonNursery',
      'turtleBeach',
    ]);
  });

  it.each([undefined, {}, { done: null }, { done: { cafe: -1 } }, { done: { cafe: 'many' } }])(
    'starts at zero for a save like %j',
    (saved) => {
      restorePlay(saved as never);

      expect(play.doneCounts).toEqual({});
    },
  );
});
