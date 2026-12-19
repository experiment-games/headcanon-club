import { getAvatarSprites } from '../../avatar/avatarSprites';
import { BLEND_STEPS, STANDING_STILL } from '../../avatar/posture';
import { shadeColour, withAlpha } from '../../drawing/colour';
import { drawLine, fillEllipse } from '../../drawing/pixels';
import { fill } from '../../drawing/paint';
import type { Context2D, Point } from '../../types';
import { DECK } from './jetty';
import { type Lake, LINE_X } from './lake';
import { type Setting } from './paint';
import { getWaveHeight } from './surface';

// The player on the edge of the jetty, with everything between their hands and the fish.

const INK = '#1b1730';
const GRIP = '#2f8088';
const ROD = '#a8482f';
const ROD_LIGHT = '#e8895a';
const METAL = '#b9c2da';
const LINE = '#fffdf6';

const SEAT: Point = { x: 65, y: DECK.top - 1 };
const FACING = 7;

/** Where the nearest hand is in every frame of the pose, from the seat. */
const HANDS: Point[] = [
  { x: 6, y: -7 },
  { x: 5, y: -8 },
  { x: 3, y: -8 },
  { x: 3, y: -8 },
];

const ROD_TIP: Point = { x: LINE_X - 1, y: -55 };
const ROD_STEPS = 110;

/** Where the line goes through a ring on the rod, from the hands (0) to the tip (1). */
const ROD_RINGS = [0.3, 0.5, 0.68, 0.84, 1];

const TUG_SECONDS = 0.15;
const CAST_SECONDS = 0.4;
const FLOAT_DISTANCE = 9;

/** Whether the fish at the bait has it in its mouth, also if that is only for a nibble. */
export function isTugging({ visitor }: Lake): boolean {
  return visitor !== null && (visitor.isBiting || visitor.secondsSinceNibble < TUG_SECONDS);
}

/** Where the bait is drawn. A nibble gives it a small tug, and a bite pulls it down for as long as it lasts. */
export function getBait(lake: Lake): Point {
  const { baitDepth, visitor, seconds } = lake;

  if (visitor?.isBiting) {
    return { x: LINE_X + Math.round(Math.sin(seconds * 40)), y: Math.round(baitDepth) + 4 };
  }

  return { x: LINE_X, y: Math.round(baitDepth) + (isTugging(lake) ? 2 : 0) };
}

/** How far the player leans back, from 0 to 1, and how far the tip of the rod is pulled down, in pixels. */
interface Strain {
  lean: number;
  bend: number;
}

function getStrain(lake: Lake): Strain {
  const { phase, seconds, visitor } = lake;

  switch (phase) {
    case 'caught': {
      const lean = Math.min(1, seconds / 0.15);

      return { lean, bend: lean * 17 + Math.sin(seconds * 24) * 1.5 };
    }

    // The rod springs back and forth once nothing pulls on it any more.
    case 'released':
      return { lean: Math.max(0, 1 - seconds / 0.4), bend: 11 * Math.exp(-seconds * 4) * Math.cos(seconds * 18) };

    case 'missed':
      return { lean: Math.max(0, 0.7 - seconds), bend: -8 * Math.exp(-seconds * 4) * Math.cos(seconds * 18) };

    case 'fishing':
      if (seconds < CAST_SECONDS) {
        const swing = Math.sin((seconds / CAST_SECONDS) * Math.PI);

        return { lean: swing * 0.8, bend: -swing * 7 };
      }

      return { lean: 0, bend: visitor?.isBiting ? 10 + Math.sin(seconds * 30) * 2 : isTugging(lake) ? 4 : 0 };

    default:
      return { lean: 0, bend: Math.sin(seconds * 1.6) * 0.8 };
  }
}

function getLeanFrame({ lean }: Strain): number {
  return Math.round(lean * (HANDS.length - 1));
}

/** The rod is a curve from the hands to its tip, which first goes the way that the player points it. */
interface Rod {
  hands: Point;
  middle: Point;
  tip: Point;
}

