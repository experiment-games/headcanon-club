import type { IconName } from '../../drawing/icons';
import { createRandom, randomBelow } from '../../random';
import { playBlip, playErrorBlip, playSlide } from '../../sound';
import type { Furniture, Placement, Point3D, Room } from '../../types';
import { player, walkTo } from '../../world/characters';
import { getFacing } from '../../world/pathfinding';
import { createFurniture } from '../../world/room';
import { createShape } from '../../world/roomShapes';
import { clock, createRoom, room } from '../../world/state';
import type { Activity, Figure, Marker } from '../activity';
import { walkToStation } from '../carrying';
import { findGoal, getProgress } from '../collection';
import { showEffect } from '../effects';
import { play } from '../playState';
import { createDungeon, type Dungeon, type MazeStyle } from './dungeon';
import {
  canBeTapped,
  countChambers,
  countCreatures,
  countHeldParts,
  type Creature,
  type FlyingPart,
  getPartPoint,
  getStunShare,
  getTossPoint,
  isAtExit,
  isStunned,
  listAwakeCreatures,
  listWarnings,
  type MazeKind,
  PARTS_PER_PIECE,
  resetRun,
  run,
  startDungeon,
  tapCreature,
  type Toss,
  updateRun,
} from './run';
import { drawWarningSpot } from './warnings';

// A run through a map of a maze that is new every time: a few chambers with little creatures, and then an arena with a
// big creature, after which a new run starts on a new map. The maps belong to the run alone, so it goes on there. A
// gate in the home of the maze leads into it. The player comes out of a gate, which closes behind them. The gate in the
// arena opens once the big creature is happy, and a click on it or on the spot in front of it takes the player through
// to the next map.

/** The colour of the exit once it is open. */
const EXIT_COLOUR = '#9fe7c4';

/** How long the progress of the piece shows above the player after they caught a part, in seconds. */
const PROGRESS_SECONDS = 1.6;

/** How long the gate that the player came out of stays open, in seconds. */
const ENTRY_GATE_SECONDS = 1.2;

/** How long the exit gate is open before an arrow points at it, for a player who doesn't see what to do, in seconds. */
const EXIT_HINT_SECONDS = 3;

/** What a sprite needs to be drawn as a figure at a point. */
type Look = Pick<Figure, 'sprite' | 'feetX' | 'feetY'>;

/**
 * What a maze is: what the player sees in the menus, where it starts, what it is made of, and what its creatures do.
 */
export interface MazeDefinition extends Pick<
  Activity,
  'id' | 'name' | 'icon' | 'hint' | 'countIcon' | 'countLabel' | 'home'
> {
  style: MazeStyle;
  /** The piece in the home of the maze that leads into it, which the player walks to and goes through. */
  homeGate: string;
  kind: MazeKind;
  /** The icon above the player that shows how far the piece is that they collect. */
  partIcon: IconName;
  /** The icon above the open exit gate, and how high it is in pixels. */
  gateMarker: { icon: IconName; height: number };
  /** The figure of a creature. Those that can't be tapped never stand in the way of a tap on one that can. */
  createCreatureFigure: (creature: Creature, ignoresClicks: boolean) => Figure;
  /** What a part of one of the kinds looks like in a frame of its tumble. */
  getPartLook: (part: number, frame: number) => Look;
  /** What the help looks like that the player tosses to a creature. */
  getTossLook?: (toss: Toss) => Look;
}

/** The map that the player is in or on the way to, and whether its creatures are there yet. */
interface RunMap {
  room: Room;
  dungeon: Dungeon;
  isStarted: boolean;
  /** When the player came out of the entry gate, in the time of the clock. */
  arrivedAt: number;
  /** When the exit gate opened, or null while it is closed. */
  exitOpenedAt: number | null;
  /** Whether the player clicked the open exit gate, so it needs no arrow any more. */
  isLeaving: boolean;
}

/** The piece in a map that was placed as a gate. */
function findGate(map: RunMap, [type, x, y]: Placement): Furniture | undefined {
  return map.room.furniture.find((piece) => piece.type === type && piece.x === x && piece.y === y);
}

function isOpen(gate: Furniture): boolean {
  return gate.state === 1;
}

