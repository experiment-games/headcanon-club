import { FOOSBALL_COLOURS } from '../../furniture/foosballShape';
import { getCoveredTiles } from '../../furniture/geometry';
import { texts } from '../../languages/texts';
import { playBlip } from '../../sound';
import { getDarkness, getSky } from '../../rendering/sky';
import type { Character, Furniture, Point } from '../../types';
import { findNearestBot, isStandingStill, player, walkTo, wave } from '../../world/characters';
import { getFacing } from '../../world/pathfinding';
import { isInsideRoom } from '../../world/room';
import { isStepLevel } from '../../world/roomShapes';
import { clock, gym, room, tileMaps } from '../../world/state';
import type { Activity, CloseUp } from '../activity';
import { countMistake, getCurrentEase } from '../challenge';
import { completeTask } from '../completeTask';
import { play } from '../playState';
import { drawTable } from './drawTable';
import {
  aimAt,
  createMatch,
  FIELD,
  GOALS_TO_WIN,
  isWaiting,
  type Match,
  OPPONENT,
  PLAYER,
  press,
  updateMatch,
} from './match';
import { updateOpponent } from './opponent';
import { FOCUS, PICTURE } from './tableLook';

// The player and a guest walk to both sides of the table, and then play on it from up close. Every goal of the player is
// a finished task. The first with enough goals wins, but that only decides when the score starts again.

const TABLE_TYPE = 'foosball';
const TABLE_SIZE = { width: 1, depth: 2 };
const PLACE_COLOUR = '#ffc94d';

/** How far the keys move the rods, in pixels per second. */
const KEY_SPEED = 170;

/** How long the opponent stays at the table after the game. */
const STAY_SECONDS = 2;

/** Where someone stands on one side of the table. */
interface Place extends Point {
  facing: number;
}

interface Game {
  opponent: Character;
  /** Where the player and the opponent stand. */
  places: [player: Place, opponent: Place];
  colours: [player: string, opponent: string];
  /** Null until both are at the table. */
  match: Match | null;
  /** The height on the field that the player points at. */
  pointedY: number;
}

let game: Game | null = null;

function findTable(): Furniture | undefined {
  return room.furniture.find(({ type }) => type === TABLE_TYPE);
}

/** The first free place next to the table, on the side where the first or the second team has its handles. */
function findPlace({ x, y, rotation }: Furniture, side: 0 | 1): Place | null {
  const standX = side === 0 ? -1 : 1;

  for (const row of [0, 1]) {
    const [place, edge] = getCoveredTiles(TABLE_SIZE, x, y, rotation, [
      [standX, row],
      [0, row],
    ]);

    const isFree = isInsideRoom(place.x, place.y) && !tileMaps.solid[place.y][place.x];

    if (isFree && isStepLevel(room.shape, place, edge)) {
      return { ...place, facing: getFacing(edge.x - place.x, edge.y - place.y) };
    }
  }

  return null;
}

function isAt(character: Character, { x, y }: Point): boolean {
  return isStandingStill(character) && character.x === x && character.y === y;
}

function getDistance(from: Point, to: Point): number {
  return Math.hypot(from.x - to.x, from.y - to.y);
}

/** The player gets the nearest side, and the nearest guest comes to the other one. */
function createGame(): Game | null {
  const table = findTable();
  const opponent = findNearestBot();
  const firstPlace = table && findPlace(table, 0);
  const secondPlace = table && findPlace(table, 1);

  if (!opponent || !firstPlace || !secondPlace) {
    return null;
  }

  const isFirstNearest = getDistance(player, firstPlace) <= getDistance(player, secondPlace);
  const [firstColour, secondColour] = FOOSBALL_COLOURS;

  return {
    opponent,
    places: isFirstNearest ? [firstPlace, secondPlace] : [secondPlace, firstPlace],
    colours: isFirstNearest ? [firstColour, secondColour] : [secondColour, firstColour],
    match: null,
    pointedY: FIELD.depth / 2,
  };
}

function goToTable(): void {
  if (game) {
    walkTo(player, game.places[PLAYER].x, game.places[PLAYER].y);
  }
}

function gather(currentGame: Game): void {
  const { opponent, places } = currentGame;
  const [playerPlace, opponentPlace] = places;

  if (isStandingStill(opponent) && !isAt(opponent, opponentPlace)) {
    walkTo(opponent, opponentPlace.x, opponentPlace.y);
  }

  if (isAt(player, playerPlace) && isAt(opponent, opponentPlace)) {
    player.facing = playerPlace.facing;
    opponent.facing = opponentPlace.facing;
    currentGame.match = createMatch();
  }
}

function countGoal(currentGame: Game, match: Match, scorer: typeof PLAYER | typeof OPPONENT): void {
  const isPlayerGoal = scorer === PLAYER;

  if (isPlayerGoal) {
    completeTask();
  } else {
    countMistake();
    playBlip(262, 0.15);
  }

  if (match.teams[scorer].goals === GOALS_TO_WIN) {
    wave(isPlayerGoal ? player : currentGame.opponent);
  }
}

function movePointer(y: number): void {
  if (game?.match) {
    game.pointedY = Math.max(0, Math.min(FIELD.depth, y));
    aimAt(game.match, PLAYER, game.pointedY);
  }
}

const CLOSE_UP: CloseUp = {
  picture: PICTURE,
  focus: FOCUS,
  isBestSideways: true,
  keySpeed: KEY_SPEED,
  draw(context, view) {
    if (game?.match) {
      const { hour, now } = clock;

      drawTable(context, game.match, {
        view,
        colours: game.colours,
        opponent: game.opponent.look,
        sky: getSky(hour),
        hour,
        darkness: getDarkness(hour),
        now,
      });
    }
  },
  pointAt: ({ y }) => movePointer(y),
  moveBy: ({ y }) => movePointer((game?.pointedY ?? 0) + y),
  press() {
    if (game?.match) {
      press(game.match);
    }
  },
  isWaiting: () => game?.match != null && isWaiting(game.match),
};

export const TABLE_FOOTBALL: Activity = {
  id: 'tableFootball',
  name: texts.activities.tableFootball.name,
  icon: 'football',
  group: 'sport',
  countIcon: 'football',
  countLabel: texts.activities.tableFootball.countLabel,
  home: gym,
  startsAt: TABLE_TYPE,

  start() {
    game = createGame();

    if (game) {
      // The opponent has nothing else to do until the player stops.
      game.opponent.thinkDelay = Infinity;
      goToTable();
    }
  },

  stop() {
    if (game) {
      game.opponent.thinkDelay = STAY_SECONDS;
      game = null;
    }
  },

  update(seconds) {
    if (!game || play.activity !== TABLE_FOOTBALL) {
      return;
    }

    const { match } = game;

    if (!match) {
      gather(game);

      return;
    }

    updateOpponent(match, getCurrentEase(), seconds);
    const scorer = updateMatch(match, seconds);

    if (scorer !== null) {
      countGoal(game, match, scorer);
    }
  },

  clickTile(tile) {
    const isPlace = game !== null && getDistance(tile, game.places[PLAYER]) === 0;

    if (isPlace) {
      goToTable();
    }

    return isPlace;
  },

  clickFurniture({ type }) {
    if (type === TABLE_TYPE) {
      goToTable();
    }

    return type === TABLE_TYPE;
  },

  listLitTiles: () => (game && !game.match ? [{ tile: game.places[PLAYER], colour: PLACE_COLOUR }] : []),
  getCloseUp: () => (game?.match ? CLOSE_UP : null),
};
