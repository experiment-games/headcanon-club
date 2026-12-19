import { AVATAR_SIZE, getAvatarSprites } from '../../avatar/avatarSprites';
import { BLEND_STEPS, STANDING_STILL } from '../../avatar/posture';
import { mixColours, shadeColour, withAlpha } from '../../drawing/colour';
import { drawRows, fill } from '../../drawing/paint';
import { fillEllipse } from '../../drawing/pixels';
import type { Context2D } from '../../types';
import { drawArrow, INK, MARKER } from '../closeUpParts';
import { drawView } from './drawView';
import { type Flight, type Ring, RINGS_PER_FLIGHT } from './flight';
import { dim, FOCUS, getWaterY, project, type Setting } from './paint';

/** The facings that show someone from behind: flying to the left, straight ahead and to the right. */
const FACINGS = { left: 4, ahead: 5, right: 6 };

/** How fast someone has to go sideways before the broom turns. */
const TURNING_SPEED = 70;

/** How far the middle of the body is above the feet in the sprite, in pixels. */
const BODY_HEIGHT = 17;

const PUFF_COUNT = 22;

/** How thick the cloud of a ring is, compared to its size. */
const PUFF_SIZE = 0.25;

/** Puffs differ in size, so that the ring looks like a cloud and not like a string of beads. */
const PUFF_SIZES = [1, 0.62, 0.86, 0.7, 1.08, 0.58, 0.92];

/** A small ring of the progress, with light on its upper left. */
const RING_PICTURE = ['..lllr..', '.llrrrr.', 'llr..rrr', 'lr....rr', 'lr....rr', 'rrr..rrr', '.rrrrrr.', '..rrrr..'];
const PROGRESS_STEP = 11;

const SPARK_COUNT = 10;
const GOLD = '#ffd76a';
const MISSED = '#8d96b3';

const CLOUD_COUNT = 9;
const CLOUD_REACH = 8;

function getRingColour({ state }: Ring, isNext: boolean, setting: Setting): string {
  if (state === 'hit') {
    return GOLD;
  }

  const cloud = dim(state === 'missed' ? MISSED : '#ffffff', setting, 0.45);

  return isNext ? mixColours(cloud, GOLD, 0.35) : cloud;
}

/** Draws a circle of puffs. Once the player has gone through, it spreads out and turns to gold. */
function drawRing(context: Context2D, flight: Flight, ring: Ring, isNext: boolean, setting: Setting): void {
  const { distance, state } = ring;
  const centre = project(flight, ring, distance);
  const passed = Math.max(0, 1 - distance);
  const radius = (ring.radius * (1 + (state === 'hit' ? passed * 0.6 : 0))) / distance;
  const puff = Math.max(1, radius * PUFF_SIZE);
  const colour = getRingColour(ring, isNext, setting);

  // It comes out of the haze, and is gone before it would cover the whole picture.
  context.globalAlpha = Math.max(0, Math.min(1, (7.2 - distance) * 1.2, 1 - passed * 1.5));

  for (const { shade, drop, scale } of [
    { shade: -0.26, drop: puff * 0.4, scale: 1.05 },
    { shade: 0, drop: 0, scale: 1 },
    { shade: 0.6, drop: -puff * 0.3, scale: 0.55 },
  ]) {
    for (let i = 0; i < PUFF_COUNT; i++) {
      const angle = (i / PUFF_COUNT) * Math.PI * 2;
      const size = puff * PUFF_SIZES[i % PUFF_SIZES.length] * scale;
      fillEllipse(
        context,
        centre.x + Math.cos(angle) * (radius + puff * 0.6),
        centre.y + Math.sin(angle) * (radius + puff * 0.6) + drop,
        size,
        Math.max(1, Math.round(size * 0.9)),
        shadeColour(colour, shade),
      );
    }
  }

  if (state === 'hit') {
    drawSparks(context, centre.x, centre.y, radius, passed);
  }

  context.globalAlpha = 1;
}

function drawSparks(context: Context2D, x: number, y: number, radius: number, progress: number): void {
  for (let i = 0; i < SPARK_COUNT; i++) {
    const angle = (i / SPARK_COUNT) * Math.PI * 2 + 0.3;
    const distance = radius * (0.5 + progress * 1.1);
    const sparkX = Math.round(x + Math.cos(angle) * distance);
    const sparkY = Math.round(y + Math.sin(angle) * distance);
    fill(context, sparkX - 1, sparkY, 3, 1, '#fffdf6');
    fill(context, sparkX, sparkY - 1, 1, 3, '#fffdf6');
  }
}

