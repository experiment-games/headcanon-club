import { AVATAR_SIZE, getAvatarSprites } from '../../avatar/avatarSprites';
import { BLEND_STEPS, POSE_FRAME_COUNTS, type Stance, STANDING_STILL } from '../../avatar/posture';
import { withAlpha } from '../../drawing/colour';
import { drawIcon, ICON_SIZE } from '../../drawing/icons';
import { fill } from '../../drawing/paint';
import { DANCE_COLOURS } from '../../drawing/palette';
import { drawLine, fillEllipse, fillPolygon } from '../../drawing/pixels';
import { RAFT_DECK } from '../../furniture/raftShape';
import type { Context2D } from '../../types';
import { drawArrow, INK, MARKER } from '../closeUpParts';
import { drawWater, LINE_DISTANCE, listPieces } from './drawWater';
import { FOCUS, getDistanceAt, PICTURE, project, type Setting } from './paint';
import { COUNTS, COURSE_LENGTH, getCount, type Race, type Raft, RAFT_SIZE, REACH } from './race';
import { drawPicture, getBarrelPicture, getPiecePicture, getRaftPicture, getRocksPicture } from './sprites';

/** The flag of every raft, and its dot next to the water. The player has the colour of their arrow. */
const RAFT_COLOURS = [MARKER, '#ee5a5a', '#7b6cf6'];

/** The facings that show someone from behind: to the left, straight ahead and to the right. */
const FACINGS = { left: 4, ahead: 5, right: 6 };
const TURNING_SPEED = 55;

const STROKES_PER_SECOND = 1.5;
const CHEERS_PER_SECOND = 0.9;

/** How high the head of someone on a raft is, in pixels. */
const HEAD_HEIGHT = 52;

const FOAM = '#dff8fb';
const NIGHT = '#10103c';

const PLACE_ICONS = ['first', 'second', 'third'] as const;

/** How high the flags over the start and the finish hang, and how many there are. */
const ROPE_HEIGHT = 44;
const ROPE_SAG = 9;
const FLAG_COUNT = 14;
const POST_X = REACH + RAFT_SIZE.across + 6;

const COUNT_COLOURS = ['#ff7a6b', '#ffc94d', '#ffc94d'];
const GO_COLOUR = '#3fcf6b';
const GO_SECONDS = 0.7;

const GUIDE_STEP = 9;
const GUIDE_ROWS = 3;

/** Something that stands up, and covers what is further away. */
interface Standing {
  y: number;
  draw: () => void;
}

function getFacing({ drift }: Raft): number {
  if (Math.abs(drift) < TURNING_SPEED) {
    return FACINGS.ahead;
  }

  return drift < 0 ? FACINGS.left : FACINGS.right;
}

function getStance({ phase, finishers }: Race, raft: Raft, index: number, now: number): Stance {
  if (finishers.includes(raft)) {
    const frameCount = POSE_FRAME_COUNTS.danceArmsUp;
    const frame = Math.floor(now * CHEERS_PER_SECOND * frameCount + index * 5) % frameCount;

    return { ...STANDING_STILL, pose: 'danceArmsUp', blend: BLEND_STEPS, frame };
  }

  const holding: Stance = { ...STANDING_STILL, reach: BLEND_STEPS, heldProp: 'oar' };

  if (phase === 'waiting' || phase === 'countdown' || raft.bumpedInto) {
    return holding;
  }

  const frame = Math.floor(now * STROKES_PER_SECOND * POSE_FRAME_COUNTS.dig + index * 2) % POSE_FRAME_COUNTS.dig;

  return { ...holding, pose: 'dig', blend: BLEND_STEPS, frame };
}

/** Draws the foam that a raft leaves behind, which is longer when it goes fast. */
function drawWake(context: Context2D, { speed, isInCurrent }: Raft, x: number, y: number, now: number): void {
  const length = Math.round(speed / (isInCurrent ? 4 : 6));

  for (const side of [-1, 1]) {
    for (let i = 0; i < length; i += 2) {
      if ((i + Math.floor(now * 24)) % 6 < 4) {
        fill(context, x + side * (RAFT_SIZE.across - 2 + i * 0.25), y + 5 + i, 2, 1, withAlpha(FOAM, 1 - i / length));
      }
    }
  }
}

