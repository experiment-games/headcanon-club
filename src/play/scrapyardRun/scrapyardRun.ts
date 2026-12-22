import { texts } from '../../languages/texts';
import { createRandom, randomBelow } from '../../random';
import { playBlip, playErrorBlip, playSlide } from '../../sound';
import type { Furniture, Placement, Point3D, Room } from '../../types';
import { player, walkTo } from '../../world/characters';
import { getFacing } from '../../world/pathfinding';
import { createFurniture } from '../../world/room';
import { createShape } from '../../world/roomShapes';
import { clock, createRoom, inventorsYard, room } from '../../world/state';
import type { Activity, Figure, Marker } from '../activity';
import { walkToStation } from '../carrying';
import { findGoal, getProgress } from '../collection';
import { showEffect } from '../effects';
import { play } from '../playState';
import { BIG_FRAME_COUNTS, type BigPose, MOST_BIG_LOOSE_BOLTS } from './bigRobot';
import { createDungeon, type Dungeon } from './dungeon';
import {
  canBeTapped,
  countChambers,
  countHeldParts,
  countRobots,
  type FlyingPart,
  getPartPoint,
  getRepairShare,
  getStunShare,
  isAtExit,
  isCheering,
  isStunned,
  listAwakeRobots,
  listWarnings,
  PARTS_PER_PIECE,
  resetRun,
  type Robot,
  run,
  startDungeon,
  tapRobot,
  updateRun,
} from './run';
import { BIG_SIZE, getBigRobotSprite, getSparePartSprite, getTangledSprite, PART_SIZE, TANGLED_SIZE } from './sprites';
import { TANGLED_FRAME_COUNTS, type TangledPose } from './tangledRobot';
import { drawWarningSpot } from './warnings';

// A run through a map of the scrapyard that is new every time: a few chambers with little robots, and then an arena
// with a big robot, after which a new run starts on a new map. The maps belong to the run alone, so it goes on there.
// A swirl gate in the inventors yard leads into the maze. The player comes out of a swirl gate, which closes behind them. The gate in the arena opens once the big robot is
// happy, and a click on it or on the spot in front of it takes the player through to the next map.

/** How many frames the robots show each second. */
const FRAMES_PER_SECOND = 6;

/** The colour of the exit once it is open. */
const EXIT_COLOUR = '#9fe7c4';

/** How high the bar above the big robot is, in pixels: right above its head, below its steam and raised arms. */
const BIG_BAR_HEIGHT = 66;

/** How long the progress of the blueprint shows above the player after they caught a part, in seconds. */
const PROGRESS_SECONDS = 1.6;

/** How long the gate that the player came out of stays open, in seconds. */
const ENTRY_GATE_SECONDS = 1.2;

/** How long the exit gate is open before an arrow points at it, for a player who doesn't see what to do, in seconds. */
const EXIT_HINT_SECONDS = 3;

/** How high the marker above a swirl gate is, in pixels: just above the cog on top. */
const GATE_MARKER_HEIGHT = 88;

const GATE_TYPE = 'swirlGate';

/** The map that the player is in or on the way to, and whether its robots are there yet. */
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

let current: RunMap | null = null;

/** Every map that the run made, so that the run goes on in them. */
const runRooms = new WeakSet<Room>();
let roomCount = 0;

