import { AVATAR_SIZE, getAvatarSprites } from '../../avatar/avatarSprites';
import { BLEND_STEPS, POSE_FRAME_COUNTS, type Stance, STANDING_STILL } from '../../avatar/posture';
import { shadeColour, withAlpha } from '../../drawing/colour';
import { drawRows, fill } from '../../drawing/paint';
import { fillEllipse } from '../../drawing/pixels';
import { getTileNumber } from '../../random';
import type { Context2D } from '../../types';
import { INK, MARKER } from '../closeUpParts';
import { drawSkyline } from './drawSkyline';
import { FOCUS, ROOF_Y, type Setting, SKATER_X } from './paint';
import { BOX, CHEER_SECONDS, getSpeed, RAIL_HEIGHT, type Roof, type Run, TRICKS_PER_LINE } from './run';

/** Looks to the right of the screen. */
const SKATING_FACING = 7;
const FACING_COUNT = 8;

const STROKES_PER_PIXEL = 1 / 130;

const WALLS = ['#57406f', '#3f4a7c', '#6b4660', '#3d5a72'];
const NEONS = ['#ff6fae', '#5ef2ff', '#b58cff', '#b6f26a'];
const LEDGE = '#8d87b5';
const METAL = '#7d78a6';
const WARM = '#ffd98a';
const GUIDE = '#b6f26a';

/** Where it is good to jump: from this many seconds before an edge or a box, until this many. */
interface Guide {
  from: number;
  to: number;
}

const EDGE_GUIDE: Guide = { from: 0.34, to: 0 };
const BOX_GUIDE: Guide = { from: 0.46, to: 0.09 };

const STAR = ['...k...', '..kyk..', 'kkkykkk', 'kyyyyyk', '.kyyyk.', '.kykyk.', 'kkk.kkk'];
const STAR_STEP = 10;
const SPARK_COUNT = 10;

function toScreenX(run: Run, x: number): number {
  return Math.round(x - run.x) + SKATER_X;
}

