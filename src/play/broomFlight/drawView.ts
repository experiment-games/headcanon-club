import { mixColours, shadeColour, withAlpha } from '../../drawing/colour';
import { createLayer, createShades, fill, fillGradient, wrap } from '../../drawing/paint';
import { fillEllipse } from '../../drawing/pixels';
import { createRandom } from '../../random';
import type { Context2D } from '../../types';
import type { Flight } from './flight';
import { dim, getCamera, getWaterY, HORIZON, project, type Setting } from './paint';

// Everything that the player flies over and towards: the sky, the castle on the other side of the lake, and the water.

/** How much further than the view the far shore is drawn, because it moves a bit when the player steers. */
const SHORE_MARGIN = 24;

/** How much the far shore and the clouds above it move along. */
const SHORE_SHIFT = 0.28;
const CLOUD_SHIFT = 0.16;

const SUNRISE = 6;
const SUNSET = 20;

const WATER = ['#8fdcec', '#4fb2dc', '#3790c4', '#2b76ad'];
const ICE = ['#dff3fa', '#b9dfee', '#9accdf', '#84b9d0'];

const STONE = '#b3adc9';
const ROOF = '#6a4fb3';
const LIT_WINDOW = '#ffdc7a';

const random = createRandom(41);

const STARS = Array.from({ length: 700 }, () => ({
  x: -320 + Math.floor(random() * 640),
  y: -420 + Math.floor(random() * (410 + HORIZON)),
  isBright: random() < 0.3,
}));

const CLOUDS = Array.from({ length: 16 }, (_value, i) => ({
  x: -300 + ((i * 137) % 600),
  y: HORIZON - 20 - ((i * 53) % 190),
  size: 0.7 + random() * 0.9,
}));

/** The towers of the castle: how far they are from its middle, their width, their height, and that of their roof. */
const TOWERS = [
  { x: -27, width: 8, height: 17, roof: 10 },
  { x: -13, width: 10, height: 24, roof: 13 },
  { x: 16, width: 9, height: 20, roof: 12 },
  { x: 30, width: 7, height: 13, roof: 9 },
];

/** The streaks on the water: where they are across it, and at which part of the way. */
const STREAKS = Array.from({ length: 90 }, () => ({
  x: -900 + random() * 1800,
  offset: random(),
  length: 14 + random() * 26,
  isLight: random() < 0.6,
}));

const STREAK_REACH = 9;

function drawOrb(context: Context2D, setting: Setting): void {
  const { hour } = setting;
  const isSun = hour >= SUNRISE && hour < SUNSET;
  const length = isSun ? SUNSET - SUNRISE : 24 - SUNSET + SUNRISE;
  const progress = ((hour - (isSun ? SUNRISE : SUNSET) + 24) % 24) / length;
  const x = Math.round(-96 + progress * 192);
  const y = Math.round(HORIZON - 6 - Math.sin(progress * Math.PI) * 42);
  const colour = isSun ? '#fff1b5' : '#eef0ff';

  for (const radius of [24, 17, 12]) {
    fillEllipse(context, x, y, radius, radius, withAlpha(colour, 0.12));
  }

  fillEllipse(context, x, y, 7, 7, colour);
}

const drawSky = createLayer<Setting>(
  ({ view }) => ({ ...view, height: Math.max(1, HORIZON - view.top) }),
  ({ hour }) => String(Math.round(hour * 4)),
  (context, setting) => {
    const { view, sky, darkness } = setting;
    fillGradient(context, { ...view, height: HORIZON - view.top }, createShades([sky.top, sky.bottom], 10));

    if (darkness > 0.4) {
      for (const { x, y, isBright } of STARS) {
        fill(context, x, y, 1, 1, withAlpha('#fff8d6', (darkness - 0.4) * (isBright ? 1.6 : 0.8)));
      }
    }

    drawOrb(context, setting);
  },
);

/** Draws clouds with a flat bottom, which drift along slowly. */
function drawFarClouds(context: Context2D, flight: Flight, setting: Setting): void {
  const { sky, view, now } = setting;
  const light = mixColours(dim('#ffffff', setting, 0.7), sky.bottom, 0.2);
  const dark = mixColours(light, sky.top, 0.3);
  const shift = getCamera(flight).x * CLOUD_SHIFT;

  for (const { x, y, size } of CLOUDS) {
    const middle = Math.round(wrap(x - shift + now * 1.5 + 300, 600) - 300);

    if (middle < view.left - 40 || middle > view.left + view.width + 40 || y < view.top - 12) {
      continue;
    }

    for (const [offset, height, radiusX, radiusY, colour] of [
      [0, -2, 24, 4, dark],
      [-11, 1, 11, 5, light],
      [2, 4, 12, 8, light],
      [14, 1, 10, 5, light],
    ] as const) {
      fillEllipse(
        context,
        middle + offset * size,
        Math.round(y - height * size),
        radiusX * size,
        Math.round(radiusY * size),
        colour,
      );
    }
  }
}

