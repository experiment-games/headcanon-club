import { mixColours, shadeColour, withAlpha } from '../../drawing/colour';
import { createRandom } from '../../random';
import { drawRows, fill } from '../../drawing/paint';
import type { Context2D } from '../../types';
import { LINE_X, WATER } from './lake';
import { getBedHeight } from './landscape';
import { countInView, getWaterColour, isInView, PICTURE, type Setting } from './paint';

// Everything that moves in the water around the game.

const WEED_COLOURS = ['#3f9a5a', '#6bb04c', '#2f8066'];
const INK = '#14233f';

const random = createRandom(17);

const WEED_PLACES = [8, 22, 60, 84, 93, 118, 164, 178, 224, 232, 246, 258];
const WEED_PLACES_AT_SIDES = [-14, -33, -40, -66, 279, 297, 305, 336, 354];

const WEEDS = [...WEED_PLACES, ...WEED_PLACES_AT_SIDES].map((x, i) => ({
  x,
  colour: WEED_COLOURS[i % WEED_COLOURS.length],
  blades: Array.from({ length: 3 }, (_value, j) => ({
    offset: (j - 1) * 4 + Math.floor(random() * 2),
    height: 12 + Math.floor(random() * 22),
    hasLeaves: i % 2 === 0,
  })),
}));

const BUBBLES = Array.from({ length: 11 }, (_value, i) => ({
  x: [70, 99, 189, 240][i % 4] + random() * 6,
  speed: 9 + random() * 9,
  start: random() * 200,
  size: i % 3,
}));

/** How many specks there are in the picture, and in a view that is three times as wide. */
const SPECK_COUNT = 34;
const MOST_SPECKS = SPECK_COUNT * 3;

const SPECKS = Array.from({ length: MOST_SPECKS }, () => ({
  x: random() * PICTURE.width * 3,
  y: 6 + random() * (WATER.depth - 24),
  speed: 1 + random() * 3,
}));

const MINNOWS = Array.from({ length: 13 }, () => ({ x: random() * 46, y: random() * 17 }));
const MINNOW_SPEED = 9;

const BEAMS = [
  { x: 16, width: 13 },
  { x: 92, width: 8 },
  { x: 118, width: 20 },
  { x: 168, width: 11 },
  { x: 214, width: 24 },
];

/** The light through the hole in the ice. */
const HOLE_BEAMS = [
  { x: LINE_X - 15, width: 12 },
  { x: LINE_X - 6, width: 18 },
  { x: LINE_X + 6, width: 8 },
];

const SNAIL = ['..oo...l.l', '.osso..ll.', '.oskso.ll.', 'ooossolll.', '.llllllll.'];
const SNAIL_COLOURS = { o: '#b9663f', s: '#e09a62', k: '#7d3f2a', l: '#d9c79a' };

/** Light that falls into the water, weaker further down. */
export function drawBeams(context: Context2D, { hasSnow, darkness, now }: Setting): void {
  const beams = hasSnow ? HOLE_BEAMS : BEAMS;
  const strength = (hasSnow ? 0.3 : 0.2) * (1 - darkness * 0.65);

  beams.forEach(({ x, width }, i) => {
    const glow = strength * (0.75 + Math.sin(now * 0.7 + i * 1.9) * 0.25);
    const spread = hasSnow ? (i - 1) * 0.16 : 0.34;

    for (let y = 0; y < WATER.depth - 8; y += 2) {
      const left = x + y * spread - (hasSnow ? y * 0.07 : 0);
      const alpha = glow * (1 - y / WATER.depth);
      fill(context, left, y, Math.round(width + y * 0.14), 2, withAlpha('#d6f6ff', alpha));
    }
  });
}

/** Light from the surface that dances over the bed. Ice keeps it out. */
export function drawCaustics(context: Context2D, { view, hasSnow, darkness, now }: Setting): void {
  if (hasSnow) {
    return;
  }

  for (let x = view.left; x < view.left + view.width; x += 2) {
    const wave = Math.sin(x * 0.16 + now * 0.9) + Math.sin(x * 0.073 - now * 0.6);

    if (wave > 0.75) {
      fill(context, x, WATER.depth - getBedHeight(x), 2, 1, withAlpha('#f4ffe0', 0.55 * (1 - darkness * 0.7)));
      fill(context, x + 1, WATER.depth - getBedHeight(x) + 4, 2, 1, withAlpha('#f4ffe0', 0.2 * (1 - darkness * 0.7)));
    }
  }
}

/** A school of tiny fish in the distance, which turns around at the sides. */
export function drawMinnows(context: Context2D, setting: Setting): void {
  const { left: viewLeft, width: viewWidth } = setting.view;
  const length = viewWidth + 120;
  const travelled = setting.now * MINNOW_SPEED;
  const direction = Math.floor(travelled / length) % 2 ? -1 : 1;
  const progress = travelled % length;
  const schoolX = viewLeft + (direction === 1 ? progress - 60 : viewWidth + 60 - progress);
  const colour = mixColours(getWaterColour(setting, 40), '#d8f3f7', 0.34);

  MINNOWS.forEach(({ x, y }, i) => {
    const left = schoolX + x + Math.sin(setting.now * 1.3 + i) * 2;
    const top = 34 + y + Math.sin(setting.now * 0.8 + x * 0.1) * 3;
    fill(context, left, top, 3, 1, colour);
    fill(context, left + (direction === 1 ? -1 : 3), top + (Math.floor(setting.now * 6 + i) % 2), 1, 1, colour);
  });
}

