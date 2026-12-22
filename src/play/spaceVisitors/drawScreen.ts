import { shadeColour, withAlpha } from '../../drawing/colour';
import { drawIcon, ICON_SIZE } from '../../drawing/icons';
import { createLayer, createShades, fill, fillGradient, isDithered } from '../../drawing/paint';
import { fillPolygon } from '../../drawing/pixels';
import { createRandom } from '../../random';
import type { Context2D, Point } from '../../types';
import { MARKER } from '../closeUpParts';
import { drawRocketShape, drawVisitor, VISITOR_COLOURS, VISITOR_SHAPES } from './shapes';
import {
  DEPARTURE_SECONDS,
  getVisitorLook,
  getVisitorPosition,
  isDizzy,
  isSafe,
  ROCKET,
  ROCKET_Y,
  SCREEN,
  VISITOR,
  type Visit,
} from './visit';

// What is on the screen of the cabinet, and the glass in front of it.

const SLIME = '#b9cf3a';

/** How long the trail of a visitor on their way home gets, in pixels. */
const MAXIMUM_TRAIL_LENGTH = 10;

/** How much of the rocket shows while nothing can hit it. */
const SAFE_ROCKET_OPACITY = 0.45;

/** How far the corners of the glass are rounded: how much of each of the first rows is missing. */
const CORNER_INSETS = [5, 3, 2, 1, 1];

const PLANET = { x: 143, y: 88, radius: 17 };
const MOON = { x: 24, y: 70, radius: 5 };

const random = createRandom(7);

/** Stars that are closer move faster, and are brighter. */
const STARS = Array.from({ length: 64 }, (_value, i) => ({
  x: Math.floor(random() * SCREEN.width),
  y: random() * SCREEN.height,
  speed: [1.2, 2.6, 5][i % 3],
  colour: ['#5b6bb0', '#8fa0dd', '#e6ecff'][i % 3],
}));

const SHOOTING_STAR_SECONDS = 9;

const FIREWORKS = [
  { x: 44, y: 44, start: 0 },
  { x: 128, y: 36, start: 0.18 },
  { x: 88, y: 66, start: 0.36 },
  { x: 30, y: 78, start: 0.52 },
  { x: 146, y: 72, start: 0.64 },
];
const FIREWORK_SECONDS = 0.7;

/** Draws a ball with its light on the left, and a soft edge between light and dark. */
function drawWorld(context: Context2D, { x, y, radius }: Point & { radius: number }, colours: string[]): void {
  for (let offsetY = -radius; offsetY <= radius; offsetY++) {
    for (let offsetX = -radius; offsetX <= radius; offsetX++) {
      if (Math.hypot(offsetX, offsetY) <= radius) {
        const shade = (offsetX * 0.75 + offsetY * 0.66 + Math.sin(offsetY * 0.8) * 1.5) / radius;
        const level = Math.max(0, Math.min(colours.length - 1.01, (shade + 0.75) * 0.62 * colours.length));
        const isNext = isDithered(x + offsetX, y + offsetY, level % 1);
        fill(context, x + offsetX, y + offsetY, 1, 1, colours[Math.floor(level) + (isNext ? 1 : 0)]);
      }
    }
  }
}

/** Half of the ring around the planet: the part behind it (-1) or in front of it (1). */
function drawRing(context: Context2D, side: -1 | 1): void {
  for (let i = 0; i <= 180; i += 1) {
    const angle = (i / 180) * Math.PI;

    for (const [radius, colour] of [
      [27, '#5a68b8'],
      [24, '#7384d0'],
    ] as const) {
      const x = PLANET.x + Math.cos(angle) * radius;
      const y = PLANET.y + side * Math.sin(angle) * radius * 0.24 + Math.cos(angle) * radius * 0.22;
      fill(context, x, y, 1, 1, colour);
    }
  }
}

/** Space is dark, so that the game stands out. Clouds of dust give it some colour. */
const drawSpace = createLayer<void>(
  () => ({ left: 0, top: 0, ...SCREEN }),
  () => 'space',
  (context) => {
    const colours = ['#0f1238', '#161a4c', '#1c2459', '#1a2c60', '#142550'];
    fillGradient(context, { left: 0, top: 0, ...SCREEN }, createShades(colours, 9));

    for (let y = 0; y < SCREEN.height; y++) {
      for (let x = 0; x < SCREEN.width; x++) {
        const wave = Math.sin(x * 0.035 + y * 0.05) + Math.sin(x * 0.06 - y * 0.032 + 2) + Math.sin(y * 0.08 + 1) * 0.5;

        if (isDithered(x, y, (wave - 0.9) * 0.5)) {
          fill(context, x, y, 1, 1, withAlpha('#6b4bb0', 0.34));
        } else if (isDithered(x, y, (-wave - 1.1) * 0.5)) {
          fill(context, x, y, 1, 1, withAlpha('#2b7f9c', 0.3));
        }
      }
    }

    drawWorld(context, MOON, ['#7782b4', '#56619a', '#3a4379']);
    drawRing(context, -1);
    drawWorld(context, PLANET, ['#5d74c4', '#4760b0', '#374c98', '#283a7c', '#1c2a60']);
    drawRing(context, 1);
  },
);

