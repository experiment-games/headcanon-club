import { shadeColour, withAlpha } from '../../drawing/colour';
import { type Area, createLayer, fill, fillGradient } from '../../drawing/paint';
import { drawLine, fillEllipse } from '../../drawing/pixels';
import { createRandom } from '../../random';
import type { Context2D } from '../../types';
import { INK, MARKER } from '../closeUpParts';
import { CRATE, CRATES_PER_STACK, getLargestMiss, getTargetX, HANGING_HEIGHT, REACH, type Stack } from './stack';

export const PICTURE: Area = { left: -136, top: -84, width: 272, height: 168 };
export const FOCUS: Area = { left: -92, top: -78, width: 184, height: 156 };

/** Where the ground is at first, down from the middle. */
const GROUND = 58;

/** The view goes up with the stack once it has this many crates. */
const CRATES_BEFORE_RISE = 2;

const SKY = ['#5f8fd0', '#f3c98a', '#ffd99a'];
const WHITE = '#fffdf6';
const CABLE = '#3b3a5a';
const PAINT = '#f2b233';

const CRATE_COLOURS = ['#c98a4f', '#e0a63c', '#4fa59b', '#d9694a'];

const CLOUDS = [
  { x: -96, y: -58, size: 15 },
  { x: 74, y: -66, size: 19 },
  { x: -34, y: -30, size: 11 },
  { x: 106, y: -24, size: 13 },
];

export interface Setting {
  view: Area;
  ease: number;
  /** Whether a light shows where the crate would land. */
  hasGuide: boolean;
  now: number;
}

const drawSky = createLayer<Area>(
  (view) => view,
  () => 'sky',
  (context, view) => fillGradient(context, view, SKY),
);

function drawClouds(context: Context2D, rise: number): void {
  for (const { x, y, size } of CLOUDS) {
    const top = Math.round(y + rise * 0.35);
    fillEllipse(context, x, top, size, 4, withAlpha(WHITE, 0.75));
    fillEllipse(context, x - Math.round(size / 3), top - 3, Math.round(size / 2), 4, withAlpha(WHITE, 0.75));
  }
}

/** The fence, the workshop and other cranes of the yard, as shapes against the light. */
function drawYard(context: Context2D, view: Area, ground: number): void {
  const far = '#c98f6a';
  const near = '#9c6656';
  const random = createRandom(12);

  for (const x of [-112, 88]) {
    const top = ground - 96;
    fill(context, x, top, 5, 96, far);
    fill(context, x - 26, top, 62, 4, far);
    drawLine(context, [x + 2, top - 14], [x + 34, top], far);
    drawLine(context, [x + 2, top - 14], [x - 25, top], far);
    fill(context, x + 1, top - 14, 3, 14, far);
  }

  for (let i = 0; i < 3; i++) {
    const left = 34 + i * 22;
    fill(context, left, ground - 46, 22, 46, far);

    for (let step = 0; step < 22; step++) {
      const height = Math.round(step * 0.7);
      fill(context, left + step, ground - 46 - height, 1, height, far);
    }
  }

  for (let x = view.left; x < view.left + view.width; x += 9) {
    const height = 24 + Math.floor(random() * 8);
    fill(context, x, ground - height, 8, height, near);
  }

  fill(context, view.left, ground - 18, view.width, 2, shadeColour(near, -0.2));
}

function drawGround(context: Context2D, view: Area, ground: number): void {
  const bottom = view.top + view.height;

  if (ground >= bottom) {
    return;
  }

  fill(context, view.left, ground, view.width, bottom - ground, '#8f7b78');
  fill(context, view.left, ground, view.width, 1, '#b8a49c');

  for (let x = Math.floor(view.left / 26) * 26; x < view.left + view.width; x += 26) {
    fill(context, x, ground + 1, 1, bottom - ground - 1, '#75625f');
    fill(context, x + 4, ground + 4, 1, 1, '#c9b5ab');
    fill(context, x + 22, ground + 4, 1, 1, '#c9b5ab');
  }

  // A pallet for the first crate
  fill(context, -22, ground - 4, 44, 2, INK);
  fill(context, -21, ground - 5, 42, 2, '#c98a4f');

  for (const x of [-20, -3, 14]) {
    fill(context, x, ground - 3, 6, 4, '#8a5230');
  }
}

/** Draws a crate around a point in the middle of its bottom, leaned over by a number of pixels at its top. */
function drawCrate(context: Context2D, x: number, bottom: number, kind: number, lean = 0): void {
  const { width, height } = CRATE;
  const colour = CRATE_COLOURS[kind];
  const left = Math.round(x - width / 2);
  const top = Math.round(bottom - height);

  for (let i = 0; i < height; i++) {
    const shift = Math.round(lean * (1 - i / height));
    const isEdge = i === 0 || i === height - 1;
    const isBoard = i % 6 === 5;
    fill(context, left + shift, top + i, width, 1, INK);

    if (!isEdge) {
      const board = i < 3 || i > height - 4 ? shadeColour(colour, 0.14) : colour;
      fill(context, left + shift + 1, top + i, width - 2, 1, isBoard ? shadeColour(colour, -0.25) : board);
      fill(context, left + shift + 1, top + i, 3, 1, shadeColour(colour, 0.22));
      fill(context, left + shift + width - 4, top + i, 3, 1, shadeColour(colour, -0.14));
    }
  }

  // Each kind has its own mark: a star, a ring, a drop or a bolt
  const middle = left + Math.round(width / 2 + lean / 2);
  const centre = top + height / 2;

  if (kind === 0) {
    fill(context, middle - 3, centre - 1, 7, 2, WHITE);
    fill(context, middle - 1, centre - 3, 2, 6, WHITE);
  } else if (kind === 1) {
    fillEllipse(context, middle, centre, 4, 3, WHITE);
    fillEllipse(context, middle, centre, 2, 1, colour);
  } else if (kind === 2) {
    fill(context, middle - 1, centre - 4, 2, 2, WHITE);
    fillEllipse(context, middle, centre + 1, 3, 2, WHITE);
  } else {
    fill(context, middle, centre - 4, 3, 3, WHITE);
    fill(context, middle - 3, centre - 1, 6, 2, WHITE);
    fill(context, middle - 3, centre + 1, 3, 3, WHITE);
  }
}