function drawSplash(context: Context2D, x: number, y: number, now: number): void {
  for (let i = 0; i < 9; i++) {
    const angle = (i / 9) * Math.PI * 2;
    const rise = (now * 2.4 + i * 0.37) % 1;
    const dropX = x + Math.cos(angle) * (RAFT_SIZE.across + rise * 7);
    const dropY = y + Math.sin(angle) * (RAFT_SIZE.along + rise * 3) - Math.sin(rise * Math.PI) * 9;
    fill(context, dropX, dropY, 2, 2, FOAM);
  }
}

function drawRaft(context: Context2D, race: Race, index: number, { racers, now }: Setting): void {
  const raft = race.rafts[index];
  const { x, y } = project(race.rafts[0], raft);
  const facing = getFacing(raft);
  const bob = Math.sin(now * 2.6 + index * 2) > 0 ? 0 : 1;
  const middle = { x, y: y + bob };
  fillEllipse(context, x, y + 2, RAFT_SIZE.across + 4, RAFT_SIZE.along + 1, FOAM);
  drawPicture(context, getRaftPicture(facing, RAFT_COLOURS[index]), middle);
  const { canvas } = getAvatarSprites(racers[index], facing, getStance(race, raft, index, now)).body;
  context.drawImage(canvas, x - AVATAR_SIZE.feetX, middle.y - RAFT_DECK - AVATAR_SIZE.feetY);

  if (raft.bumpedInto) {
    drawSplash(context, x, y, now);
  }
}

/** Draws two posts with a rope of flags between them. */
function drawFlags(context: Context2D, y: number): void {
  const getRopeY = (share: number) => y - ROPE_HEIGHT + Math.round(Math.sin(share * Math.PI) * ROPE_SAG);

  for (const x of [-POST_X, POST_X]) {
    fillEllipse(context, x, y, 6, 3, FOAM);
    fill(context, x - 2, y - ROPE_HEIGHT - 3, 5, ROPE_HEIGHT + 3, INK);
    fill(context, x - 1, y - ROPE_HEIGHT - 2, 3, ROPE_HEIGHT + 2, '#a8683a');
  }

  for (let i = 0; i < FLAG_COUNT; i++) {
    const [left, right] = [i / FLAG_COUNT, (i + 1) / FLAG_COUNT];
    const [startX, endX] = [left, right].map((share) => Math.round(-POST_X + share * POST_X * 2));
    const [startY, endY] = [getRopeY(left), getRopeY(right)];
    fillPolygon(
      context,
      [
        [startX + 2, startY + 1],
        [endX - 1, endY + 1],
        [(startX + endX) / 2, (startY + endY) / 2 + 10],
      ],
      DANCE_COLOURS[i % DANCE_COLOURS.length],
    );
    drawLine(context, [startX, startY], [endX, endY], INK);
  }
}

function listStanding(context: Context2D, race: Race, setting: Setting): Standing[] {
  const { view } = setting;
  const [player] = race.rafts;
  const bottom = view.top + view.height;
  const isVisible = ({ y }: Standing) => y > view.top - 20 && y < bottom + 90;

  const pieces = listPieces(getDistanceAt(player, bottom + 90), getDistanceAt(player, view.top - 20)).map(
    ({ type, rotation, ...place }): Standing => {
      const point = project(player, place);

      return { y: point.y, draw: () => drawPicture(context, getPiecePicture(type, rotation), point) };
    },
  );

  const obstacles = race.rows
    .flatMap((row) => row.obstacles)
    .map((obstacle, i): Standing => {
      const point = project(player, obstacle);

      const getPicture = () => (obstacle.kind === 'barrel' ? getBarrelPicture() : getRocksPicture(i % 4));

      return { y: point.y, draw: () => drawPicture(context, getPicture(), point) };
    });

  const lines = [LINE_DISTANCE, COURSE_LENGTH + LINE_DISTANCE].map((distance): Standing => {
    const { y } = project(player, { x: 0, distance });

    return { y, draw: () => drawFlags(context, y) };
  });

  const rafts = race.rafts.map((raft, i): Standing => ({
    y: project(player, raft).y,
    draw: () => drawRaft(context, race, i, setting),
  }));

  return [...pieces, ...obstacles, ...lines, ...rafts].filter(isVisible).sort((first, second) => first.y - second.y);
}