/** Closes the gate that the player came out of, a moment after they came out. */
function closeEntryGate(map: RunMap): void {
  const gate = findGate(map, map.dungeon.entryGate);

  if (gate && isOpen(gate) && clock.now - map.arrivedAt > ENTRY_GATE_SECONDS) {
    gate.state = 0;
    showEffect(gate, 'puff');
    playBlip(196, 0.12);
  }
}

/** Opens the exit gate once the big creature is happy, with stars and a sound that goes up. */
function openExitGate(map: RunMap): void {
  const gate = findGate(map, map.dungeon.exitGate);

  if (gate && !isOpen(gate) && run.isDone) {
    gate.state = 1;
    map.exitOpenedAt = clock.now;
    showEffect(gate, 'star', 3);
    playSlide(330, 990, 0.7, 0.08);
  }
}

/** Walks through the exit gate if it is open, or shows that a gate is locked. Returns whether a gate was clicked. */
function useGate(map: RunMap, furniture: Furniture): boolean {
  const exitGate = findGate(map, map.dungeon.exitGate);

  if (furniture !== exitGate && furniture !== findGate(map, map.dungeon.entryGate)) {
    return false;
  }

  if (furniture === exitGate && isOpen(exitGate)) {
    const { exit } = map.dungeon;
    map.isLeaving = walkTo(player, exit.x, exit.y);
  } else {
    showEffect(furniture, 'padlock');
    playErrorBlip();
  }

  return true;
}

/** The open exit gate, which can be clicked from anywhere: its marker waits at the edge of the screen. */
function listGateMarkers(map: RunMap, { icon, height }: MazeDefinition['gateMarker']): Marker[] {
  const gate = findGate(map, map.dungeon.exitGate);

  if (!gate || !isOpen(gate) || map.exitOpenedAt === null) {
    return [];
  }

  // An arrow points at it if the player doesn't go there for a while.
  const hasArrow = !map.isLeaving && clock.now - map.exitOpenedAt > EXIT_HINT_SECONDS;

  return [{ target: gate, icon, kind: 'source', height, hasArrow }];
}

/** Places a figure with a look at a point. */
function createFigure(id: number, look: Look, { x, y, z }: Point3D): Figure {
  return { id, ...look, x, y, z, ignoresClicks: true };
}