/** Draws the castle, where the flight starts from. */
function drawCastle(context: Context2D, setting: Setting): void {
  const { darkness, hasSnow } = setting;
  const base = HORIZON - 5;
  const stone = dim(STONE, setting);
  const roof = dim(hasSnow ? '#eef3fb' : ROOF, setting);
  const window = darkness > 0.35 ? LIT_WINDOW : shadeColour(stone, -0.45);
  fill(context, -32, base - 9, 68, 9, shadeColour(stone, -0.08));

  for (let x = -32; x < 36; x += 4) {
    fill(context, x, base - 11, 2, 2, shadeColour(stone, -0.08));
  }

  for (const { x, width, height, roof: roofHeight } of TOWERS) {
    const left = x - Math.floor(width / 2);
    fill(context, left, base - height, width, height, stone);
    fill(context, left + Math.ceil(width / 2), base - height, Math.floor(width / 2), height, shadeColour(stone, -0.14));
    fill(context, x - 1, base - height + 5, 2, 3, window);

    for (let i = 0; i < roofHeight; i++) {
      const halfWidth = ((i + 1) / roofHeight) * (width / 2 + 1.5);
      const y = base - height - roofHeight + i;
      fill(context, x - halfWidth, y, Math.max(1, Math.round(halfWidth * 2)), 1, roof);
    }
  }

  // Hall
  fill(context, -6, base - 15, 17, 15, shadeColour(stone, 0.08));

  for (let i = 0; i < 9; i++) {
    fill(context, 2 - i - 1, base - 24 + i, i * 2 + 3, 1, roof);
  }

  for (const x of [-2, 2, 6]) {
    fill(context, x, base - 11, 2, 5, window);
  }
}

/** Draws the woods on the other side with the castle between them. It stands still, and is only moved. */
const drawShore = createLayer<Setting>(
  ({ view }) => ({
    left: view.left - SHORE_MARGIN,
    top: HORIZON - 56,
    width: view.width + SHORE_MARGIN * 2,
    height: 60,
  }),
  ({ hour, hasSnow }) => `${hasSnow}|${Math.round(hour * 4)}`,
  (context, setting) => {
    const { view, sky, hasSnow } = setting;
    const far = mixColours(dim(hasSnow ? '#a9bcd0' : '#5c9a80', setting), sky.bottom, 0.45);
    const near = mixColours(dim(hasSnow ? '#dfe8f3' : '#3b8359', setting), sky.bottom, 0.16);
    const beach = dim(hasSnow ? '#f2f6fb' : '#eed9a4', setting);

    for (let x = view.left - SHORE_MARGIN; x < view.left + view.width + SHORE_MARGIN; x++) {
      const height = Math.round(15 + Math.sin(x * 0.021 + 2) * 6 + Math.sin(x * 0.057) * 3);
      fill(context, x, HORIZON - height, 1, height, far);
    }

    drawCastle(context, setting);

    for (let x = view.left - SHORE_MARGIN; x < view.left + view.width + SHORE_MARGIN; x++) {
      const tree = Math.abs(wrap(x * 1.3, 7) - 3.5);
      const height = Math.round(5 + Math.sin(x * 0.043) * 1.6 + tree * 0.9);
      fill(context, x, HORIZON - height, 1, height, x % 3 ? near : shadeColour(near, -0.12));
    }

    fill(context, view.left - SHORE_MARGIN, HORIZON - 1, view.width + SHORE_MARGIN * 2, 2, beach);
  },
);

const drawWaterColours = createLayer<Setting>(
  ({ view }) => ({ ...view, top: HORIZON, height: Math.max(1, view.top + view.height - HORIZON) }),
  ({ hour, hasSnow }) => `${hasSnow}|${Math.round(hour * 4)}`,
  (context, setting) => {
    const { view, sky, hasSnow } = setting;
    const colours = (hasSnow ? ICE : WATER).map((colour, i) =>
      mixColours(dim(colour, setting, 0.55), sky.bottom, i ? 0.06 : 0.25),
    );
    const area = { ...view, top: HORIZON, height: view.top + view.height - HORIZON };
    fillGradient(context, area, createShades(colours, 12));
  },
);

/** Draws streaks on the water that come closer, which show how fast the player goes. */
function drawStreaks(context: Context2D, flight: Flight, setting: Setting): void {
  const light = withAlpha(dim('#ffffff', setting, 0.4), 0.5);
  const dark = withAlpha(dim('#1f5f93', setting, 0.4), 0.35);
  const { view } = setting;

  for (const { x, offset, length, isLight } of STREAKS) {
    const distance = wrap(offset * STREAK_REACH - flight.travelled, STREAK_REACH) + 0.5;
    const y = Math.round(getWaterY(flight, distance));
    const left = project(flight, { x, y: 0 }, distance).x;
    const width = Math.max(1, Math.round(length / distance));

    if (y < view.top + view.height && left + width > view.left && left < view.left + view.width) {
      fill(context, left, y, width, distance < 1.6 ? 2 : 1, isLight ? light : dark);
    }
  }
}

export function drawView(context: Context2D, flight: Flight, setting: Setting): void {
  drawSky(context, setting);
  drawFarClouds(context, flight, setting);
  drawWaterColours(context, setting);
  context.save();
  context.translate(-Math.round(Math.max(-SHORE_MARGIN, Math.min(SHORE_MARGIN, getCamera(flight).x * SHORE_SHIFT))), 0);
  drawShore(context, setting);
  context.restore();
  drawStreaks(context, flight, setting);
}
