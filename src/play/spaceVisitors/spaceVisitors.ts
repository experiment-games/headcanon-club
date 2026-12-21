import { CATALOGUE } from '../../furniture/catalogue';
import { getCoveredTiles } from '../../furniture/geometry';
import { FLOORS, WALLS } from '../../drawing/palette';
import { texts } from '../../languages/texts';
import { getDarkness } from '../../rendering/sky';
import type { Furniture, Point, Room } from '../../types';
import { player, walkTo } from '../../world/characters';
import { clock, clubhouse, room } from '../../world/state';
import type { Activity, CloseUp } from '../activity';
import { facePoint } from '../carrying';
import { countMistake, getCurrentEase } from '../challenge';
import { completeTask } from '../completeTask';
import { play } from '../playState';
import { FOCUS, PICTURE } from './cabinetLook';
import { drawCabinet } from './drawCabinet';
import { aimAt, createVisit, press, updateVisit, type Visit } from './visit';

// The game on the arcade cabinet. The player needs nobody else for it, so it works in every room with a cabinet. Every
// fleet of visitors is a task.

const CABINET_TYPE = 'arcade';
const PLACE_COLOUR = '#5ef2ff';

/** How close the player has to be to play, because something can be in front of the cabinet. */
const REACH = 2;

/** How far the keys move the rocket, in pixels per second. */
const KEY_SPEED = 170;

interface Game {
  cabinet: Furniture;
  /** Null until the player is at the cabinet. */
  visit: Visit | null;
}

let game: Game | null = null;

function listCabinets({ furniture }: Room): Furniture[] {
  return furniture.filter(({ type }) => type === CABINET_TYPE);
}

function getDistance(from: Point, to: Point): number {
  return Math.hypot(from.x - to.x, from.y - to.y);
}

function findNearestCabinet(): Furniture | undefined {
  return listCabinets(room)
    .toSorted((first, second) => getDistance(player, first) - getDistance(player, second))
    .at(0);
}

/** The tile in front of the screen. */
function getPlace({ x, y, rotation }: Furniture): Point {
  const [place] = getCoveredTiles(CATALOGUE[CABINET_TYPE], x, y, rotation, [[1, 0]]);

  return place;
}

function startVisit(): void {
  if (play.activity === SPACE_VISITORS && game && getDistance(player, game.cabinet) < REACH) {
    facePoint(game.cabinet);
    game.visit = createVisit();
  }
}

function goToCabinet(): void {
  if (game) {
    const { x, y } = getPlace(game.cabinet);
    walkTo(player, x, y, { onArrive: startVisit });
  }
}

/** Does something with the game on the screen, if there is one. */
function withVisit(act: (visit: Visit) => void): void {
  if (game?.visit) {
    act(game.visit);
  }
}

const CLOSE_UP: CloseUp = {
  picture: PICTURE,
  focus: FOCUS,
  keySpeed: KEY_SPEED,
  draw(context, view) {
    const { hour, now } = clock;
    const look = { view, wall: WALLS[room.wall], floor: FLOORS[room.floor], darkness: getDarkness(hour), now };
    withVisit((visit) => drawCabinet(context, visit, look));
  },
  pointAt: ({ x }) => withVisit((visit) => aimAt(visit, x)),
  moveBy: ({ x }) => withVisit((visit) => aimAt(visit, visit.targetX + x)),
  press: () => withVisit(press),
  isWaiting: () => game?.visit?.phase === 'ready',
};

export const SPACE_VISITORS: Activity = {
  id: 'spaceVisitors',
  name: texts.activities.spaceVisitors.name,
  icon: 'visitor',
  group: 'game',
  countIcon: 'visitor',
  countLabel: texts.activities.spaceVisitors.countLabel,
  coinsPerLevel: { easy: 1, medium: 1, hard: 1, veryHard: 2 },
  home: clubhouse,
  isForOwnRooms: true,
  hasFurnitureFor: (candidate) => listCabinets(candidate).length > 0,
  startsAt: CABINET_TYPE,

  start() {
    const cabinet = findNearestCabinet();
    game = cabinet ? { cabinet, visit: null } : null;
    goToCabinet();
  },

  stop() {
    game = null;
  },

  update(seconds) {
    if (!game?.visit) {
      return;
    }

    for (const event of updateVisit(game.visit, getCurrentEase(), seconds)) {
      if (event === 'cleared') {
        completeTask();
      } else {
        countMistake();
      }
    }
  },

  clickTile(tile) {
    const isPlace = game !== null && getDistance(tile, getPlace(game.cabinet)) === 0;

    if (isPlace) {
      goToCabinet();
    }

    return isPlace;
  },

  clickFurniture(furniture) {
    if (!game || furniture.type !== CABINET_TYPE) {
      return false;
    }

    game.cabinet = furniture;
    goToCabinet();

    return true;
  },

  listLitTiles: () => (game && !game.visit ? [{ tile: getPlace(game.cabinet), colour: PLACE_COLOUR }] : []),
  getCloseUp: () => (game?.visit ? CLOSE_UP : null),
};
