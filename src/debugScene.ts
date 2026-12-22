import { removeAllBubbles, showBubble } from './chat/bubbles';
import { getContext } from './drawing/canvas';
import { ACTIVITIES } from './play/activityList';
import type { Level } from './play/level';
import { canPlayHere, startActivity, stopActivity } from './play/runActivity';
import { lookAtTile, setZoom, stopPanning } from './rendering/camera';
import { roomCanvas, roomContext } from './rendering/canvases';
import { resizeRoom } from './rendering/renderRoom';
import { createRandom } from './random';
import { travel } from './ui/enterRoom';
import { setMode } from './ui/sidePanel';
import { isTraveling, removePlaceName, startTrip } from './ui/travelScreen';
import type { Mode } from './ui/uiState';
import type { Character, Room } from './types';
import { CATALOGUE } from './furniture/catalogue';
import { findCover, getCharacterName, isOnScreen, listBetween, listSightProblems } from './debugSight';
import { findGuest, placeAt, player, sitOn, updateCharacter } from './world/characters';
import { PUBLIC_ROOMS } from './world/publicRooms';
import { isPassable } from './world/pathfinding';
import { chooseSnow } from './world/season';
import { ownRooms, room } from './world/state';

// Commands that set up a moment in the game exactly, for pictures. tools/picture.js runs them, and they also work in the
// console of the browser. Frames can be held, so that nothing happens until step() moves the game on by a known time.

/** What main.ts lets developers do with the frames. */
export interface FrameControl {
  /** Moves the game on by this many seconds, and draws it. */
  advance(seconds: number): void;
  hold(isHeld: boolean): void;
}

/** tools/picture.js sets this before the page loads, so that the game starts with held frames. */
const START_HELD_KEY = 'headcanon-club.debug.startHeld';

const FRAME_SECONDS = 1 / 60;

/** How long the room may take to open, in milliseconds. It never takes this long, unless something blocks it. */
const READY_TIMEOUT = 30_000;

type Gesture = NonNullable<Character['gesture']>;

/** A part of the room canvas, in its own pixels. */
interface Box {
  left: number;
  top: number;
  width: number;
  height: number;
}

function waitForFrame(): Promise<void> {
  return new Promise((resolve) => requestAnimationFrame(() => resolve()));
}

/** Someone in the current room. "player" is the player, because they can have the same name as a guest. */
function findCharacter(name: string): Character {
  const character = name === 'player' ? player : findGuest(name);

  if (!character) {
    const names = room.characters.filter((other) => !other.isPlayer).map((other) => other.name);
    throw new Error(`Nobody called ${name} is here. Here are: player, ${names.join(', ')}.`);
  }

  return character;
}

/** Keeps a guest where a scene put them, instead of letting them choose what to do next. */
function keepInPlace(character: Character): void {
  if (!character.isPlayer) {
    character.thinkDelay = Infinity;
  }
}

/** A public place by its id, or a room of the player by its number, from 0. */
function findRoom(place: string | number): Room {
  const found = typeof place === 'number' ? ownRooms[place] : PUBLIC_ROOMS.find(({ id }) => id === place)?.room;

  if (!found) {
    const ids = PUBLIC_ROOMS.map(({ id }) => id).join(', ');
    throw new Error(`There is no place ${place}. There are ${ids}, and ${ownRooms.length} rooms of the player.`);
  }

  return found;
}

/** How many free tiles an error about a tile suggests instead. */
const SUGGESTED_TILES = 5;

/** Whether someone can stand on a tile, the same as for walking: inside the room, nothing on it, and nobody else there. */
function isFreeFor(character: Character, x: number, y: number): boolean {
  const isTaken = room.characters.some((other) => other !== character && other.x === x && other.y === y);

  return isPassable(x, y, character.isFlying) && !isTaken;
}

/** The free tiles that are nearest to one, for a scene that asked for one that isn't free. */
function listFreeTilesNear(character: Character, x: number, y: number): string {
  const { width, depth } = room.shape;
  const tiles = Array.from({ length: width * depth }, (_tile, i) => ({ x: i % width, y: Math.floor(i / width) }));

  return tiles
    .filter((tile) => isFreeFor(character, tile.x, tile.y))
    .sort((one, other) => Math.hypot(one.x - x, one.y - y) - Math.hypot(other.x - x, other.y - y))
    .slice(0, SUGGESTED_TILES)
    .map((tile) => `${tile.x}, ${tile.y}`)
    .join('; ');
}

