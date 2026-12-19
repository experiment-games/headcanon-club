import { shadeColour, withAlpha } from '../../drawing/colour';
import { drawIcon } from '../../drawing/icons';
import { COLOURS } from '../../drawing/palette';
import { fillEllipse } from '../../drawing/pixels';
import type { Context2D, Point } from '../../types';
import { drawAngler, drawTackle, getBait, isTugging } from './angler';
import { drawFishSprite } from './fishSprites';
import { drawJetty, drawLanternLight } from './jetty';
import { getFishDepth, getReach, type Lake, LINE_X, MOUTH_DISTANCE, WATER } from './lake';
import { drawGlitter, drawLandscape } from './landscape';
import { AIR_HEIGHT, fill, type Setting } from './paint';
import { drawBackSurface, drawFrontSurface, drawLilyStems } from './surface';
import {
  drawBeams,
  drawBubbles,
  drawCaustics,
  drawForeground,
  drawMinnows,
  drawSnail,
  drawSpecks,
  drawWeeds,
} from './underwater';

const BORDER = 4;

/** Where the surface of the water is in the picture. */
export const WATER_TOP = BORDER + AIR_HEIGHT;
export const PICTURE = { width: WATER.width + BORDER * 2, height: WATER_TOP + WATER.depth + BORDER };

const INK = '#1b1730';
const MARKER = '#ffc94d';
const PAPER = '#fffdf6';
const SPLASH = '#e6f9ff';

/** How long the bar for the time to pull is, in pixels per second. */
const BAR_LENGTH = 20;

/** How a fish jumps back into the water. */
const JUMP_HEIGHT = 12;
const JUMP_FALL = 52;
const JUMP_SECONDS = 0.8;

const SPLASH_SECONDS = 0.7;

/** The distance from the bait that a fish keeps while it looks at it. */
const SHY_DISTANCE = 5;

function drawSwimmingFish(context: Context2D, lake: Lake, ease: number): void {
  for (const fish of lake.fish) {
    const { kind, direction, isFleeing, seconds } = fish;

    if (fish === lake.visitor?.fish) {
      const bait = getBait(lake);
      const distance = MOUTH_DISTANCE + (isTugging(lake) ? 0 : SHY_DISTANCE);
      const swings = lake.seconds * (lake.visitor.isBiting ? 4 : 0.9);
      drawFishSprite(context, { x: bait.x - direction * distance, y: bait.y }, { kind, direction, swings });
    } else {
      const position = { x: fish.x, y: getFishDepth(fish, ease) };
      drawFishSprite(context, position, { kind, direction, swings: seconds * (isFleeing ? 5 : 1.4) });
    }
  }
}

/** The fish hangs on the hook by its mouth. Once it is out of the water, it turns over in the air and dives back in. */
function drawCaughtFish(context: Context2D, { phase, caughtFish, baitDepth, seconds }: Lake): void {
  if (!caughtFish) {
    return;
  }

  const { kind, direction } = caughtFish;
  const pose = { kind, direction, swings: seconds * 4 };

  if (phase === 'caught') {
    const x = LINE_X + Math.round(Math.sin(seconds * 24));
    drawFishSprite(context, { x, y: baitDepth + MOUTH_DISTANCE }, { ...pose, turn: 1 });

    return;
  }

  const progress = seconds / JUMP_SECONDS;

  if (progress < 1) {
    const y = baitDepth + MOUTH_DISTANCE - Math.sin(progress * Math.PI) * JUMP_HEIGHT + progress ** 2 * JUMP_FALL;
    drawFishSprite(context, { x: LINE_X, y }, { ...pose, turn: progress < 0.3 ? 1 : progress < 0.55 ? 0 : -1 });
  }
}

/** Drops fly up and a ring spreads out. */
function drawSplashAt(context: Context2D, seconds: number, strength: number): void {
  const progress = seconds / SPLASH_SECONDS;

  if (progress <= 0 || progress >= 1) {
    return;
  }

  const ringSize = 4 + progress * 13;
  const ringColour = withAlpha(SPLASH, 0.9 * (1 - progress));

  for (let i = 0; i < 28; i++) {
    const angle = (i / 28) * Math.PI * 2;
    fill(context, LINE_X + Math.cos(angle) * ringSize, Math.sin(angle) * ringSize * 0.22, 2, 1, ringColour);
  }

  for (const i of [-3, -2, -1, 0, 1, 2, 3]) {
    const height = Math.sin(progress * Math.PI) * (20 - Math.abs(i) * 4) * strength;
    const size = i % 2 ? 1 : 2;
    fill(context, LINE_X + i * (1.5 + progress * 4), -height, size, size + 1, SPLASH);
  }
}

/** Something goes through the surface when the bait goes in, and when a fish comes out and dives back in. */
function drawSplashes(context: Context2D, { phase, seconds }: Lake): void {
  if (phase === 'fishing') {
    drawSplashAt(context, seconds - 0.12, 0.5);
  } else if (phase === 'released') {
    drawSplashAt(context, seconds, 0.7);
    drawSplashAt(context, seconds - JUMP_SECONDS * 0.75, 1);
  }
}