/** The colours of one blade, from the bottom to the top. */
interface BladeShades {
  stem: string[];
  leaves: string[];
}

/** The last colours of all blades of all weeds. Mixing them for every frame would take longer than all other drawing. */
let weedShades: { deepWater: string; blades: BladeShades[][] } | null = null;

function createBladeShades(colour: string, height: number, index: number, deepWater: string): BladeShades {
  const bladeColour = shadeColour(colour, index * 0.08 - 0.14);
  const stem = Array.from({ length: height }, (_value, i) =>
    mixColours(bladeColour, deepWater, 0.42 - (i / height) * 0.36),
  );

  return { stem, leaves: stem.map((shade) => shadeColour(shade, 0.14)) };
}

function getWeedShades(setting: Setting): BladeShades[][] {
  const deepWater = getWaterColour(setting, WATER.depth);

  if (weedShades?.deepWater !== deepWater) {
    const blades = WEEDS.map((weed) =>
      weed.blades.map(({ height }, i) => createBladeShades(weed.colour, height, i, deepWater)),
    );
    weedShades = { deepWater, blades };
  }

  return weedShades.blades;
}

/** Plants that sway with the water, further at the top. */
export function drawWeeds(context: Context2D, setting: Setting): void {
  const shades = getWeedShades(setting);

  WEEDS.forEach(({ x, blades }, weedIndex) => {
    if (!isInView(x, setting)) {
      return;
    }

    blades.forEach(({ offset, height, hasLeaves }, i) => {
      const { stem, leaves } = shades[weedIndex][i];
      const baseX = x + offset;
      const top = WATER.depth - getBedHeight(baseX) + 1;

      for (let j = 0; j < height; j++) {
        const sway = Math.sin(setting.now * 1.1 + x * 0.3 - j * 0.14) * (j / 18) ** 1.4 * 2.4;
        const left = baseX + sway;
        fill(context, left, top - j, j < height * 0.75 ? 2 : 1, 1, stem[j]);

        if (hasLeaves && j > 3 && j % 5 < 2 && j < height - 2) {
          const side = Math.floor(j / 5) % 2 ? -1 : 1;
          fill(context, side === 1 ? left + 2 : left - 3, top - j - 1, 3, 1, leaves[j]);
        }
      }
    });
  });
}

export function drawBubbles(context: Context2D, { now }: Setting): void {
  for (const { x, speed, start, size } of BUBBLES) {
    const bottom = WATER.depth - getBedHeight(Math.round(x));
    const y = bottom - ((now * speed + start) % (bottom + 60));

    // They are away for a while after they reach the surface.
    if (y > 10) {
      const left = Math.round(x + Math.sin(now * 2 + start) * 1.5);
      const colour = withAlpha('#e3fbff', 0.7);

      if (size === 2) {
        fill(context, left + 1, y, 2, 1, colour);
        fill(context, left + 1, y + 3, 2, 1, colour);
        fill(context, left, y + 1, 1, 2, colour);
        fill(context, left + 3, y + 1, 1, 2, colour);
      } else {
        fill(context, left, y, size + 1, size + 1, colour);
      }
    }
  }
}

/** Dust that floats in the light. */
export function drawSpecks(context: Context2D, setting: Setting): void {
  const { now, view } = setting;

  for (const { x, y, speed } of SPECKS.slice(0, countInView(SPECK_COUNT, setting))) {
    const left = view.left + ((x + now * speed) % view.width);
    fill(context, left, y + Math.sin(now * 0.5 + x) * 3, 1, 1, withAlpha('#dff7ff', 0.16 + speed * 0.06));
  }
}

/** A snail that takes minutes to cross a part of the bed. */
export function drawSnail(context: Context2D, { now }: Setting): void {
  const distance = (now * 0.7) % 120;
  const direction = distance < 60 ? 1 : -1;
  const x = Math.round(122 + (direction === 1 ? distance : 120 - distance) * 0.6);
  drawRows(context, SNAIL, SNAIL_COLOURS, { x, y: WATER.depth - getBedHeight(x + 5) - 4 }, direction);
}

/** Dark leaves in front of both sides, close to the eye, which give the water its depth. */
export function drawForeground(context: Context2D, setting: Setting): void {
  const colour = mixColours(INK, getWaterColour(setting, WATER.depth), 0.3);
  const left = setting.view.left;
  const right = left + setting.view.width;

  for (const { x, height, lean } of [
    { x: left - 2, height: 44, lean: 9 },
    { x: left + 5, height: 30, lean: 15 },
    { x: left + 13, height: 17, lean: 12 },
    { x: right + 1, height: 50, lean: -10 },
    { x: right - 7, height: 33, lean: -16 },
    { x: right - 16, height: 19, lean: -13 },
  ]) {
    for (let i = 0; i < height; i++) {
      const progress = i / height;
      const sway = Math.sin(setting.now * 0.8 + x + progress) * progress * 3;
      const width = Math.max(1, Math.round(Math.sin(Math.PI * (0.2 + progress * 0.8)) * 7));
      fill(context, x + lean * progress ** 2 + sway - width / 2, WATER.depth - i, width, 1, colour);
    }
  }
}
