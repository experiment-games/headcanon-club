import { mixColours, shadeColour, withAlpha } from '../../drawing/colour';
import { type Area, createLayer, createShades, fill, isDithered } from '../../drawing/paint';
import { fillEllipse } from '../../drawing/pixels';
import { FOOSBALL_CASE, FOOSBALL_FIELD, FOOSBALL_LINE } from '../../furniture/foosballShape';
import { createRandom } from '../../random';
import type { Context2D } from '../../types';
import { INK } from '../closeUpParts';
import { FIELD, GOAL_DEPTH } from './match';
import { CASE, FIELD_DROP } from './tableLook';

// The table without anything that moves: a varnished case with the field in it.

const WOOD = mixColours(FOOSBALL_CASE, '#c46a3a', 0.45);
const BRASS = '#e2b04a';
const NET = '#aab4d0';

const LEFT = -CASE.side;
const RIGHT = FIELD.width + CASE.side;
const TOP = -CASE.back;
const BOTTOM = FIELD.depth + CASE.front;

/** The legs are only there to see on a screen that is higher than wide. */
const LEG = { width: 17, height: 46, inset: 9 };
const LEGS_TOP = BOTTOM + CASE.frontHeight;
const SHADOW_SIZE = 8;

const AREA: Area = {
  left: LEFT - 1,
  top: TOP - 1,
  width: RIGHT - LEFT + 2,
  height: LEGS_TOP + LEG.height + SHADOW_SIZE - TOP + 1,
};

const GOAL_TOP = (FIELD.depth - GOAL_DEPTH) / 2;

/** How far the net goes into the case. */
const GOAL_LENGTH = 8;

const STRIPE_COUNT = 10;
const PENALTY_LENGTH = 30;
const CIRCLE_RADIUS = 19;

/** Fills an area with wood, whose grain goes along its longest side. */
function fillWood(context: Context2D, { left, top, width, height }: Area, colour: string): void {
  const isWide = width > height;

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const [along, across] = isWide ? [x, y] : [y, x];
      const grain = Math.sin(across * 1.9 + Math.sin(along * 0.045) * 2.2 + Math.sin(along * 0.013 + across) * 1.5);
      const fibre = (along * 7 + across * 13) % 19 === 0 ? -0.1 : 0;
      fill(context, left + x, top + y, 1, 1, shadeColour(colour, Math.round(grain * 2) * 0.035 + fibre));
    }
  }
}

function drawRails(context: Context2D): void {
  const width = RIGHT - LEFT;
  const depth = BOTTOM - TOP;
  fill(context, LEFT - 1, TOP, width + 2, depth + CASE.frontHeight, INK);
  fill(context, LEFT, TOP - 1, width, depth + CASE.frontHeight, INK);
  fillWood(context, { left: LEFT, top: TOP, width, height: CASE.back - FIELD_DROP }, WOOD);
  fillWood(context, { left: LEFT, top: FIELD.depth, width, height: CASE.front }, WOOD);

  for (const left of [LEFT, FIELD.width]) {
    const height = FIELD.depth + FIELD_DROP;
    fillWood(context, { left, top: -FIELD_DROP, width: CASE.side, height }, shadeColour(WOOD, -0.04));
  }

  // Light along the edges that face the lamp, and a dark line where the case ends
  const light = shadeColour(WOOD, 0.38);
  const dark = shadeColour(WOOD, -0.42);
  fill(context, LEFT, TOP, width, 1, light);
  fill(context, LEFT, TOP, 1, depth, light);
  fill(context, RIGHT - 1, TOP + 1, 1, depth - 1, dark);
  fill(context, -1, FIELD.depth, FIELD.width + 2, 1, light);
  fill(context, FIELD.width, 0, 1, FIELD.depth, light);
  fill(context, -2, 0, 1, FIELD.depth, dark);
}

/** The front of the case, below its edge. */
function drawFront(context: Context2D): void {
  const area = { left: LEFT, top: BOTTOM, width: RIGHT - LEFT, height: CASE.frontHeight };
  fillWood(context, area, shadeColour(WOOD, -0.36));
  fill(context, LEFT, BOTTOM, area.width, 2, shadeColour(WOOD, -0.62));
  fill(context, LEFT + 8, BOTTOM + 5, area.width - 16, 1, shadeColour(WOOD, -0.55));
  fill(context, LEFT + 8, BOTTOM + 6, area.width - 16, 1, shadeColour(WOOD, -0.2));
}