/** Draws small clouds that go by on both sides, never where the player can be. */
function drawPassingClouds(context: Context2D, flight: Flight, setting: Setting): void {
  for (let i = 0; i < CLOUD_COUNT; i++) {
    const distance = ((((i / CLOUD_COUNT) * CLOUD_REACH - flight.travelled) % CLOUD_REACH) + CLOUD_REACH) % CLOUD_REACH;

    if (distance < 0.9) {
      continue;
    }

    const side = i % 2 ? 1 : -1;
    const place = { x: side * (175 + ((i * 47) % 90)), y: -70 + ((i * 61) % 130) };
    const { x, y } = project(flight, place, distance);
    const size = 22 / distance;
    context.globalAlpha = Math.min(0.75, (CLOUD_REACH - distance) * 0.4);

    for (const [offset, rise, scale, shade] of [
      [0, -0.25, 1.5, -0.16],
      [-0.8, 0, 0.8, 0],
      [0.1, 0.35, 1, 0],
      [0.9, 0.05, 0.75, 0],
    ]) {
      const colour = shadeColour(dim('#ffffff', setting, 0.5), shade);
      fillEllipse(
        context,
        x + offset * size,
        y - rise * size,
        size * scale,
        Math.max(1, Math.round(size * 0.55 * Math.min(1, scale))),
        colour,
      );
    }
  }

  context.globalAlpha = 1;
}

function getFacing({ speed }: Flight): number {
  if (Math.abs(speed) < TURNING_SPEED) {
    return FACINGS.ahead;
  }

  return speed < 0 ? FACINGS.left : FACINGS.right;
}

function drawFlyer(context: Context2D, flight: Flight, { flyer, now }: Setting): void {
  const { x, y } = project(flight, flight, 1);
  const bob = flight.isStarted ? Math.sin(now * 5) : Math.sin(now * 2.4) * 2;
  const stance = { ...STANDING_STILL, pose: 'fly' as const, blend: BLEND_STEPS, frame: flight.isStarted ? 1 : 0 };
  const { canvas } = getAvatarSprites(flyer, getFacing(flight), stance).body;
  const shadowY = getWaterY(flight, 1);
  fillEllipse(context, x, shadowY, 13, 3, withAlpha(INK, 0.22));
  context.drawImage(canvas, Math.round(x) - AVATAR_SIZE.feetX, Math.round(y + bob) - AVATAR_SIZE.feetY + BODY_HEIGHT);
}

/** Shows how many rings are left of this flight, below the player where there is only water. */
function drawProgress(context: Context2D, { hitCount }: Flight): void {
  const left = -Math.round((RINGS_PER_FLIGHT * PROGRESS_STEP - 2) / 2);
  const top = FOCUS.top + FOCUS.height - RING_PICTURE.length - 4;

  for (let i = 0; i < RINGS_PER_FLIGHT; i++) {
    const colours = i < hitCount ? { r: MARKER, l: '#fff3c4' } : { r: withAlpha(INK, 0.5), l: withAlpha(INK, 0.5) };
    drawRows(context, RING_PICTURE, colours, { x: left + i * PROGRESS_STEP, y: top });
  }
}

/** Draws the flight from behind the player, with what is furthest away first. */
export function drawFlight(context: Context2D, flight: Flight, setting: Setting): void {
  const next = flight.rings.findLast(({ state }) => state === 'ahead');
  const isBehindFlyer = ({ distance }: Ring) => distance > 1;
  drawView(context, flight, setting);
  drawPassingClouds(context, flight, setting);

  for (const ring of flight.rings.filter(isBehindFlyer)) {
    drawRing(context, flight, ring, ring === next, setting);
  }

  drawFlyer(context, flight, setting);

  for (const ring of flight.rings.filter((candidate) => !isBehindFlyer(candidate))) {
    drawRing(context, flight, ring, false, setting);
  }

  drawProgress(context, flight);

  if (!flight.isStarted && next) {
    const { x, y } = project(flight, next, next.distance);
    const hop = (Math.floor(setting.now * 3) % 2) * 2;
    drawArrow(context, { x: Math.round(x), y: Math.round(y - next.radius / next.distance) - 6 - hop });
  }
}
