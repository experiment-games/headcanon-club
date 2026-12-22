import { texts } from '../../languages/texts';
import { pickRandom } from '../../random';
import { nightCity } from '../../world/state';
import type { Figure } from '../activity';
import { createMazeActivity } from '../maze/mazeActivity';
import { type Creature, getHelpShare, isCheering, type MazeKind } from '../maze/run';
import { BIG_JELLY, BLOB_FRAME_COUNTS, type BlobLook, type BlobPose, JELLY_COLOURS } from './blobs';
import { LOST_THINGS } from './lostThings';
import { SNACKS } from './snacks';
import { BIG_BLOB_SIZE, BLOB_SIZE, getBlobSprite, getLostThingSprite, getSnackSprite, THING_SIZE } from './sprites';
import { TUNNEL_STYLE } from './style';

// The gloop tunnels, the storm drains under the night city, behind a manhole in the street. Its blobs are hungry and
// grumpy, with lost things stuck in their jelly. Right after a bounce, a blob opens its mouth, and the player tosses it
// a snack from a few steps away. Every snack pops a lost thing out, which counts towards a piece to collect.

/** How many frames the blobs show each second. */
const FRAMES_PER_SECOND = 6;

/** How high the bar above the big blob is, in pixels. */
const BIG_BAR_HEIGHT = 62;

/** How many lost things the big blob shows, which it loses one by one while the player feeds it. */
const BIG_THINGS = 5;

const BLOBS: MazeKind = {
  reach: { small: 3, big: 4 },
  toss: { seconds: 0.5, heights: { small: 8, big: 22 } },
  bigMarks: BIG_THINGS,
  partKinds: LOST_THINGS.length,
  createLook: (): BlobLook => ({
    jelly: pickRandom(JELLY_COLOURS),
    things: LOST_THINGS.map((_thing, i) => i).sort(() => Math.random() - 0.5),
  }),
};

function getFrame(blob: Creature, count: number): number {
  return Math.floor(blob.clock * FRAMES_PER_SECOND) % count;
}

/** Blobs blink now and then, each at their own moment. */
function isBlinking(blob: Creature): boolean {
  return (blob.clock + blob.id) % 4 < 0.15;
}

function getPose(blob: Creature): BlobPose {
  switch (blob.state) {
    case 'asleep':
    case 'roam':
      return 'roam';
    case 'dazed':
      return 'aah';
    case 'jolt':
      return 'chomp';
    case 'stay':
    case 'follow':
      return isCheering(blob) ? 'happy' : 'follow';
    default:
      return blob.state;
  }
}

function createBlobFigure(blob: Creature, ignoresClicks: boolean): Figure {
  const { id, x, y, facing, marks, isBig } = blob;
  const pose = getPose(blob);
  const stance = {
    pose,
    frame: getFrame(blob, BLOB_FRAME_COUNTS[pose]),
    thingCount: marks,
    isBlinking: isBlinking(blob),
  };
  const look = blob.look as BlobLook;
  const size = isBig ? BIG_BLOB_SIZE : BLOB_SIZE;
  const sprite = getBlobSprite(isBig ? { ...look, jelly: BIG_JELLY } : look, facing, stance, isBig);
  const figure: Figure = { id, sprite, feetX: size.feetX, feetY: size.feetY, x, y, z: 0, ignoresClicks };

  if (!isBig) {
    return figure;
  }

  const isBeingFed = blob.state !== 'asleep' && blob.state !== 'follow' && blob.state !== 'stay';

  return {
    ...figure,
    bar: isBeingFed ? getHelpShare(blob) : undefined,
    barHeight: BIG_BAR_HEIGHT,
    barIcon: 'noodles',
    barSections: BIG_THINGS,
  };
}

const { activity, isMapReady } = createMazeActivity({
  id: 'gloopTunnels',
  name: texts.activities.gloopTunnels.name,
  icon: 'blob',
  hint: texts.activities.gloopTunnels.hint,
  countIcon: 'blob',
  countLabel: texts.activities.gloopTunnels.countLabel,
  home: nightCity,
  style: TUNNEL_STYLE,
  homeGate: 'manhole',
  kind: BLOBS,
  partIcon: 'heart',
  // Just above the top of the shaft of the ladder.
  gateMarker: { icon: 'ladder', height: 96 },
  createCreatureFigure: createBlobFigure,
  getPartLook: (part, frame) => ({
    sprite: getLostThingSprite(LOST_THINGS[part], frame),
    feetX: THING_SIZE.feetX,
    feetY: THING_SIZE.feetY,
  }),
  getTossLook: ({ id }) => ({
    sprite: getSnackSprite(SNACKS[id % SNACKS.length]),
    feetX: THING_SIZE.feetX,
    feetY: THING_SIZE.feetY,
  }),
});

export const GLOOP_TUNNELS = activity;

/** For tests: whether the blobs of the map that the player is in are there. */
export { isMapReady };
