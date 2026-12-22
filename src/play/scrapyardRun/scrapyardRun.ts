import { texts } from '../../languages/texts';
import { pickRandom } from '../../random';
import { inventorsYard } from '../../world/state';
import type { Figure } from '../activity';
import { createMazeActivity } from '../maze/mazeActivity';
import { type Creature, getHelpShare, isCheering, type MazeKind } from '../maze/run';
import { BIG_FRAME_COUNTS, type BigPose, MOST_BIG_LOOSE_BOLTS } from './bigRobot';
import { SPARE_PARTS } from './spareParts';
import { BIG_SIZE, getBigRobotSprite, getSparePartSprite, getTangledSprite, PART_SIZE, TANGLED_SIZE } from './sprites';
import { SCRAPYARD_STYLE } from './style';
import { type BodyForm, TANGLED_FRAME_COUNTS, type TangledLook, type TangledPose } from './tangledRobot';

// The scrapyard maze, behind a swirl gate in the inventors yard. Its little robots have their wires crossed, and the
// player tightens their loose bolts by hand while they are dizzy. The big robot drops a bolt for every few taps. The
// robots shake out spare parts, which fill a blueprint.

/** How many frames the robots show each second. */
const FRAMES_PER_SECOND = 6;

/** How high the bar above the big robot is, in pixels: right above its head, below its steam and raised arms. */
const BIG_BAR_HEIGHT = 66;

const BODIES: BodyForm[] = ['can', 'box', 'ball'];
const PAINTS = ['#2fa59a', '#e4503f', '#f8ecd2', '#7b6fd0', '#5ec8ff', '#9fd356'];
const TRIMS = ['#e0a63c', '#a3abc4', '#d97a4a', '#f7d583'];
const LENSES = ['#bfefff', '#ffe27a', '#9fe7c4', '#ffc2e0'];

const ROBOTS: MazeKind = {
  reach: { small: 1, big: 2 },
  bigMarks: MOST_BIG_LOOSE_BOLTS,
  partKinds: SPARE_PARTS.length,
  createLook: (): TangledLook => ({
    body: pickRandom(BODIES),
    paint: pickRandom(PAINTS),
    trim: pickRandom(TRIMS),
    lens: pickRandom(LENSES),
  }),
};

function getFrame(robot: Creature, count: number): number {
  return Math.floor(robot.clock * FRAMES_PER_SECOND) % count;
}

/** Robots blink now and then, each at their own moment. */
function isBlinking(robot: Creature): boolean {
  return (robot.clock + robot.id) % 4 < 0.15;
}

function getSmallPose(robot: Creature): TangledPose {
  switch (robot.state) {
    case 'asleep':
      return 'follow';
    case 'roam':
      return robot.path.length ? 'roam' : 'follow';
    case 'leap':
      return 'zoom';
    case 'dazed':
      return 'dizzy';
    case 'stay':
    case 'follow':
      return isCheering(robot) ? 'happy' : 'follow';
    default:
      return robot.state;
  }
}

function getBigPose({ state, age }: Creature): BigPose {
  switch (state) {
    case 'asleep':
    case 'roam':
    case 'follow':
    case 'stay':
      return 'idle';
    case 'leap':
      return 'stomp';
    case 'dazed':
      // It comes down after its stomp, before it gets dizzy.
      return age < 0.4 ? 'stomp' : 'dizzy';
    default:
      return state;
  }
}

function createRobotFigure(robot: Creature, ignoresClicks: boolean): Figure {
  const { id, x, y, facing, marks, isBig } = robot;

  if (isBig) {
    const pose = getBigPose(robot);
    const stance = {
      pose,
      frame: getFrame(robot, BIG_FRAME_COUNTS[pose]),
      looseBolts: marks,
      isBlinking: isBlinking(robot),
    };
    const isBeingFixed = robot.state !== 'asleep' && robot.state !== 'follow' && robot.state !== 'stay';

    return {
      id,
      sprite: getBigRobotSprite(facing, stance),
      feetX: BIG_SIZE.feetX,
      feetY: BIG_SIZE.feetY,
      x,
      y,
      z: 0,
      ignoresClicks,
      bar: isBeingFixed ? getHelpShare(robot) : undefined,
      barHeight: BIG_BAR_HEIGHT,
      barIcon: 'wrench',
      barSections: MOST_BIG_LOOSE_BOLTS,
    };
  }

  const pose = getSmallPose(robot);
  const stance = {
    pose,
    frame: getFrame(robot, TANGLED_FRAME_COUNTS[pose]),
    looseBolts: marks,
    isBlinking: isBlinking(robot),
  };
  const lift = robot.state === 'leap' ? Math.sin(Math.min(1, robot.age / 0.35) * Math.PI) * 8 : 0;
  const sprite = getTangledSprite(robot.look as TangledLook, facing, stance);

  return { id, sprite, feetX: TANGLED_SIZE.feetX, feetY: TANGLED_SIZE.feetY, x, y, z: lift, ignoresClicks };
}

const { activity, isMapReady } = createMazeActivity({
  id: 'scrapyardRun',
  name: texts.activities.scrapyardRun.name,
  icon: 'wrench',
  hint: texts.activities.scrapyardRun.hint,
  countIcon: 'robot',
  countLabel: texts.activities.scrapyardRun.countLabel,
  home: inventorsYard,
  style: SCRAPYARD_STYLE,
  homeGate: 'swirlGate',
  kind: ROBOTS,
  partIcon: 'cog',
  // Just above the cog on top of the swirl gate.
  gateMarker: { icon: 'swirlGate', height: 88 },
  createCreatureFigure: createRobotFigure,
  getPartLook: (part, frame) => ({
    sprite: getSparePartSprite(SPARE_PARTS[part], frame),
    feetX: PART_SIZE.feetX,
    feetY: PART_SIZE.feetY,
  }),
});

export const SCRAPYARD_RUN = activity;

/** For tests: whether the robots of the map that the player is in are there. */
export { isMapReady };