/** Refuses a tile where someone would stand in something, such as a bush, a lamp post or another person. */
function checkTile(character: Character, x: number, y: number): void {
  if (!isFreeFor(character, x, y)) {
    throw new Error(
      `${character.isPlayer ? 'The player' : character.name} can't stand on ${x}, ${y}: it isn't in the room, something ` +
        `stands there, or someone else does. Free tiles nearby: ${listFreeTilesNear(character, x, y)}.`,
    );
  }
}

/** The smallest box around everything that isn't see-through. */
function findFilledBox(): Box {
  const { width, height } = roomCanvas;
  const { data } = roomContext.getImageData(0, 0, width, height);
  let left = width;
  let top = height;
  let right = -1;
  let bottom = -1;

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (data[(y * width + x) * 4 + 3] > 0) {
        left = Math.min(left, x);
        top = Math.min(top, y);
        right = Math.max(right, x);
        bottom = Math.max(bottom, y);
      }
    }
  }

  return right < 0
    ? { left: 0, top: 0, width: 1, height: 1 }
    : { left, top, width: right - left + 1, height: bottom - top + 1 };
}

export function createSceneCommands(frames: FrameControl) {
  let isHeld = false;

  /** Who the scene placed, seated, or let gesture or speak. check() looks at them. */
  const shown = new Set<Character>();

  /** Someone that the scene does something with. */
  const show = (name: string) => {
    const character = findCharacter(name);
    shown.add(character);

    return character;
  };

  const hold = (shouldHold: boolean) => {
    isHeld = shouldHold;
    frames.hold(shouldHold);
  };

  const commands = {
    /** Stops the frames from coming by themselves. Only step() moves the game on then. */
    hold(): void {
      hold(true);
    },

    /** Lets the game go on by itself again. */
    release(): void {
      hold(false);
    },

    /** Holds the frames, and moves the game on by this many seconds, in frames of a 60th of a second. */
    step(seconds = FRAME_SECONDS): void {
      hold(true);

      for (let i = Math.max(1, Math.round(seconds / FRAME_SECONDS)); i > 0; i--) {
        frames.advance(FRAME_SECONDS);
      }
    },

    /** Makes every chance in the game the same each time from here on, for the same number. */
    seed(seed: number): void {
      Math.random = createRandom(seed);
    },

    /** Waits until the room can be seen, without a start screen or a trip in front of it. */
    async ready(): Promise<void> {
      await document.fonts.ready;
      const deadline = performance.now() + READY_TIMEOUT;

      while (isTraveling() || document.getElementById('startScreen')) {
        if (performance.now() > deadline) {
          throw new Error('The room did not open. Is a window of the game open in front of it?');
        }

        if (isHeld) {
          frames.advance(FRAME_SECONDS);
        }

        await waitForFrame();
      }
    },

    /** Takes the player to a place by its id, or to a room of their own by its number, from 0. Waits until they are there. */
    async go(place: string | number, x?: number, y?: number, facing = 0): Promise<void> {
      const destination = findRoom(place);
      stopPanning();
      shown.clear();
      travel({ room: destination, tile: destination.shape.door });
      await commands.ready();

      if (x !== undefined && y !== undefined) {
        commands.put('player', x, y, facing);
      }
    },

    /** Lets it snow outside, or melts the snow. Waits until the land is painted again. */
    async snow(hasSnow: boolean): Promise<void> {
      chooseSnow(hasSnow);

      if (room.shape.isOutdoors && !room.shape.isAlwaysSummer) {
        startTrip(room);
        await commands.ready();
      }
    },

    /** Everyone in the room: where they are, whether they are in the view, and how much of them is behind what. */
    who() {
      return room.characters.map((character) => {
        const { x, y, facing } = character;
        const cover = findCover(character);

        return {
          name: getCharacterName(character),
          x,
          y,
          facing,
          isOnScreen: isOnScreen(character),
          covered: Math.round(cover.share * 100) / 100,
          coveredBy: cover.by,
        };
      });
    },

    /** What stands on the floor between two people: ids of furniture, and names of others. */
    between(one: string, other: string): string[] {
      return listBetween(findCharacter(one), findCharacter(other));
    },

    /**
     * What could be wrong in the picture, in sentences: who is out of view or mostly behind something, and what stands
     * between people who are close together. Looks at these people, or else at those that the scene did something with.
     */
    check(...names: string[]): string[] {
      return listSightProblems(names.length ? names.map(findCharacter) : [...shown]);
    },

    /** Puts someone on a tile, facing 0 to 7 in steps of 45 degrees: 0 is towards the right at the front. They stay there. */
    put(name: string, x: number, y: number, facing = 0): void {
      const character = show(name);
      checkTile(character, x, y);
      placeAt(character, { x, y }, facing);
      keepInPlace(character);
    },

    /** Seats someone on the free seat that is nearest to them of a piece of furniture, by its id. They stay there. */
    sit(name: string, type: string): void {
      if (!CATALOGUE[type]) {
        throw new Error(`There is no furniture ${type}.`);
      }

      const character = show(name);
      const pieces = room.furniture
        .filter((furniture) => furniture.type === type)
        .sort((one, other) => getDistance(character, one) - getDistance(character, other));

      if (!pieces.some((furniture) => sitOn(character, furniture))) {
        throw new Error(`There is no free seat on a ${type} here that ${name} can get to.`);
      }

      // Skips the walk there.
      const seatTile = character.path.at(-1) ?? character;
      Object.assign(character, { x: seatTile.x, y: seatTile.y, path: [], nextTile: null, stepProgress: 0 });
      updateCharacter(character, 0);
      keepInPlace(character);
    },

    /** Lets someone wave, throw, cast, dig, do a trick or dance, until another gesture or a walk. */
    gesture(name: string, gesture: Gesture | null): void {
      Object.assign(show(name), { gesture, gestureUntil: Infinity, animationTime: 0 });
    },

    /** Shows what someone says in a bubble above them. */
    say(name: string, text: string): void {
      showBubble(show(name), text);
    },

    /** Removes every bubble, and the name of the place that the player came to. */
    quiet(): void {
      removeAllBubbles();
      removePlaceName();
    },

    /** Keeps every guest in the room where they are, after the step that they are taking. */
    stay(): void {
      room.characters.forEach(keepInPlace);
    },

    /** Starts an activity by its id, in the room where it is played. */
    start(id: string, level: Level = 'medium'): void {
      const activity = ACTIVITIES.find((other) => other.id === id);

      if (!activity) {
        throw new Error(`There is no activity ${id}. There are ${ACTIVITIES.map((other) => other.id).join(', ')}.`);
      }

      if (!canPlayHere(activity)) {
        throw new Error(`${id} can't be played here. Go to where it is played first.`);
      }

      startActivity(activity, level);
    },

    stop(): void {
      stopActivity();
    },

    /** Opens a panel, such as "build", "you", "play", "unlock", "room" or "map", or closes it for null. */
    open(mode: Mode): void {
      setMode(mode);
    },

    /** Makes every low-resolution pixel this many pixels of the screen large, from 1 to 4. Null for the usual size. */
    zoom(scale: number | null): void {
      setZoom(scale);
      resizeRoom();
    },

    /** Looks at a tile instead of the player. Null looks at the player again. */
    lookAt(x: number | null, y?: number): void {
      if (x === null || y === undefined) {
        stopPanning();
      } else {
        lookAtTile({ x, y });
      }
    },

    /**
     * The room as a PNG, with each of its pixels as one pixel, and without anything on top of it. It is cut to a box, or
     * to what isn't see-through with trim. Returns it as a data URL.
     */
    picture({ trim = false, box }: { trim?: boolean; box?: Box } = {}): string {
      const whole = { left: 0, top: 0, width: roomCanvas.width, height: roomCanvas.height };
      const { left, top, width, height } = box ?? (trim ? findFilledBox() : whole);
      const picture = document.createElement('canvas');
      picture.width = width;
      picture.height = height;
      getContext(picture).drawImage(roomCanvas, -left, -top);

      return picture.toDataURL('image/png');
    },
  };

  if (sessionStorage.getItem(START_HELD_KEY)) {
    hold(true);
  }

  return commands;
}

function getDistance(character: Character, { x, y }: { x: number; y: number }): number {
  return Math.hypot(x - character.x, y - character.y);
}
