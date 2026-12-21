import { CATALOGUE } from '../../furniture/catalogue';
import { getCoveredTiles } from '../../furniture/geometry';
import { texts } from '../../languages/texts';
import { getDarkness, getSky } from '../../rendering/sky';
import type { Furniture, Point } from '../../types';
import { player, walkTo } from '../../world/characters';
import { season } from '../../world/season';
import { clock, grounds, room } from '../../world/state';
import type { Activity, CloseUp } from '../activity';
import { facePoint } from '../carrying';
import { countMistake, getCurrentEase } from '../challenge';
import { completeTask } from '../completeTask';
import { play } from '../playState';
import { drawLake } from './drawLake';
import { aimAt, createLake, type Lake, press, updateLake } from './lake';
import { FOCUS, PICTURE } from './paint';

// The player fishes from the jetty, in water that stays open in winter. Every fish is a task, and goes back into the
// lake.

const SPOT_TYPE = 'fishingSpot';
const PLACE_COLOUR = '#5ef2ff';

/** How far the keys move the bait, in pixels per second. */
const KEY_SPEED = 120;

/** Null until the player is at the water. */
let lake: Lake | null = null;

function findSpot(): Furniture | undefined {
  return room.furniture.find(({ type }) => type === SPOT_TYPE);
}

/** The tile next to the water where the player stands, and the one in the middle of the water. */
function getPlaces({ x, y, rotation }: Furniture): { stand: Point; middle: Point } {
  const [stand, middle] = getCoveredTiles(CATALOGUE[SPOT_TYPE], x, y, rotation, [
    [-1, 1],
    [1, 1],
  ]);

  return { stand, middle };
}

function isSameTile(first: Point, second: Point): boolean {
  return first.x === second.x && first.y === second.y;
}

function goToWater(): void {
  const spot = findSpot();

  if (!spot || lake) {
    return;
  }

  const { stand, middle } = getPlaces(spot);

  walkTo(player, stand.x, stand.y, {
    onArrive() {
      if (play.activity === FISHING && isSameTile(player, stand)) {
        facePoint(middle);
        player.heldProp = 'fishingRod';
        lake = createLake();
      }
    },
  });
}

/** Does something with the game, if the player is at the water. */
function withLake(act: (currentLake: Lake) => void): void {
  if (lake) {
    act(lake);
  }
}

const CLOSE_UP: CloseUp = {
  picture: PICTURE,
  focus: FOCUS,
  isBestSideways: true,
  keySpeed: KEY_SPEED,
  draw(context, view) {
    const { hour, now } = clock;

    const setting = {
      view,
      angler: player.look,
      sky: getSky(hour),
      hour,
      darkness: getDarkness(hour),
      hasSnow: season.isWinter,
      now,
    };
    withLake((currentLake) => drawLake(context, currentLake, getCurrentEase(), setting));
  },
  pointAt: ({ y }) => withLake((currentLake) => aimAt(currentLake, y)),
  moveBy: ({ y }) => withLake((currentLake) => aimAt(currentLake, currentLake.targetDepth + y)),
  press: () => withLake(press),
  isWaiting: () => lake?.phase === 'ready',
};

export const FISHING: Activity = {
  id: 'fishing',
  name: texts.activities.fishing.name,
  icon: 'fish',
  group: 'sport',
  hint: texts.activities.fishing.hint,
  countIcon: 'fish',
  countLabel: texts.activities.fishing.countLabel,
  coinsPerLevel: { easy: 1, medium: 1, hard: 1, veryHard: 2 },
  home: grounds,
  startsAt: SPOT_TYPE,
  start: goToWater,

  stop() {
    lake = null;
  },

  update(seconds) {
    if (!lake) {
      return;
    }

    for (const event of updateLake(lake, getCurrentEase(), seconds)) {
      if (event === 'caught') {
        completeTask();
      } else {
        countMistake();
      }
    }
  },

  clickTile(tile) {
    const spot = findSpot();
    const isPlace = spot !== undefined && isSameTile(tile, getPlaces(spot).stand);

    if (isPlace) {
      goToWater();
    }

    return isPlace;
  },

  clickFurniture({ type }) {
    if (type === SPOT_TYPE) {
      goToWater();
    }

    return type === SPOT_TYPE;
  },

  listLitTiles() {
    const spot = findSpot();

    return spot && !lake ? [{ tile: getPlaces(spot).stand, colour: PLACE_COLOUR }] : [];
  },

  getCloseUp: () => (lake ? CLOSE_UP : null),
};