function createRunMap(): RunMap {
  const dungeon = createDungeon(createRandom(randomBelow(2 ** 31)), countChambers(), countRobots());
  roomCount++;
  const newRoom = createRoom(createShape(`scrapyardRun${roomCount}`, dungeon.shape), 0, 0, inventorsYard.fixedHour);
  newRoom.name = texts.activities.scrapyardRun.name;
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

/** Walks into the swirl gate of the inventors yard and through it to a new map, or goes there right away without one. */
function enterMaze(): void {
  const gate = room === inventorsYard ? room.furniture.find(({ type }) => type === GATE_TYPE) : undefined;

  if (!gate) {
    goToNewMap();

    return;
  }

  walkToStation(gate, () => {
    if (play.activity === SCRAPYARD_RUN && !current) {
      showEffect(player, 'star');
      playSlide(440, 1320, 0.35, 0.08);
      goToNewMap();
    }
  });
}

/** The piece in the current map that was placed as a gate. */
function findGate(map: RunMap, [type, x, y]: Placement): Furniture | undefined {
  return map.room.furniture.find((piece) => piece.type === type && piece.x === x && piece.y === y);
}

function isOpen(gate: Furniture | undefined): boolean {
  return gate?.state === 1;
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

/** Opens the exit gate once the big robot is happy, with a swirl and a sound that goes up. */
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

function getFrame(robot: Robot, count: number): number {
  return Math.floor(robot.clock * FRAMES_PER_SECOND) % count;
}

/** Robots blink now and then, each at their own moment. */
function isBlinking(robot: Robot): boolean {
  return (robot.clock + robot.id) % 4 < 0.15;
}

function getSmallPose(robot: Robot): TangledPose {
  switch (robot.state) {
    case 'asleep':
      return 'follow';
    case 'roam':
      return robot.path.length ? 'roam' : 'follow';
    case 'leap':
      return 'zoom';
    case 'stay':
    case 'follow':
      return isCheering(robot) ? 'happy' : 'follow';
    default:
      return robot.state;
  }
}

function getBigPose({ state, age }: Robot): BigPose {
  switch (state) {
    case 'asleep':
    case 'roam':
    case 'follow':
    case 'stay':
      return 'idle';
    case 'leap':
      return 'stomp';
    case 'dizzy':
      // It comes down after its stomp, before it gets dizzy.
      return age < 0.4 ? 'stomp' : 'dizzy';
    default:
      return state;
  }
}

function createRobotFigure(robot: Robot): Figure {
  const { id, x, y, facing, looseBolts, isBig } = robot;
  // Robots that were fixed never stand in the way of a tap on one that isn't.
  const ignoresClicks = !canBeTapped(robot);

  if (isBig) {
    const pose = getBigPose(robot);
    const stance = { pose, frame: getFrame(robot, BIG_FRAME_COUNTS[pose]), looseBolts, isBlinking: isBlinking(robot) };
    const sprite = getBigRobotSprite(facing, stance);
    const isBeingFixed = robot.state !== 'asleep' && robot.state !== 'follow' && robot.state !== 'stay';
    const bar = isBeingFixed ? getRepairShare(robot) : undefined;

    const { feetX, feetY } = BIG_SIZE;

    return {
      id,
      sprite,
      feetX,
      feetY,
      x,
      y,
      z: 0,
      ignoresClicks,
      bar,
      barHeight: BIG_BAR_HEIGHT,
      barIcon: 'wrench',
      barSections: MOST_BIG_LOOSE_BOLTS,
    };
  }

  const pose = getSmallPose(robot);
  const stance = {
    pose,
    frame: getFrame(robot, TANGLED_FRAME_COUNTS[pose]),
    looseBolts,
    isBlinking: isBlinking(robot),
  };
  const lift = robot.state === 'leap' ? Math.sin(Math.min(1, robot.age / 0.35) * Math.PI) * 8 : 0;
  const sprite = getTangledSprite(robot.look, facing, stance);

  return { id, sprite, feetX: TANGLED_SIZE.feetX, feetY: TANGLED_SIZE.feetY, x, y, z: lift, ignoresClicks };
}

function createPartFigure(part: FlyingPart): Figure {
  const { point, frame } = getPartPoint(part);

  return {
    id: part.id,
    sprite: getSparePartSprite(part.part, frame),
    feetX: PART_SIZE.feetX,
    feetY: PART_SIZE.feetY,
    x: point.x,
    y: point.y,
    z: point.z,
    ignoresClicks: true,
  };
}

function isInRun(): boolean {
  return current?.room === room;
}

export const SCRAPYARD_RUN: Activity = {
  id: 'scrapyardRun',
  name: texts.activities.scrapyardRun.name,
  icon: 'wrench',
  group: 'game',
  hint: texts.activities.scrapyardRun.hint,
  countIcon: 'robot',
  countLabel: texts.activities.scrapyardRun.countLabel,
  home: inventorsYard,
  stepsPerGoal: PARTS_PER_PIECE,

  startsAt: GATE_TYPE,

  start() {
    resetRun();
    enterMaze();
  },

  stop() {
    if (isInRun()) {
      play.trip = { room: inventorsYard, tile: inventorsYard.shape.door };
    }

    countHeldParts(SCRAPYARD_RUN);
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
      startDungeon(current.dungeon);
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

    return [...run.robots.map(createRobotFigure), ...run.parts.map(createPartFigure)];
  },

  clickFigure: (id) => isInRun() && tapRobot(id),

  clickFurniture(furniture) {
    if (current) {
      return isInRun() && useGate(current, furniture);
    }

    // The player went somewhere else on the way to the gate in the yard.
    if (furniture.type === GATE_TYPE && room === inventorsYard) {
      enterMaze();

      return true;
    }

    return false;
  },

  clickTile(tile) {
    const robot = listAwakeRobots().find(({ x, y }) => Math.round(x) === tile.x && Math.round(y) === tile.y);

    return isInRun() && robot !== undefined && tapRobot(robot.id);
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

    return [...listGateMarkers(current), ...listPlayerMarkers()];
  },

  listLitTiles: () => (isInRun() && run.isDone && current ? [{ tile: current.dungeon.exit, colour: EXIT_COLOUR }] : []),

  listSights(): Point3D[] {
    if (!isInRun() || !current) {
      return [];
    }

    const robots = listAwakeRobots().map(({ x, y }) => ({ x: x + 0.5, y: y + 0.5, z: 0 }));
    const { exit } = current.dungeon;

    return run.isDone ? [...robots, { x: exit.x + 0.5, y: exit.y + 0.5, z: 0 }] : robots;
  },
};

/**
 * The open exit gate, which can be clicked from anywhere: its marker waits at the edge of the screen. An arrow points at
 * it if the player doesn't go there for a while.
 */
function listGateMarkers(map: RunMap): Marker[] {
  const gate = findGate(map, map.dungeon.exitGate);

  if (!gate || !isOpen(gate) || map.exitOpenedAt === null) {
    return [];
  }

  const hasArrow = !map.isLeaving && clock.now - map.exitOpenedAt > EXIT_HINT_SECONDS;

  return [{ target: gate, icon: 'swirlGate', kind: 'source', height: GATE_MARKER_HEIGHT, hasArrow }];
}

/** How long the player is dizzy, or else how far the blueprint is for a moment after they caught a part. */
function listPlayerMarkers(): Marker[] {
  if (isStunned()) {
    // The player is dizzy and can't tighten bolts, and sees how long that lasts.
    return [{ target: player, icon: 'spiral', kind: 'source', progress: getStunShare(), staysInPlace: true }];
  }

  const isRecent = clock.now - run.lastCatchAt < PROGRESS_SECONDS;

  if (!isRecent || !findGoal(SCRAPYARD_RUN)) {
    return [];
  }

  const progress = Math.min(1, (getProgress(SCRAPYARD_RUN) + run.heldParts) / PARTS_PER_PIECE);

  return [{ target: player, icon: 'cog', kind: 'source', progress, staysInPlace: true }];
}

/** For tests: whether the robots of the map that the player is in are there. */
export function isMapReady(): boolean {
  return Boolean(current?.isStarted && isInRun());
}