/** The rail at the top with the trolley, and the cable with the hook. */
function drawCrane(context: Context2D, view: Area, x: number, crateTop: number): void {
  const railY = FOCUS.top + 6;
  fill(context, view.left, railY - 3, view.width, 7, INK);
  fill(context, view.left, railY - 2, view.width, 5, PAINT);

  for (let i = Math.floor(view.left / 14) * 14; i < view.left + view.width; i += 14) {
    drawLine(context, [i, railY + 2], [i + 7, railY - 2], shadeColour(PAINT, -0.25));
  }

  const left = Math.round(x);
  fill(context, left - 9, railY - 5, 19, 13, INK);
  fill(context, left - 8, railY - 4, 17, 11, '#e4503f');
  fill(context, left - 6, railY - 3, 5, 3, '#cdeef8');
  fill(context, left - 1, railY + 8, 3, Math.max(0, crateTop - railY - 17), CABLE);

  const hook = crateTop - 9;
  fill(context, left - 3, hook, 7, 4, INK);
  fill(context, left - 2, hook + 1, 5, 2, '#ffd75e');
}

/** The ropes between the hook and the crate. */
function drawRopes(context: Context2D, x: number, crateTop: number): void {
  const left = Math.round(x);

  for (const side of [-1, 1]) {
    drawLine(context, [left, crateTop - 5], [left + side * (CRATE.width / 2 - 3), crateTop], CABLE);
  }
}

/** How many crates are still to come. */
function drawCount(context: Context2D, { crates }: Stack): void {
  const left = FOCUS.left + 4;

  for (let i = 0; i < CRATES_PER_STACK; i++) {
    const y = FOCUS.top + FOCUS.height - 10 - i * 8;
    fill(context, left - 1, y - 1, 12, 8, INK);
    fill(context, left, y, 10, 6, i < crates.length ? MARKER : '#6a6486');
  }
}

function drawGuide(context: Context2D, stack: Stack, top: number, { ease, now }: Setting): void {
  const reach = getLargestMiss(ease);
  const target = getTargetX(stack);
  const isAbove = Math.abs(stack.next.x - target) <= reach;
  const colour = isAbove ? '#7af07a' : WHITE;
  const left = Math.round(stack.next.x - CRATE.width / 2);

  for (let y = top - HANGING_HEIGHT + 6 + (Math.floor(now * 8) % 6); y < top; y += 6) {
    fill(context, left, y, 1, 3, withAlpha(colour, 0.8));
    fill(context, left + CRATE.width - 1, y, 1, 3, withAlpha(colour, 0.8));
  }
}

/** Stars that fly off a stack that is done. */
function drawCheer(context: Context2D, stack: Stack, top: number): void {
  const seconds = stack.doneSeconds ?? 0;

  for (let i = 0; i < 12; i++) {
    const angle = (i / 12) * Math.PI * 2;
    const distance = 12 + seconds * 46;
    const x = getTargetX(stack) + Math.cos(angle) * distance;
    const y = top + 10 + Math.sin(angle) * distance * 0.7;
    fill(context, x - 2, y, 5, 1, MARKER);
    fill(context, x, y - 2, 1, 5, MARKER);
  }
}

/** How far the view has gone up. It follows the stack in whole pixels. */
let shownRise = 0;

export function resetView(): void {
  shownRise = 0;
}

export function drawStack(context: Context2D, stack: Stack, setting: Setting): void {
  const { view, hasGuide } = setting;
  const { crates, next, fall, tumble, doneSeconds, landedSeconds } = stack;
  const wantedRise = Math.max(0, crates.length - CRATES_BEFORE_RISE) * CRATE.height;
  shownRise += (wantedRise - shownRise) * 0.12;
  const rise = Math.round(shownRise);
  const ground = GROUND + rise;
  const getTop = (count: number) => ground - 5 - count * CRATE.height;
  const top = getTop(crates.length);

  drawSky(context, view);
  drawClouds(context, rise);
  drawYard(context, view, ground);
  drawGround(context, view, ground);

  if (hasGuide && !fall && !tumble && doneSeconds === null) {
    drawGuide(context, stack, top, setting);
  }

  crates.forEach(({ x, kind }, i) => {
    const isNew = i === crates.length - 1 && landedSeconds < 0.12;
    drawCrate(context, x, getTop(i) + (isNew ? 1 : 0), kind);
  });

  if (tumble) {
    const { crate, side, seconds } = tumble;
    const x = crate.x + side * (14 + seconds * 60);
    drawCrate(context, x, top + seconds * seconds * 320, crate.kind, side * Math.min(12, seconds * 40));
  }

  const crateBottom = top - (fall ? Math.max(0, fall.height) : HANGING_HEIGHT);
  const hookTop = top - HANGING_HEIGHT - CRATE.height;

  if (doneSeconds === null) {
    drawCrane(context, view, next.x, hookTop);

    if (!fall) {
      drawRopes(context, next.x, hookTop);
    }

    drawCrate(context, next.x, crateBottom, next.kind);
  } else {
    drawCrane(context, view, Math.sign(next.x) * REACH, FOCUS.top + 30);
    drawCheer(context, stack, top);
  }

  drawCount(context, stack);
}