/** A maze as an activity, and for tests whether the creatures of the map that the player is in are there. */
export function createMazeActivity(maze: MazeDefinition): { activity: Activity; isMapReady: () => boolean } {
  const { id, home, style, kind } = maze;
  let current: RunMap | null = null;

  /** Every map that the run made, so that the run goes on in them. */
  const runRooms = new WeakSet<Room>();
  let roomCount = 0;

  const isInRun = () => current?.room === room;

  function createRunMap(): RunMap {
    const dungeon = createDungeon(createRandom(randomBelow(2 ** 31)), countChambers(), countCreatures(), style);
    roomCount++;
    const newRoom = createRoom(createShape(`${id}${roomCount}`, dungeon.shape), 0, 0, home.fixedHour);
    newRoom.name = maze.name;
    newRoom.furniture = dungeon.furniture.map(createFurniture);
    runRooms.add(newRoom);

    return { room: newRoom, dungeon, isStarted: false, arrivedAt: 0, exitOpenedAt: null, isLeaving: false };
  }

  /** Makes a new map and takes the player to its door, looking away from the gate that they come out of. */
  function goToNewMap(): void {
    current = createRunMap();
    const [x, y] = current.dungeon.shape.door;
    const [, gateX, gateY, rotation] = current.dungeon.entryGate;
    // The middle of the gate is one spot along the wall from its corner.
    const middle = rotation === 0 ? { x: gateX, y: gateY + 1 } : { x: gateX + 1, y: gateY };
    play.trip = { room: current.room, tile: { x, y }, facing: getFacing(x - middle.x, y - middle.y) };
  }

  /** Walks into the gate in the home of the maze and through it to a new map, or goes there right away without one. */
  function enterMaze(): void {
    const gate = room === home ? room.furniture.find(({ type }) => type === maze.homeGate) : undefined;

    if (!gate) {
      goToNewMap();

      return;
    }

    walkToStation(gate, () => {
      if (play.activity === activity && !current) {
        showEffect(player, 'star');
        playSlide(440, 1320, 0.35, 0.08);
        goToNewMap();
      }
    });
  }

  /** How long the player is dizzy, or else how far the piece is for a moment after they caught a part. */
  function listPlayerMarkers(): Marker[] {
    if (isStunned()) {
      // The player is dizzy and can't help, and sees how long that lasts.
      return [{ target: player, icon: 'spiral', kind: 'source', progress: getStunShare(), staysInPlace: true }];
    }

    const isRecent = clock.now - run.lastCatchAt < PROGRESS_SECONDS;

    if (!isRecent || !findGoal(activity)) {
      return [];
    }

    const progress = Math.min(1, (getProgress(activity) + run.heldParts) / PARTS_PER_PIECE);

    return [{ target: player, icon: maze.partIcon, kind: 'source', progress, staysInPlace: true }];
  }

  function createPartFigure(part: FlyingPart): Figure {
    const { point, frame } = getPartPoint(part);

    return createFigure(part.id, maze.getPartLook(part.part, frame), point);
  }

  function listTossFigures(): Figure[] {
    const { getTossLook } = maze;

    return getTossLook ? run.tosses.map((toss) => createFigure(toss.id, getTossLook(toss), getTossPoint(toss))) : [];
  }

  const activity: Activity = {
    id,
    name: maze.name,
    icon: maze.icon,
    group: 'maze',
    hint: maze.hint,
    countIcon: maze.countIcon,
    countLabel: maze.countLabel,
    home,
    stepsPerGoal: PARTS_PER_PIECE,
    startsAt: maze.homeGate,

    start() {
      resetRun();
      enterMaze();
    },

    stop() {
      if (isInRun()) {
        play.trip = { room: home, tile: home.shape.door };
      }

      countHeldParts(activity);
      current = null;
      resetRun();
    },

    update(seconds) {
      if (!current || !isInRun()) {
        return;
      }

      if (!current.isStarted) {
        current.isStarted = true;
        current.arrivedAt = clock.now;
        startDungeon(current.dungeon, kind);
        showEffect(player, 'star');
        playSlide(990, 440, 0.35, 0.06);
      }

      updateRun(seconds);
      closeEntryGate(current);
      openExitGate(current);

      // The helpers stay behind, and a new run starts.
      if (isAtExit()) {
        playSlide(440, 1320, 0.35, 0.08);
        resetRun();
        goToNewMap();
      }
    },

    ownsRoom: (candidate) => runRooms.has(candidate),

    listFigures() {
      if (!isInRun()) {
        return [];
      }

      const creatures = run.creatures.map((creature) => maze.createCreatureFigure(creature, !canBeTapped(creature)));

      return [...creatures, ...run.parts.map(createPartFigure), ...listTossFigures()];
    },

    clickFigure: (figureId) => isInRun() && tapCreature(figureId),

    clickFurniture(furniture) {
      if (current) {
        return isInRun() && useGate(current, furniture);
      }

      // The player went somewhere else on the way to the gate in the home of the maze.
      if (furniture.type === maze.homeGate && room === home) {
        enterMaze();

        return true;
      }

      return false;
    },

    clickTile(tile) {
      const creature = listAwakeCreatures().find(({ x, y }) => Math.round(x) === tile.x && Math.round(y) === tile.y);

      return isInRun() && creature !== undefined && tapCreature(creature.id);
    },

    drawOnFloor(context, corner) {
      if (!isInRun()) {
        return;
      }

      for (const { tile, fill } of listWarnings()) {
        drawWarningSpot(context, (acrossX, acrossY) => corner(tile, acrossX, acrossY), fill);
      }
    },

    listMarkers(): Marker[] {
      if (!isInRun() || !current) {
        return [];
      }

      return [...listGateMarkers(current, maze.gateMarker), ...listPlayerMarkers()];
    },

    listLitTiles: () =>
      isInRun() && run.isDone && current ? [{ tile: current.dungeon.exit, colour: EXIT_COLOUR }] : [],

    listSights(): Point3D[] {
      if (!isInRun() || !current) {
        return [];
      }

      const creatures = listAwakeCreatures().map(({ x, y }) => ({ x: x + 0.5, y: y + 0.5, z: 0 }));
      const { exit } = current.dungeon;

      return run.isDone ? [...creatures, { x: exit.x + 0.5, y: exit.y + 0.5, z: 0 }] : creatures;
    },
  };

  return { activity, isMapReady: () => Boolean(current?.isStarted && isInRun()) };
}
