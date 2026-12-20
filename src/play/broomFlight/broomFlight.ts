import { texts } from '../../languages/texts';
import { getDarkness, getSky } from '../../rendering/sky';
import { playBlip } from '../../sound';
import type { Furniture, Point } from '../../types';
import { player, walkTo } from '../../world/characters';
import { season } from '../../world/season';
import { castle, clock, room } from '../../world/state';
import type { Activity, CloseUp } from '../activity';
import { countMistake, getCurrentEase } from '../challenge';
import { completeTask } from '../completeTask';
import { play } from '../playState';
import { drawFlight } from './drawFlight';
import { createFlight, type Flight, start, steerTo, updateFlight } from './flight';
import { FOCUS, PICTURE, unproject } from './paint';

// The player takes off from the circle in the yard of the castle, and flies over the lake through rings of cloud.

const CIRCLE_TYPE = 'broomCircle';
const PLACE_COLOUR = '#ffc94d';

/** The middle of the circle, in tiles from its corner. */
const MIDDLE = 2;

/** How far the keys steer, in pixels per second. */
const KEY_SPEED = 85;

/** The sound of a ring, which gets higher with every one. */
const FIRST_NOTE = 520;
const NOTE_STEP = 1.12;

/** Null until the player is in the circle. */
let flight: Flight | null = null;

function getPlace({ x, y }: Furniture): Point {
  return { x: x + MIDDLE, y: y + MIDDLE };
}

function findPlace(): Point | null {
  const circle = room.furniture.find(({ type }) => type === CIRCLE_TYPE);

  return circle ? getPlace(circle) : null;
}

function isAt(place: Point | null, { x, y }: Point): boolean {
  return place?.x === x && place.y === y;
}

function goToCircle(): void {
  const place = findPlace();

  if (!place || flight) {
    return;
  }

  walkTo(player, place.x, place.y, {
    onArrive() {
      if (play.activity === BROOM_FLIGHT && isAt(place, player)) {
        flight = createFlight(getCurrentEase());
      }
    },
  });
}

/** Does something with the flight, if the player is in the air. */
function withFlight(act: (currentFlight: Flight) => void): void {
  if (flight) {
    act(flight);
  }
}

const CLOSE_UP: CloseUp = {
  picture: PICTURE,
  focus: FOCUS,
  isBestSideways: true,
  keySpeed: KEY_SPEED,
  draw(context, view) {
    const { hour, now } = clock;
    const look = {
      flyer: player.look,
      sky: getSky(hour),
      hour,
      darkness: getDarkness(hour),
      hasSnow: season.isWinter,
      now,
    };
    withFlight((currentFlight) => drawFlight(context, currentFlight, { view, ...look }));
  },
  pointAt: (point) => withFlight((currentFlight) => steerTo(currentFlight, unproject(point))),
  moveBy(distance) {
    const { x, y } = unproject(distance);
    withFlight((currentFlight) =>
      steerTo(currentFlight, { x: currentFlight.target.x + x, y: currentFlight.target.y + y }),
    );
  },
  press: () => withFlight(start),
  isWaiting: () => flight?.isStarted === false,
};

export const BROOM_FLIGHT: Activity = {
  id: 'broomFlight',
  name: texts.activities.broomFlight.name,
  icon: 'broom',
  group: 'sport',
  hint: texts.activities.broomFlight.hint,
  countIcon: 'broom',
  countLabel: texts.activities.broomFlight.countLabel,
  home: castle,
  startsAt: CIRCLE_TYPE,
  start: goToCircle,

  stop() {
    flight = null;
  },

  update(seconds) {
    if (!flight) {
      return;
    }

    for (const event of updateFlight(flight, getCurrentEase(), seconds)) {
      if (event === 'finished') {
        completeTask();
      } else if (event === 'missed') {
        countMistake();
        playBlip(200, 0.09);
      } else {
        playBlip(FIRST_NOTE * NOTE_STEP ** flight.hitCount, 0.09);
      }
    }
  },

  clickTile(tile) {
    const isPlace = isAt(findPlace(), tile);

    if (isPlace) {
      goToCircle();
    }

    return isPlace;
  },

  clickFurniture({ type }) {
    if (type === CIRCLE_TYPE) {
      goToCircle();
    }

    return type === CIRCLE_TYPE;
  },

  listLitTiles() {
    const place = findPlace();

    return place && !flight ? [{ tile: place, colour: PLACE_COLOUR }] : [];
  },

  getCloseUp: () => (flight ? CLOSE_UP : null),
};