/** A part of the wall below a roof. */
interface Wall {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

/** Draws windows in the wall below a roof. They are always the same for the same roof. */
function drawWindows(context: Context2D, { seed }: Roof, { left, right, top, bottom }: Wall): void {
  for (let row = 0; top + 12 + row * 15 < bottom; row++) {
    const y = top + 12 + row * 15;

    for (let column = 0; left + 8 + column * 13 < right - 10; column++) {
      const chance = getTileNumber(column, row, seed);
      const x = left + 8 + column * 13;
      const lit = chance < 0.45 ? WARM : NEONS[1];
      fill(context, x - 1, y - 1, 8, 10, INK);
      fill(context, x, y, 6, 8, chance < 0.56 ? lit : '#2a2750');

      if (chance < 0.2) {
        fill(context, x, y, 6, 3, shadeColour(WARM, -0.28));
      }
    }
  }
}

function drawBox(context: Context2D, x: number, y: number): void {
  const { width, height } = BOX;
  fill(context, x - 1, y - height - 1, width + 2, height + 1, INK);
  fill(context, x, y - height, width, height, '#a9a4cf');
  fill(context, x, y - height, width, 2, '#d9d5f2');
  fill(context, x + width - 3, y - height + 2, 3, height - 2, METAL);

  for (let i = 0; i < 3; i++) {
    fill(context, x + 2, y - height + 4 + i * 3, width - 7, 1, '#57527d');
  }
}

function drawRail(context: Context2D, left: number, right: number, y: number, neon: string): void {
  for (let x = left + 4; x < right - 2; x += 22) {
    fill(context, x, y - RAIL_HEIGHT + 2, 2, RAIL_HEIGHT - 2, METAL);
    fill(context, x - 2, y - 1, 6, 1, METAL);
  }

  fill(context, left - 1, y - RAIL_HEIGHT - 1, right - left + 2, 4, INK);
  fill(context, left, y - RAIL_HEIGHT, right - left, 1, '#f0edff');
  fill(context, left, y - RAIL_HEIGHT + 1, right - left, 1, neon);
}

/** Draws light on the part of the roof where it is good to jump. */
function drawGuide(context: Context2D, run: Run, place: number, y: number, speed: number, { from, to }: Guide): void {
  const left = toScreenX(run, place - speed * from);
  const width = Math.round(speed * (from - to));
  fill(context, left, y - 1, width, 2, GUIDE);
  fill(context, left, y - 5, width, 4, withAlpha(GUIDE, 0.22));
}

function drawRoof(context: Context2D, run: Run, roof: Roof, speed: number, { view, hasGuide }: Setting): void {
  const left = toScreenX(run, roof.start);
  const right = toScreenX(run, roof.end);
  const top = ROOF_Y - roof.height;
  const bottom = view.top + view.height;

  if (right < view.left || left > view.left + view.width) {
    return;
  }

  const wall = WALLS[roof.seed % WALLS.length];
  const neon = NEONS[Math.floor(roof.seed / WALLS.length) % NEONS.length];
  fill(context, left - 1, top, right - left + 2, bottom - top, INK);
  fill(context, left, top + 4, right - left, bottom - top, wall);
  fill(context, left, top + 4, 3, bottom - top, shadeColour(wall, 0.16));
  fill(context, right - 4, top + 4, 4, bottom - top, shadeColour(wall, -0.2));
  drawWindows(context, roof, { left, right, top: top + 4, bottom });

  // Ledge, with a tube of light under it
  fill(context, left - 3, top - 1, right - left + 6, 6, INK);
  fill(context, left - 2, top, right - left + 4, 4, LEDGE);
  fill(context, left - 2, top, right - left + 4, 1, shadeColour(LEDGE, 0.4));
  fill(context, left, top + 5, right - left, 1, neon);
  fill(context, left, top + 6, right - left, 2, withAlpha(neon, 0.28));

  if (roof.rail) {
    drawRail(context, toScreenX(run, roof.rail.start), toScreenX(run, roof.rail.end), top, neon);
  }

  if (roof.box !== null) {
    drawBox(context, toScreenX(run, roof.box), top);
  }

  if (hasGuide) {
    drawGuide(context, run, roof.end, top, speed, EDGE_GUIDE);

    if (roof.box !== null) {
      drawGuide(context, run, roof.box, top, speed, BOX_GUIDE);
    }
  }
}

function getStance({ isStarted, state, x, seconds, wobbleSeconds }: Run): Stance {
  const base: Stance = { ...STANDING_STILL, hasSkates: true };

  if (!isStarted) {
    return base;
  }

  if (state === 'falling') {
    const frame = Math.floor(seconds * 20) % POSE_FRAME_COUNTS.danceArmsUp;

    return { ...base, pose: 'danceArmsUp', blend: BLEND_STEPS, frame };
  }

  if (state !== 'ground' || wobbleSeconds > 0) {
    return { ...base, pose: 'trick', blend: BLEND_STEPS };
  }

  const frame = Math.floor(x * STROKES_PER_PIXEL * POSE_FRAME_COUNTS.skate) % POSE_FRAME_COUNTS.skate;

  return { ...base, pose: 'skate', blend: BLEND_STEPS, frame };
}

/** Draws the sparks that fly backwards from a rail. */
function drawRailSparks(context: Context2D, x: number, y: number, now: number): void {
  for (let i = 0; i < SPARK_COUNT; i++) {
    const age = (now * 3.1 + i * 0.29) % 1;
    const sparkX = x - 4 - age * 22 - (i % 3) * 2;
    const sparkY = y - Math.sin(age * Math.PI) * (4 + (i % 4) * 2);
    fill(context, sparkX, sparkY, i % 2 ? 2 : 1, 1, age < 0.5 ? '#fffdf6' : MARKER);
  }
}

/** Draws a ring of sparks around the skater, for every trick. */
function drawCheer(context: Context2D, { cheerSeconds }: Run, y: number): void {
  const age = 1 - cheerSeconds / CHEER_SECONDS;

  for (let i = 0; i < SPARK_COUNT; i++) {
    const angle = (i / SPARK_COUNT) * Math.PI * 2;
    const distance = 14 + age * 16;
    const sparkX = SKATER_X + Math.cos(angle) * distance;
    fill(context, sparkX, y + Math.sin(angle) * distance, 2, 2, withAlpha(i % 2 ? MARKER : '#fffdf6', 1 - age));
  }
}

function drawSkater(context: Context2D, run: Run, { skater, now }: Setting): void {
  const { state, spin, wobbleSeconds, cheerSeconds } = run;
  const y = ROOF_Y - Math.round(run.y);
  const facing = (SKATING_FACING + Math.floor((spin ?? 0) * FACING_COUNT)) % FACING_COUNT;
  const { canvas } = getAvatarSprites(skater, facing, getStance(run)).body;
  const sway = wobbleSeconds > 0 && state !== 'falling' ? (Math.floor(now * 14) % 2) * 2 - 1 : 0;

  if (state === 'ground') {
    fillEllipse(context, SKATER_X, y, 9, 1, withAlpha(INK, 0.35));
  }

  if (state === 'rail') {
    drawRailSparks(context, SKATER_X, y, now);
  }

  context.drawImage(canvas, SKATER_X - AVATAR_SIZE.feetX + sway, y - AVATAR_SIZE.feetY + 1);

  if (cheerSeconds > 0) {
    drawCheer(context, run, y - 20);
  }
}

/** Shows the tricks in a row, below the skater where there is only wall. */
function drawRow(context: Context2D, { trickCount }: Run): void {
  const width = TRICKS_PER_LINE * STAR_STEP + 5;
  const left = Math.round(FOCUS.left + FOCUS.width / 2 - width / 2);
  const top = FOCUS.top + FOCUS.height - 15;
  fill(context, left, top + 1, width, 12, INK);
  fill(context, left + 1, top, width - 2, 14, INK);

  for (let i = 0; i < TRICKS_PER_LINE; i++) {
    const colour = i < trickCount ? MARKER : '#3d3870';
    drawRows(context, STAR, { y: colour, k: INK }, { x: left + 4 + i * STAR_STEP, y: top + 3 });
  }
}

export function drawRun(context: Context2D, run: Run, ease: number, setting: Setting): void {
  drawSkyline(context, run.x, setting);

  for (const roof of run.roofs) {
    drawRoof(context, run, roof, getSpeed(ease), setting);
  }

  drawSkater(context, run, setting);
  drawRow(context, run);
}