function getRod(lake: Lake): Rod {
  const strain = getStrain(lake);
  const { lean, bend } = strain;
  const hand = HANDS[getLeanFrame(strain)];
  const hands = { x: SEAT.x + hand.x, y: SEAT.y + hand.y };

  return {
    hands,
    middle: { x: hands.x + 46 - lean * 14, y: hands.y - 29 - lean * 12 },
    tip: { x: ROD_TIP.x - lean * 5, y: ROD_TIP.y + bend },
  };
}

/** A point on the rod. Below 0 is the end of the handle, behind the hands. */
function getRodPoint({ hands, middle, tip }: Rod, progress: number): Point {
  if (progress < 0) {
    return { x: hands.x + (middle.x - hands.x) * progress * 2, y: hands.y + (middle.y - hands.y) * progress * 2 };
  }

  const mix = (start: number, control: number, end: number) =>
    (1 - progress) ** 2 * start + 2 * progress * (1 - progress) * control + progress ** 2 * end;

  return { x: mix(hands.x, middle.x, tip.x), y: mix(hands.y, middle.y, tip.y) };
}

const HANDLE_START = -0.07;
const HANDLE_END = 0.14;

function drawRod(context: Context2D, rod: Rod, reelTurns: number): void {
  const points = Array.from({ length: ROD_STEPS }, (_value, i) => {
    const progress = HANDLE_START + (i / (ROD_STEPS - 1)) * (1 - HANDLE_START);
    const isHandle = progress < HANDLE_END;
    const thickness = isHandle ? 3 : progress < 0.55 ? 2 : 1;

    return { ...getRodPoint(rod, progress), progress, isHandle, thickness };
  });

  for (const { x, y, thickness } of points) {
    fill(context, x - 1, y - 1, thickness + 2, thickness + 2, INK);
  }

  for (const { x, y, progress, isHandle, thickness } of points) {
    const isBinding = ROD_RINGS.some((ring) => Math.abs(ring - progress) < 0.018);
    const colour = isHandle ? GRIP : isBinding ? METAL : ROD;
    fill(context, x, y, thickness, thickness, colour);

    if (thickness > 1 && !isBinding) {
      fill(context, x, y, 1, 1, isHandle ? shadeColour(GRIP, 0.4) : ROD_LIGHT);
    }
  }

  // The reel, with a handle that goes around
  const reel = getRodPoint(rod, 0.1);
  const [reelX, reelY] = [Math.round(reel.x) + 1, Math.round(reel.y) + 6];
  fillEllipse(context, reelX, reelY, 5, 4, INK);
  fillEllipse(context, reelX, reelY, 4, 3, METAL);
  fillEllipse(context, reelX, reelY, 2, 1, '#5d6787');
  fill(context, reelX + Math.cos(reelTurns) * 4 - 1, reelY + Math.sin(reelTurns) * 4 - 1, 3, 3, INK);
  fill(context, reelX + Math.cos(reelTurns) * 4, reelY + Math.sin(reelTurns) * 4, 1, 1, '#ee6a5b');

  // The line goes from the reel through the rings.
  let previous: Point = { x: reelX + 2, y: reelY - 3 };

  for (const ring of ROD_RINGS) {
    const { x, y } = getRodPoint(rod, ring);
    const next = { x, y: y + 2 };
    drawLine(context, [previous.x, previous.y], [next.x, next.y], withAlpha(LINE, 0.6));
    previous = next;
  }
}

/** The fingers of the nearest hand, which close around the handle in front of it. */
function drawFingers(context: Context2D, { hands }: Rod, skin: string): void {
  const [left, top] = [Math.round(hands.x) - 2, Math.round(hands.y) - 2];
  fill(context, left - 1, top, 6, 5, INK);
  fill(context, left, top - 1, 4, 7, INK);
  fill(context, left, top, 4, 5, skin);
  fill(context, left, top, 4, 1, shadeColour(skin, 0.2));
  fill(context, left + 1, top + 2, 3, 1, shadeColour(skin, -0.22));
  fill(context, left, top + 4, 4, 1, shadeColour(skin, -0.22));
}

function drawFloat(context: Context2D, x: number, y: number): void {
  fill(context, x, y - 5, 1, 3, INK);
  fill(context, x - 2, y - 3, 5, 7, INK);
  fill(context, x - 1, y + 4, 3, 1, INK);
  fill(context, x - 1, y - 2, 3, 3, '#ee4f45');
  fill(context, x - 1, y - 2, 1, 2, '#ff9d8f');
  fill(context, x - 1, y + 1, 3, 2, '#fffdf6');
  fill(context, x, y + 3, 1, 1, '#c9cfe0');
}