/** Shows the way through the next rows, for who asked for help. */
function drawGuide(context: Context2D, { rafts: [player], rows }: Race, now: number): void {
  const ahead = rows.filter(({ distance }) => distance > player.distance + RAFT_SIZE.along).slice(0, GUIDE_ROWS);
  let from = { x: player.x, distance: player.distance + RAFT_SIZE.along * 2 };

  for (const { gap, distance } of ahead) {
    const count = Math.max(1, Math.floor((distance - from.distance) / GUIDE_STEP));

    for (let i = 0; i < count; i++) {
      const share = (i + ((now * 1.6) % 1)) / count;
      const { x, y } = project(player, {
        x: from.x + (gap - from.x) * Math.min(1, share * 1.5),
        distance: from.distance + (distance - from.distance) * share,
      });
      fill(context, x - 2, y - 1, 4, 3, INK);
      fill(context, x - 1, y - 1, 2, 2, MARKER);
    }

    from = { x: gap, distance };
  }
}

/** Shows how far everyone is, on a small course along the side. It is on the beach if that is in view. */
function drawProgress(context: Context2D, { rafts }: Race, { view }: Setting): void {
  const left = Math.min(FOCUS.left + 2, Math.max(PICTURE.left, view.left) + 8);
  const top = FOCUS.top + 16;
  const height = FOCUS.height - 34;
  fill(context, left, top - 3, 7, height + 6, withAlpha(INK, 0.6));

  for (let i = 0; i < 4; i++) {
    for (const row of [0, 1]) {
      fill(
        context,
        left + i * 2 - (i === 3 ? 1 : 0),
        top - 3 + row * 2,
        i === 3 ? 1 : 2,
        2,
        (i + row) % 2 ? INK : '#fffdf6',
      );
    }
  }

  // The player goes last, on top of the others.
  for (let i = rafts.length - 1; i >= 0; i--) {
    const share = Math.min(1, rafts[i].distance / COURSE_LENGTH);
    const y = Math.round(top + height - 3 - share * (height - 6));
    const size = i === 0 ? 7 : 5;
    const offset = i === 0 ? 0 : 1;
    fill(context, left + offset, y - Math.floor(size / 2), size, size, INK);
    fill(context, left + offset + 1, y - Math.floor(size / 2) + 1, size - 2, size - 2, RAFT_COLOURS[i]);
  }
}

/** Draws lights that go on one by one, and all turn green at the start. */
function drawLights(context: Context2D, race: Race): void {
  const isGo = race.phase === 'racing' && race.seconds < GO_SECONDS;
  const count = getCount(race);

  if (!isGo && !count) {
    return;
  }

  const top = FOCUS.top + 22;
  fill(context, -27, top - 9, 54, 18, INK);
  fill(context, -28, top - 8, 56, 16, INK);

  for (let i = 0; i < COUNTS; i++) {
    const colour = isGo ? GO_COLOUR : i < count ? COUNT_COLOURS[i] : '#3a3658';
    fillEllipse(context, (i - 1) * 17, top, 6, 6, colour);
  }
}

/** Draws the place of everyone who has finished above their head. */
function drawPlaces(context: Context2D, { rafts, finishers }: Race): void {
  finishers.forEach((raft, i) => {
    const { x, y } = project(rafts[0], raft);
    const left = x - Math.floor(ICON_SIZE / 2);
    const top = y - HEAD_HEIGHT - 16;
    fill(context, left - 3, top - 2, ICON_SIZE + 6, ICON_SIZE + 4, INK);
    fill(context, left - 2, top - 3, ICON_SIZE + 4, ICON_SIZE + 6, INK);
    drawIcon(context, PLACE_ICONS[i], left, top);
  });
}

/** Draws the race from above and behind the player, with what is furthest away first. */
export function drawRace(context: Context2D, race: Race, setting: Setting): void {
  const { view, darkness, hasHelp, now } = setting;
  const [player] = race.rafts;
  drawWater(context, race, setting);
  race.rafts.forEach((raft) => {
    const { x, y } = project(player, raft);
    drawWake(context, raft, x, y, now);
  });

  if (hasHelp && race.phase !== 'finished') {
    drawGuide(context, race, now);
  }

  listStanding(context, race, setting).forEach(({ draw }) => draw());
  fill(context, view.left, view.top, view.width, view.height, withAlpha(NIGHT, darkness * 0.5));

  if (!race.finishers.includes(player)) {
    const { x, y } = project(player, player);
    const hop = race.phase === 'waiting' ? (Math.floor(now * 3) % 2) * 2 : 0;
    drawArrow(context, { x, y: y - HEAD_HEIGHT - 3 - hop });
  }

  drawPlaces(context, race);
  drawProgress(context, race, setting);
  drawLights(context, race);
}