function drawStars(context: Context2D, now: number): void {
  STARS.forEach(({ x, y, speed, colour }, i) => {
    const isTwinkling = Math.floor(now * 2 + i) % 11 === 0;
    const top = (y + now * speed) % SCREEN.height;
    const isBehindPlanet = Math.hypot(x - PLANET.x, top - PLANET.y) <= PLANET.radius + 1;

    if (!isTwinkling && !isBehindPlanet) {
      fill(context, x, top, 1, 1, colour);
    }
  });

  const progress = (now % SHOOTING_STAR_SECONDS) / 0.6;

  if (progress < 1) {
    for (let i = 0; i < 9; i++) {
      const distance = progress * 70 - i * 2;
      fill(context, 24 + distance * 1.6, 12 + distance * 0.5, 2, 1, withAlpha('#dfe6ff', 0.5 - i * 0.05));
    }
  }
}

function drawFleet(context: Context2D, visit: Visit): void {
  for (const visitor of visit.visitors) {
    const look = getVisitorLook(visit, visitor);
    const colour = VISITOR_COLOURS[look % VISITOR_COLOURS.length];
    const position = getVisitorPosition(visit, visitor);
    drawVisitor(context, position, look % VISITOR_SHAPES.length, colour, visit.stepCount % 2);
  }
}

/** Visitors fly up and away, faster and faster, with a trail behind them. */
function drawDepartures(context: Context2D, { departures }: Visit): void {
  for (const { x, y: startY, look, seconds } of departures) {
    const progress = seconds / DEPARTURE_SECONDS;
    const y = Math.round(startY - (startY + VISITOR.height) * progress ** 2);
    const colour = VISITOR_COLOURS[look % VISITOR_COLOURS.length];
    const trailLength = Math.min(startY - y, MAXIMUM_TRAIL_LENGTH);
    fill(context, x - 0.5, y + VISITOR.height / 2, 1, trailLength, withAlpha(colour, 0.5));
    drawVisitor(context, { x, y }, look % VISITOR_SHAPES.length, colour, 0);
  }
}

/** Stars with a tail of light, and blobs that drip. */
function drawShots(context: Context2D, { shots, blobs }: Visit): void {
  for (const { x, y } of shots) {
    for (let i = 0; i < 5; i++) {
      fill(context, x - 1, y + 3 + i * 2, 1, 2, withAlpha(MARKER, 0.55 - i * 0.1));
    }

    fill(context, x - 1, y - 2, 1, 5, MARKER);
    fill(context, x - 3, y, 5, 1, MARKER);
    fill(context, x - 2, y - 1, 3, 3, '#fff3c4');
  }

  for (const { x, y } of blobs) {
    fill(context, x - 1, y - 7, 1, 2, withAlpha(SLIME, 0.5));
    fill(context, x, y - 5, 1, 2, withAlpha(SLIME, 0.75));
    fill(context, x - 1, y - 3, 2, 2, SLIME);
    fill(context, x - 2, y - 1, 4, 4, SLIME);
    fill(context, x - 2, y + 2, 4, 1, shadeColour(SLIME, -0.25));
    fill(context, x - 1, y, 1, 1, shadeColour(SLIME, 0.6));
  }
}