/** A hook with bread on it. A fish that gets away takes the bread along. */
function drawHook(context: Context2D, { x, y }: Point, hasBread: boolean): void {
  fill(context, x, y - 5, 1, 7, METAL);
  fill(context, x - 3, y + 2, 3, 1, METAL);
  fill(context, x - 4, y, 1, 2, METAL);

  if (hasBread) {
    fill(context, x - 4, y - 2, 8, 5, INK);
    fill(context, x - 3, y - 3, 6, 7, INK);
    fill(context, x - 3, y - 2, 6, 5, '#c9823f');
    fill(context, x - 2, y - 1, 4, 3, '#fbe3ad');
    fill(context, x - 3, y - 2, 4, 1, '#e8ab62');
    fill(context, x, y, 1, 1, '#e3bf7c');
  }
}

/** The line hangs from the tip to the float, and from there straight down to the hook. */
function drawLineAndFloat(context: Context2D, lake: Lake, setting: Setting, tip: Point): void {
  const { phase, visitor } = lake;
  const bait = getBait(lake);
  const isTight = phase !== 'fishing' || visitor?.isBiting === true;
  const pulledDepth = visitor?.isBiting ? 7 : isTugging(lake) ? 3 : 0;
  const surface = getWaveHeight(LINE_X, setting) + Math.round(Math.sin(setting.now * 2) * 0.6) + pulledDepth;
  const floatY = Math.min(surface, bait.y - FLOAT_DISTANCE);
  const slack = isTight ? 0 : 5;
  const steps = Math.max(1, Math.round(floatY - 5 - tip.y));

  for (let i = 0; i <= steps; i++) {
    const progress = i / steps;
    const x = tip.x + (LINE_X - tip.x) * progress + Math.sin(progress * Math.PI) * slack;
    fill(context, x, tip.y + i, 1, 1, withAlpha(LINE, 0.85));
  }

  drawLine(context, [LINE_X, floatY + 4], [bait.x, bait.y - 5], withAlpha('#e9fbff', 0.55));
  drawFloat(context, LINE_X, floatY);

  // While the fish holds the bread, it is in its mouth.
  if (phase !== 'caught' && !visitor?.isBiting) {
    drawHook(context, bait, phase === 'ready' || phase === 'fishing');
  }
}

export function drawTackle(context: Context2D, lake: Lake, setting: Setting): void {
  const rod = getRod(lake);
  const isReeling = lake.phase === 'caught' || lake.phase === 'missed';
  drawLineAndFloat(context, lake, setting, rod.tip);
  drawRod(context, rod, isReeling ? lake.seconds * 22 : 0.6);
  drawFingers(context, rod, setting.angler.skin);
}

/** Small clouds of breath in the cold. */
function drawBreath(context: Context2D, { now }: Setting): void {
  const progress = (now * 0.4) % 1;

  if (progress < 0.6) {
    const size = 1 + Math.floor(progress * 5);
    const colour = withAlpha('#ffffff', 0.5 * (1 - progress / 0.6));
    fillEllipse(context, SEAT.x + 14 + progress * 16, SEAT.y - 24 - progress * 7, size + 1, size, colour);
  }
}

/** The player sits with their legs over the edge, and leans back to pull. */
export function drawAngler(context: Context2D, lake: Lake, setting: Setting): void {
  const frame = getLeanFrame(getStrain(lake));
  const isBlinking = setting.now % 3.7 < 0.13;
  const stance = { ...STANDING_STILL, pose: 'fish' as const, frame, blend: BLEND_STEPS, isSeated: true, isBlinking };
  const { body, hangingLegs } = getAvatarSprites(setting.angler, FACING, stance);

  for (const sprite of [hangingLegs, body]) {
    if (sprite) {
      context.drawImage(sprite.canvas, SEAT.x - 20, SEAT.y - 52);
    }
  }

  if (setting.hasSnow) {
    drawBreath(context, setting);
  }
}