/** Brackets around the bait show how far above and below it a fish can be. */
function drawReach(context: Context2D, { baitDepth }: Lake, ease: number): void {
  const reach = Math.round(getReach(ease));
  const top = Math.round(baitDepth) - reach;

  for (const direction of [-1, 1]) {
    const x = LINE_X + direction * 9;
    const left = direction === 1 ? x - 2 : x;
    fill(context, x, top, 1, reach * 2 + 1, withAlpha(MARKER, 0.35));
    fill(context, left, top, 3, 1, MARKER);
    fill(context, left, top + reach * 2, 3, 1, MARKER);
    fill(context, x, top, 1, 3, MARKER);
    fill(context, x, top + reach * 2 - 2, 1, 3, MARKER);
  }
}

/** A balloon with an exclamation mark for the moment to pull, and a bar for how long that lasts. */
function drawBite(context: Context2D, { baitDepth, visitor }: Lake): void {
  if (!visitor?.isBiting) {
    return;
  }

  const hop = Math.floor(visitor.secondsLeft * 8) % 2;
  const top = Math.round(baitDepth) - 35 - hop;
  fill(context, LINE_X - 6, top, 13, 17, INK);
  fill(context, LINE_X - 7, top + 1, 15, 15, INK);
  fill(context, LINE_X - 1, top + 17, 3, 2, INK);
  fill(context, LINE_X - 6, top + 1, 13, 15, PAPER);
  fill(context, LINE_X, top + 15, 1, 3, PAPER);
  fill(context, LINE_X - 1, top + 3, 3, 7, COLOURS.coral);
  fill(context, LINE_X - 1, top + 11, 3, 3, COLOURS.coral);

  const length = Math.ceil(visitor.secondsLeft * BAR_LENGTH);
  const left = LINE_X - Math.floor(length / 2);
  const barTop = Math.round(baitDepth) + 15;
  fill(context, left - 1, barTop, length + 2, 5, INK);
  fill(context, left, barTop + 1, length, 3, MARKER);
  fill(context, left, barTop + 1, length, 1, shadeColour(MARKER, 0.5));
}

/** The same arrow as above the player in the room. */
function drawArrow(context: Context2D, { x, y }: Point): void {
  fill(context, x - 4, y - 5, 8, 3, INK);
  fill(context, x - 2, y - 2, 4, 2, INK);
  fill(context, x - 3, y - 4, 6, 1, MARKER);
  fill(context, x - 2, y - 3, 4, 1, MARKER);
  fill(context, x - 1, y - 2, 2, 1, MARKER);
}

/** Shows what the player can do now, or how it went. */
function drawHints(context: Context2D, lake: Lake): void {
  const { phase, seconds } = lake;

  if (phase === 'ready') {
    drawArrow(context, { x: LINE_X, y: -8 - (Math.floor(seconds * 3) % 2) * 2 });
  } else if (phase === 'released') {
    const y = Math.round(-30 - seconds * 14);
    fillEllipse(context, LINE_X + 22, y + 4, 9, 9, withAlpha(MARKER, 0.25));
    drawIcon(context, 'coin', LINE_X + 18, y);
  } else {
    drawBite(context, lake);
  }
}

/** A wooden frame around the picture. */
function drawFrame(context: Context2D): void {
  const { width, height } = PICTURE;
  fill(context, 0, 1, width, height - 2, INK);
  fill(context, 1, 0, width - 2, height, INK);
  fill(context, 1, 1, width - 2, height - 2, COLOURS.wood);
  fill(context, 1, 1, width - 2, 1, shadeColour(COLOURS.wood, 0.35));
  fill(context, 1, height - 2, width - 2, 1, COLOURS.darkWood);
  fill(context, BORDER - 1, BORDER - 1, WATER.width + 2, height - BORDER * 2 + 2, INK);
}

function drawScene(context: Context2D, lake: Lake, ease: number, setting: Setting): void {
  drawLandscape(context, setting);
  drawGlitter(context, setting);
  drawBeams(context, setting);
  drawMinnows(context, setting);
  drawCaustics(context, setting);
  drawLilyStems(context, setting);
  drawWeeds(context, setting);
  drawSnail(context, setting);
  drawBackSurface(context, setting);
  drawJetty(context, setting);
  drawAngler(context, lake, setting);

  // At night, everything near the jetty is dark except for what the lantern shines on.
  fill(context, 0, -AIR_HEIGHT, WATER.width, AIR_HEIGHT, withAlpha('#0e0c34', setting.darkness * 0.3));
  drawLanternLight(context, setting);

  drawSpecks(context, setting);
  drawBubbles(context, setting);
  drawSwimmingFish(context, lake, ease);

  if (lake.phase === 'fishing' && !lake.visitor) {
    drawReach(context, lake, ease);
  }

  drawFrontSurface(context, setting);
  drawTackle(context, lake, setting);
  drawCaughtFish(context, lake);
  drawSplashes(context, lake);
  drawForeground(context, setting);
  drawHints(context, lake);
}

/** Draws a cut through the lake, with the player on the jetty. */
export function drawLake(context: Context2D, lake: Lake, ease: number, setting: Setting): void {
  drawFrame(context);
  context.save();
  context.beginPath();
  context.rect(BORDER, BORDER, WATER.width, AIR_HEIGHT + WATER.depth);
  context.clip();
  context.translate(BORDER, WATER_TOP);
  drawScene(context, lake, ease, setting);
  context.restore();
}