/** Two thick legs with a beam between them, and their shadow on the floor. */
function drawLegs(context: Context2D): void {
  const bottom = LEGS_TOP + LEG.height;
  const middle = (LEFT + RIGHT) / 2;
  fillEllipse(context, middle, bottom - 2, (RIGHT - LEFT) / 2, SHADOW_SIZE, withAlpha('#0d0a24', 0.34));
  fill(context, LEFT + 6, LEGS_TOP, RIGHT - LEFT - 12, 16, withAlpha('#0d0a24', 0.4));

  const beam = { left: LEFT + LEG.inset, top: LEGS_TOP + 24, width: RIGHT - LEFT - LEG.inset * 2, height: 7 };
  fill(context, beam.left, beam.top - 1, beam.width, beam.height + 2, INK);
  fillWood(context, beam, shadeColour(WOOD, -0.44));
  fill(context, beam.left, beam.top, beam.width, 1, shadeColour(WOOD, -0.2));

  for (const left of [LEFT + LEG.inset, RIGHT - LEG.inset - LEG.width]) {
    fill(context, left - 1, LEGS_TOP, LEG.width + 2, LEG.height + 1, INK);
    fillWood(context, { left, top: LEGS_TOP, width: LEG.width, height: LEG.height }, shadeColour(WOOD, -0.3));
    fill(context, left, LEGS_TOP, 1, LEG.height, shadeColour(WOOD, 0.05));
    fill(context, left + LEG.width - 4, LEGS_TOP, 4, LEG.height, shadeColour(WOOD, -0.52));
    fill(context, left, LEGS_TOP, LEG.width, 5, shadeColour(WOOD, -0.6));
    fill(context, left - 2, bottom - 5, LEG.width + 4, 6, INK);
    fill(context, left - 1, bottom - 5, LEG.width + 2, 4, shadeColour(BRASS, -0.3));
    fill(context, left - 1, bottom - 5, LEG.width + 2, 1, BRASS);
  }
}

/** Brass on the corners, with a screw. */
function drawCorners(context: Context2D): void {
  for (const left of [LEFT, RIGHT - 8]) {
    for (const top of [TOP, BOTTOM - 8]) {
      fill(context, left, top, 8, 8, shadeColour(BRASS, -0.45));
      fill(context, left, top, 7, 7, BRASS);
      fill(context, left, top, 7, 1, shadeColour(BRASS, 0.5));
      fill(context, left, top, 1, 7, shadeColour(BRASS, 0.3));
      fill(context, left + 3, top + 3, 2, 2, shadeColour(BRASS, -0.5));
      fill(context, left + 3, top + 3, 1, 1, shadeColour(BRASS, 0.35));
    }
  }
}

function drawGoals(context: Context2D): void {
  for (const direction of [-1, 1]) {
    const left = direction === -1 ? -GOAL_LENGTH : FIELD.width;
    fill(context, left - 1, GOAL_TOP - 2, GOAL_LENGTH + 2, GOAL_DEPTH + 4, INK);

    for (let i = 0; i < GOAL_LENGTH; i++) {
      const x = direction === -1 ? -1 - i : FIELD.width + i;
      fill(context, x, GOAL_TOP, 1, GOAL_DEPTH, shadeColour('#3a3666', -i * 0.07));
    }

    for (let y = 0; y < GOAL_DEPTH; y++) {
      for (let x = 0; x < GOAL_LENGTH; x++) {
        if ((x + y) % 5 === 0 || (x - y + GOAL_DEPTH * 5) % 5 === 0) {
          fill(context, left + x, GOAL_TOP + y, 1, 1, withAlpha(NET, 0.5));
        }
      }
    }

    // Posts, of which the one at the back shows its side
    const postLeft = direction === -1 ? -3 : FIELD.width - 1;
    fill(context, postLeft - 1, GOAL_TOP - 4, 6, 6, INK);
    fill(context, postLeft, GOAL_TOP - 3, 4, 4, '#fffdf6');
    fill(context, postLeft, GOAL_TOP, 4, 1, '#b4bdd6');
    fill(context, postLeft - 1, GOAL_TOP + GOAL_DEPTH - 2, 6, 6, INK);
    fill(context, postLeft, GOAL_TOP + GOAL_DEPTH - 1, 4, 4, '#fffdf6');
    fill(context, postLeft, GOAL_TOP + GOAL_DEPTH + 2, 4, 1, '#b4bdd6');
  }
}

