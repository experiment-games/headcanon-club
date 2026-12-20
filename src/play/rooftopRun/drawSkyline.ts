import { mixColours } from '../../drawing/colour';
import { createLayer, createShades, fill, fillGradient, wrap } from '../../drawing/paint';
import { fillEllipse } from '../../drawing/pixels';
import { createRandom } from '../../random';
import type { Context2D } from '../../types';
import { PICTURE, type Setting } from './paint';

// The city behind the roofs. Every layer goes by slower than the one in front of it.

const SKY = ['#0d0f33', '#1d1a4f', '#4a2a6b', '#8a3f74'];

/** Where the sky is at its brightest, above the street. */
const HORIZON = 44;

/** A piece of skyline that repeats. */
const STRIP_WIDTH = 480;

interface SkylineStyle {
  seed: number;
  /** How fast it goes by, compared to the roofs. */
  speed: number;
  colour: string;
  lowest: number;
  highest: number;
  width: [narrowest: number, widest: number];
  lights: string[];
  /** The share of the windows that are lit. */
  litShare: number;
}

const LAYERS: SkylineStyle[] = [
  {
    seed: 3,
    speed: 0.08,
    colour: '#2b2358',
    lowest: 46,
    highest: 104,
    width: [14, 26],
    lights: ['#6b4f8f'],
    litShare: 0.35,
  },
  {
    seed: 11,
    speed: 0.2,
    colour: '#231e49',
    lowest: 30,
    highest: 78,
    width: [20, 38],
    lights: ['#d9a35f', '#4fa9c9', '#b5608f'],
    litShare: 0.3,
  },
  {
    seed: 29,
    speed: 0.42,
    colour: '#191637',
    lowest: 10,
    highest: 46,
    width: [30, 58],
    lights: ['#ffd98a', '#5ef2ff', '#ff6fae'],
    litShare: 0.24,
  },
];

const random = createRandom(77);

const STARS = Array.from({ length: 420 }, () => ({
  x: Math.floor(random() * 640) - 320,
  y: HORIZON - 60 - Math.floor(random() * 420),
  isBright: random() < 0.25,
}));

interface Building {
  left: number;
  width: number;
  height: number;
}

function drawBuilding(
  context: Context2D,
  { colour, lights, litShare }: SkylineStyle,
  { left, width, height }: Building,
  pick: () => number,
): void {
  const top = HORIZON - height;
  const middle = left + Math.floor(width / 2);
  fill(context, left, top, width, height + 400, colour);
  fill(context, left, top, 1, height + 400, mixColours(colour, '#8a7fd0', 0.18));
  const kind = pick();

  if (kind < 0.3) {
    fill(context, middle, top - 14, 1, 14, colour);
    fill(context, middle, top - 15, 1, 1, '#ff6fae');
  } else if (kind < 0.55) {
    fill(context, left + 3, top - 5, Math.floor(width / 3), 5, colour);
  }

  for (let y = top + 5; y < HORIZON + 130; y += 6) {
    for (let x = left + 3; x < left + width - 3; x += 5) {
      if (pick() < litShare) {
        const light = lights[Math.floor(pick() * lights.length)];
        fill(context, x, y, 2, 3, mixColours(light, colour, 0.25));
      }
    }
  }
}

function createSkyline(style: SkylineStyle): (context: Context2D, setting: Setting) => void {
  return createLayer<Setting>(
    () => ({ left: 0, top: HORIZON - 130, width: STRIP_WIDTH, height: 540 }),
    () => 'skyline',
    (context) => {
      const pick = createRandom(style.seed);
      const [narrowest, widest] = style.width;

      for (let left = 0; left < STRIP_WIDTH;) {
        const width = Math.min(STRIP_WIDTH - left, Math.round(narrowest + pick() * (widest - narrowest)));
        const height = Math.round(style.lowest + pick() * (style.highest - style.lowest));
        drawBuilding(context, style, { left, width, height }, pick);
        left += width;
      }
    },
  );
}

const SKYLINES = LAYERS.map((style) => ({ ...style, draw: createSkyline(style) }));

const drawSky = createLayer<Setting>(
  ({ view }) => ({ ...view, height: Math.max(1, HORIZON - view.top) }),
  () => 'sky',
  (context, { view }) => {
    fillGradient(context, { ...view, height: HORIZON - view.top }, createShades(SKY, 14));

    for (const { x, y, isBright } of STARS) {
      fill(context, x, y, 1, 1, isBright ? '#fff8d6' : '#8f86c9');
    }

    const moon = { x: 78, y: PICTURE.top + 26 };

    for (const [radius, colour] of [
      [19, 'rgba(255, 241, 214, 0.07)'],
      [14, 'rgba(255, 241, 214, 0.1)'],
      [9, '#fff1d6'],
    ] as const) {
      fillEllipse(context, moon.x, moon.y, radius, radius, colour);
    }

    fillEllipse(context, moon.x - 3, moon.y - 2, 2, 2, '#ead9bd');
    fillEllipse(context, moon.x + 3, moon.y + 3, 1, 1, '#ead9bd');
  },
);

/** Draws everything that is behind the roofs. The distance is how far the skater is, in pixels. */
export function drawSkyline(context: Context2D, distance: number, setting: Setting): void {
  const { view } = setting;
  drawSky(context, setting);

  for (const { speed, colour, draw } of SKYLINES) {
    fill(context, view.left, HORIZON, view.width, Math.max(0, view.top + view.height - HORIZON), colour);
    const shift = wrap(Math.floor(distance * speed), STRIP_WIDTH);
    const first = Math.floor((view.left + shift) / STRIP_WIDTH);
    const last = Math.floor((view.left + view.width + shift) / STRIP_WIDTH);

    for (let i = first; i <= last; i++) {
      context.save();
      context.translate(i * STRIP_WIDTH - shift, 0);
      draw(context, setting);
      context.restore();
    }
  }
}