/** It shakes while it is dizzy, with stars around it, and is see-through for as long as nothing can hit it. */
function drawRocket(context: Context2D, visit: Visit): void {
  const { rocketX, seconds, secondsSinceHit } = visit;
  const isRocketDizzy = isDizzy(visit);
  const x = rocketX + (isRocketDizzy ? Math.round(Math.sin(secondsSinceHit * 40) * 2) : 0);
  const flameLength = 2 + (Math.floor(seconds * 10) % 3);
  const flameTop = ROCKET_Y + ROCKET.height / 2 - 1;
  context.save();
  context.globalAlpha = isSafe(visit) ? SAFE_ROCKET_OPACITY : 1;
  fill(context, x - 1.5, flameTop, 3, flameLength, '#ff9d4d');
  fill(context, x - 0.5, flameTop, 1, flameLength - 1, '#fff3c4');
  drawRocketShape(context, { x, y: ROCKET_Y });
  context.restore();

  if (isRocketDizzy) {
    for (let i = 0; i < 3; i++) {
      const angle = secondsSinceHit * 7 + (i / 3) * Math.PI * 2;
      const x = rocketX + Math.cos(angle) * 9;
      const y = ROCKET_Y - 7 + Math.sin(angle) * 3;
      fill(context, x - 1, y, 3, 1, MARKER);
      fill(context, x, y - 1, 1, 3, MARKER);
    }
  }
}

/** Fireworks for a whole fleet that went home, around the coin for it. */
function drawFireworks(context: Context2D, { seconds }: Visit): void {
  FIREWORKS.forEach(({ x, y, start }, index) => {
    const progress = (seconds - start) / FIREWORK_SECONDS;

    if (progress <= 0 || progress >= 1) {
      return;
    }

    const colour = VISITOR_COLOURS[index % VISITOR_COLOURS.length];
    const reach = 1 - (1 - progress) ** 2;

    for (let i = 0; i < 20; i++) {
      const angle = (i / 20) * Math.PI * 2;
      const distance = reach * (i % 2 ? 20 : 13);
      const fall = progress ** 2 * 9;
      const size = progress < 0.6 ? 2 : 1;
      const spark = i % 2 ? colour : '#ffffff';
      const left = x + Math.cos(angle) * distance;
      fill(context, left, y + Math.sin(angle) * distance + fall, size, size, withAlpha(spark, 1 - progress * 0.6));
    }
  });

  const top = Math.round(SCREEN.height / 2 - seconds * 14);
  drawIcon(context, 'coin', (SCREEN.width - ICON_SIZE - 1) / 2, top);
}

/** A smaller version of the arrow above the player in the room. */
function drawArrow(context: Context2D, x: number, bottom: number): void {
  fill(context, x - 3, bottom - 4, 6, 1, MARKER);
  fill(context, x - 2, bottom - 3, 4, 1, MARKER);
  fill(context, x - 1, bottom - 2, 2, 1, MARKER);
}

/** The lines of an old screen, which is darker at its edges, and the light of the room on its curved glass. */
function drawGlass(context: Context2D, now: number): void {
  const { width, height } = SCREEN;

  for (let y = 0; y < height; y += 2) {
    fill(context, 0, y, width, 1, 'rgba(13,10,36,.16)');
  }

  fill(context, 0, ((now * 26) % (height + 40)) - 20, width, 12, 'rgba(255,255,255,.025)');

  for (let i = 0; i < 4; i++) {
    const shade = withAlpha('#070518', 0.26 - i * 0.06);
    fill(context, 0, i, width, 1, shade);
    fill(context, 0, height - 1 - i, width, 1, shade);
    fill(context, i, 0, 1, height, shade);
    fill(context, width - 1 - i, 0, 1, height, shade);
  }

  for (const [left, beamWidth, alpha] of [
    [10, 22, 0.045],
    [38, 7, 0.035],
  ]) {
    fillPolygon(
      context,
      [
        [left + 34, 0],
        [left + 34 + beamWidth, 0],
        [left - 34 + beamWidth, height],
        [left - 34, height],
      ],
      withAlpha('#dff6ff', alpha),
    );
  }
}

/** Keeps everything inside the glass, which has round corners. */
function clipToGlass(context: Context2D): void {
  const { width, height } = SCREEN;
  const rows = CORNER_INSETS.length;
  context.beginPath();
  context.rect(0, rows, width, height - rows * 2);

  CORNER_INSETS.forEach((inset, i) => {
    context.rect(inset, i, width - inset * 2, 1);
    context.rect(inset, height - 1 - i, width - inset * 2, 1);
  });
  context.clip();
}

export function drawScreen(context: Context2D, visit: Visit, now: number): void {
  const { phase, seconds, rocketX } = visit;
  context.save();
  clipToGlass(context);
  drawSpace(context);
  drawStars(context, now);
  drawFleet(context, visit);
  drawDepartures(context, visit);
  drawShots(context, visit);
  drawRocket(context, visit);

  if (phase === 'ready') {
    drawArrow(context, Math.round(rocketX), ROCKET_Y - 7 - (Math.floor(seconds * 3) % 2));
  } else if (phase === 'cleared') {
    drawFireworks(context, visit);
  }

  drawGlass(context, now);
  context.restore();
}
