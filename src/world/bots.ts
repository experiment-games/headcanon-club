import { showBotLine } from '../chat/bubbles';
import { CATALOGUE } from '../furniture/catalogue';
import { showEffect } from '../play/effects';
import { isPlaying, play } from '../play/playState';
import { pickRandom, randomBelow } from '../random';
import type { Character, Furniture, Point } from '../types';
import { listBuildings, visitBuilding } from './buildingVisits';
import { sitOn, walkTo } from './characters';
import { STRAIGHT_DIRECTIONS } from './pathfinding';
import { findPublicRoom } from './publicRooms';
import { getSeatTiles, isInsideRoom } from './room';
import { isStepLevel } from './roomShapes';
import { doTrick, slideAlong } from './skating';
import { room, tileMaps } from './state';

/** How often a little dragon has a hiccup before it goes somewhere. */
const HICCUP_CHANCE = 0.35;

function moveVacuum(vacuum: Character): void {
  const directions = STRAIGHT_DIRECTIONS.filter(([deltaX, deltaY]) => {
    const x = vacuum.x + deltaX;
    const y = vacuum.y + deltaY;

    return isInsideRoom(x, y) && !tileMaps.solid[y][x] && isStepLevel(room.shape, vacuum, { x, y });
  });

  if (directions.length) {
    const { lastDirection } = vacuum;
    const keepsGoing = lastDirection && Math.random() < 0.7 && directions.includes(lastDirection);
    const direction = keepsGoing ? lastDirection : pickRandom(directions);
    vacuum.lastDirection = direction;
    vacuum.path = [{ x: vacuum.x + direction[0], y: vacuum.y + direction[1] }];
  }

  vacuum.thinkDelay = 0.75 + Math.random() * 0.6;
}

/** Little dragons have the hiccups, and every hiccup comes with a flame. */
function hiccup(dragon: Character): void {
  showEffect(dragon, 'flame');

  if (!isPlaying()) {
    showBotLine(dragon, 'dragon');
  }
}

/** Goes to a free bed or somewhere close by, and sits there for a while. */
function moveAnimal(animal: Character): void {
  if (animal.animal?.species === 'dragon' && Math.random() < HICCUP_CHANCE) {
    hiccup(animal);
  }

  const isFree = ({ x, y }: Point) => !room.characters.some((other) => other.x === x && other.y === y);
  const freeBeds = room.furniture.filter((furniture) => CATALOGUE[furniture.type].isPetSpot && isFree(furniture));
  const nearbyTile = { x: animal.x - 2 + randomBelow(5), y: animal.y - 2 + randomBelow(5) };
  const target = freeBeds.length && Math.random() < 0.5 ? pickRandom(freeBeds) : nearbyTile;

  if (isInsideRoom(target.x, target.y) && !tileMaps.solid[target.y][target.x] && isFree(target)) {
    walkTo(animal, target.x, target.y);
  }

  animal.thinkDelay = 4 + Math.random() * 8;
}

function tendBar(bartender: Character): void {
  if (!isPlaying() && Math.random() < 0.35) {
    showBotLine(bartender, 'bar');
  }

  bartender.thinkDelay = 9 + Math.random() * 10;
}

function isDanceFloor({ type }: Furniture): boolean {
  return CATALOGUE[type].isDanceFloor ?? false;
}

function goDancing(guest: Character): void {
  const tile = pickRandom(room.furniture.filter(isDanceFloor));

  walkTo(guest, tile.x, tile.y, {
    onArrive: () => {
      guest.gesture = 'dance';
    },
  });

  if (Math.random() < 0.3) {
    showBotLine(guest, 'music');
  }

  guest.thinkDelay = 9 + Math.random() * 8;
}

function goSomewhere(guest: Character): void {
  walkTo(guest, randomBelow(room.shape.width), randomBelow(room.shape.depth));
  guest.thinkDelay = 4 + Math.random() * 5;
}

/** Slides along a rail, or turns around in the air on the way to somewhere else. */
function showTrick(guest: Character): void {
  const rails = room.furniture.filter(({ type }) => CATALOGUE[type].isRail);

  if (!rails.length || !slideAlong(guest, pickRandom(rails))) {
    goSomewhere(guest);
  }

  doTrick(guest);
  guest.thinkDelay = 1 + Math.random() * 3;
}

function findSeat(guest: Character): void {
  const freeSeats = room.furniture.filter((furniture) =>
    getSeatTiles(furniture).some((_tile, i) => !furniture.occupants[i]),
  );
  const isSittingDown = freeSeats.length > 0 && sitOn(guest, pickRandom(freeSeats));
  guest.thinkDelay = isSittingDown ? 10 + Math.random() * 10 : 2;
}

function makeConversation(guest: Character): void {
  // Small talk would cover what the player has to see.
  if (!isPlaying()) {
    showBotLine(guest, findPublicRoom(room)?.smallTalk ?? 'general');
  }

  guest.thinkDelay = 5 + Math.random() * 6;
}

function chooseGuestAction(guest: Character): void {
  const choice = Math.random();

  // There is nothing to do up there but to enjoy the view.
  if (guest.isFlying) {
    (choice < 0.8 ? goSomewhere : makeConversation)(guest);

    return;
  }

  if (guest.isSkating && choice < 0.75) {
    showTrick(guest);

    return;
  }

  const canDance = room.musicOn && !play.activity?.needsDanceFloor && room.furniture.some(isDanceFloor);

  if (canDance && choice < 0.5) {
    goDancing(guest);
  } else if (choice < 0.2 && listBuildings().length > 0) {
    visitBuilding(guest);
  } else if (choice < 0.6) {
    goSomewhere(guest);
  } else if (choice < 0.8) {
    findSeat(guest);
  } else {
    makeConversation(guest);
  }
}

/** Decides what a bot does next, and how long it takes until it decides again. */
export function chooseBotAction(bot: Character): void {
  if (bot.kind === 'vacuum') {
    moveVacuum(bot);
  } else if (bot.kind === 'animal') {
    moveAnimal(bot);
  } else if (bot.role === 'bartender') {
    tendBar(bot);
  } else if (bot.role === 'runner') {
    makeConversation(bot);
  } else if (bot.role !== 'customer') {
    chooseGuestAction(bot);
  }
}