/** Draws a part of a circle of one pixel wide. The angles are in degrees. */
function drawArc(context: Context2D, x: number, y: number, radius: number, start: number, end: number): void {
  for (let angle = start; angle <= end; angle += 1.5) {
    const radians = (angle / 180) * Math.PI;
    context.fillRect(Math.round(x + Math.cos(radians) * radius), Math.round(y + Math.sin(radians) * radius), 1, 1);
  }
}

/** The lines are painted, so they let some of the green through. */
function drawLines(context: Context2D): void {
  const { width, depth } = FIELD;
  const line = withAlpha(FOOSBALL_LINE, 0.78);
  const middle = { x: width / 2, y: depth / 2 };
  context.fillStyle = line;
  context.fillRect(middle.x - 1, 3, 2, depth - 6);
  context.fillRect(3, 3, width - 6, 1);
  context.fillRect(3, depth - 4, width - 6, 1);
  context.fillRect(3, 3, 1, depth - 6);
  context.fillRect(width - 4, 3, 1, depth - 6);
  drawArc(context, middle.x - 0.5, middle.y - 0.5, CIRCLE_RADIUS, 0, 360);
  fillEllipse(context, middle.x, middle.y, 3, 2, line);

  const penaltyTop = GOAL_TOP - 7;
  const penaltyHeight = GOAL_DEPTH + 14;

  for (const direction of [1, -1]) {
    const toLeft = (distance: number, size: number) => (direction === 1 ? distance : width - distance - size);
    context.fillRect(toLeft(3, PENALTY_LENGTH), penaltyTop, PENALTY_LENGTH, 1);
    context.fillRect(toLeft(3, PENALTY_LENGTH), penaltyTop + penaltyHeight, PENALTY_LENGTH, 1);
    context.fillRect(toLeft(PENALTY_LENGTH + 2, 1), penaltyTop, 1, penaltyHeight);
    context.fillRect(toLeft(3, 13), GOAL_TOP + 8, 13, 1);
    context.fillRect(toLeft(3, 13), GOAL_TOP + GOAL_DEPTH - 8, 13, 1);
    context.fillRect(toLeft(15, 1), GOAL_TOP + 8, 1, GOAL_DEPTH - 16);
    const arcX = direction === 1 ? 21 : width - 22;
    const facing = direction === 1 ? 0 : 180;
    drawArc(context, arcX, middle.y - 0.5, 18, facing - 40, facing + 40);
  }
}

/** Felt with mown stripes, a soft light from the lamp in the middle, and the shadow of the edges around it. */
function drawField(context: Context2D): void {
  const { width, depth } = FIELD;
  const stripeWidth = width / STRIPE_COUNT;
  const shades = createShades([shadeColour(FOOSBALL_FIELD, -0.2), shadeColour(FOOSBALL_FIELD, 0.17)], 7);
  const random = createRandom(9);

  for (let y = 0; y < depth; y++) {
    for (let x = 0; x < width; x++) {
      const distance = Math.hypot((x - width / 2) / (width * 0.62), (y - depth * 0.45) / (depth * 0.8));
      const stripe = Math.floor(x / stripeWidth) % 2 ? 0.55 : -0.55;
      const light = Math.max(0, Math.min(5.99, (1 - distance) * 5.4 + 1.6 + stripe));
      const index = Math.floor(light) + (isDithered(x, y, light % 1) ? 1 : 0);
      const isBlade = random() < 0.035;
      fill(context, x, y, 1, 1, isBlade ? shadeColour(shades[index], 0.12) : shades[index]);
    }
  }

  drawLines(context);

  // The inside of the case at the back, and what it keeps dark
  fill(context, -1, -FIELD_DROP - 1, width + 2, FIELD_DROP + 1, INK);
  fillWood(context, { left: 0, top: -FIELD_DROP, width, height: FIELD_DROP }, shadeColour(WOOD, -0.5));
  fill(context, 0, -1, width, 1, shadeColour(FOOSBALL_FIELD, -0.6));

  for (let i = 0; i < 6; i++) {
    const shadow = withAlpha('#0d0a24', 0.34 * (1 - i / 6));
    fill(context, 0, i, width, 1, shadow);
    fill(context, i, 0, 1, depth, withAlpha('#0d0a24', 0.22 * (1 - i / 6)));
  }
}

/** It only has to be drawn once, because it always looks the same. */
export const drawCase = createLayer<void>(
  () => AREA,
  () => 'case',
  (context) => {
    drawLegs(context);
    drawRails(context);
    drawFront(context);
    drawCorners(context);
    drawField(context);
    drawGoals(context);
  },
);
