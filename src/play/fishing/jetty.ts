import { mixColours, shadeColour, withAlpha } from '../../drawing/colour';
import { fillEllipse } from '../../drawing/pixels';
import { SNOW } from '../../drawing/snow';
import { fill, wrap } from '../../drawing/paint';
import type { Context2D } from '../../types';
import { WATER } from './lake';
import { getBedHeight } from './landscape';
import { createLakeLayer, getWaterColour, type Setting } from './paint';
import { ICE_THICKNESS } from './surface';

// The jetty from the side. Its posts go all the way down into the bed of the lake.

export const DECK = { end: 74, back: -23, top: -18, bottom: -11 };

const WOOD = '#b98552';
const IRON = '#39415a';
const ROPE = '#e2cf9f';
const ALGAE = '#4f9a58';
const INK = '#1b1730';
const LIGHT = '#ffd27a';

const PLANK_WIDTH = 9;
const POST_WIDTH = 7;

/** The posts at the back are further away, so they are thinner and darker. */
const POSTS = [
  { x: 24, width: 5, top: DECK.back, shade: -0.38 },
  { x: 57, width: 5, top: DECK.back, shade: -0.38 },
  { x: 9, width: POST_WIDTH, top: DECK.top, shade: 0 },
  { x: 43, width: POST_WIDTH, top: DECK.top, shade: 0 },
];

/** On a wide screen, the jetty goes on towards the shore. */
const MORE_POSTS = [1, 2, 3, 4].flatMap((i) =>
  [POSTS[0], POSTS[2]].map((post) => ({ ...post, x: post.x - i * (POSTS[3].x - POSTS[2].x) })),
);

const LANTERN = { x: 21, y: -47 };

/** Where the water starts, which is below the ice in winter. */
function getOpenWaterTop({ hasSnow }: Setting): number {
  return hasSnow ? ICE_THICKNESS + 2 : 0;
}

/** Wood is as light as the air around it, and gets the colour of the water further down. */
function getWoodColour(setting: Setting, y: number, shade: number): string {
  const colour = shadeColour(WOOD, shade);

  if (y < 0) {
    return colour;
  }

  return mixColours(shadeColour(colour, -0.12), getWaterColour(setting, y), 0.3 + (y / WATER.depth) * 0.32);
}

function drawPost(context: Context2D, setting: Setting, post: (typeof POSTS)[number]): void {
  const { x, width, top, shade } = post;
  const bottom = WATER.depth - getBedHeight(x + 3) + 3;
  const openWaterTop = getOpenWaterTop(setting);
  fill(context, x - 1, top, width + 2, bottom - top, mixColours(INK, getWaterColour(setting, 60), 0.25));

  for (let y = top; y < bottom; y++) {
    const colour = getWoodColour(setting, y, shade);
    fill(context, x, y, width, 1, colour);
    fill(context, x, y, 2, 1, shadeColour(colour, 0.2));
    fill(context, x + width - 2, y, 2, 1, shadeColour(colour, -0.25));

    // Grain that winds its way down
    if (Math.sin(y * 0.31 + x) + Math.sin(y * 0.13 + x * 2) > -0.5) {
      fill(context, x + 2 + Math.round(Math.sin(y * 0.16 + x) + 1) * 0.5, y, 1, 1, shadeColour(colour, -0.2));
    }

    // Algae grow below the water, and less of them further down
    const algaeWidth = Math.round((Math.sin(y * 0.6 + x) + 1.4) * (1 - (y - openWaterTop) / 46) * 1.8);

    if (y >= openWaterTop && algaeWidth > 0) {
      const algae = mixColours(ALGAE, getWaterColour(setting, y), 0.3);
      fill(context, x - 1, y, Math.min(width, algaeWidth), 1, algae);
      fill(
        context,
        x + width + 1 - Math.ceil(algaeWidth / 2),
        y,
        Math.ceil(algaeWidth / 2),
        1,
        shadeColour(algae, -0.2),
      );
    }
  }

  // Sand piles up where the post goes into the bed.
  const sand = mixColours('#d8bd86', getWaterColour(setting, WATER.depth), setting.hasSnow ? 0.52 : 0.4);
  fillEllipse(context, x + width / 2, bottom, width, 3, sand);
  fillEllipse(context, x + width / 2 - 1, bottom - 1, width - 3, 1, shadeColour(sand, 0.25));
}

/** A beam between two posts, from top left to bottom right or the other way around. */
function drawBrace(context: Context2D, setting: Setting, direction: 1 | -1): void {
  const [left, right] = [POSTS[2].x + POST_WIDTH, POSTS[3].x];
  const length = right - left;

  for (let i = 0; i < length; i++) {
    const y = Math.round(14 + (direction === 1 ? i : length - i) * 1.05);
    const colour = getWoodColour(setting, y, direction === 1 ? -0.1 : -0.34);
    fill(context, left + i, y - 1, 1, 6, mixColours(INK, getWaterColour(setting, y), 0.3));
    fill(context, left + i, y, 1, 4, colour);
    fill(context, left + i, y, 1, 1, shadeColour(colour, 0.18));
  }
}

/** Where the part of the jetty that can be seen starts. The grain of its wood starts at 0. */
function getDeckStart({ view }: Setting): number {
  return Math.min(view.left, 0);
}

function drawDeck(context: Context2D, setting: Setting): void {
  const { end, back, top, bottom } = DECK;
  const start = getDeckStart(setting);
  const length = end - start;
  fill(context, start, back - 1, length + 1, bottom - back + 2, INK);

  for (let x = start; x < end; x++) {
    const plank = Math.floor(x / PLANK_WIDTH);
    const isGap = wrap(x, PLANK_WIDTH) === PLANK_WIDTH - 1;
    const colour = shadeColour(WOOD, wrap(plank * 5, 4) * 0.05 + 0.08);
    fill(context, x, back, 1, top - back, isGap ? shadeColour(WOOD, -0.45) : colour);
    fill(context, x, back, 1, 1, shadeColour(colour, isGap ? -0.4 : 0.16));

    if (wrap(x * 5, 13) < 5 && !isGap) {
      fill(context, x, back + 2 + wrap(plank, 2), 1, 1, shadeColour(colour, -0.12));
    }

    if (wrap(x, PLANK_WIDTH) === 4) {
      fill(context, x, top - 1, 1, 1, IRON);
    }
  }

  // The beam at the front
  fill(context, start, top, length, bottom - top, shadeColour(WOOD, -0.1));
  fill(context, start, top, length, 1, shadeColour(WOOD, 0.28));
  fill(context, start, bottom - 2, length, 2, shadeColour(WOOD, -0.4));

  for (let x = 2 + Math.floor(start / 13) * 13; x < end - 6; x += 13) {
    fill(context, x, top + 2 + wrap(x, 2), 8, 1, shadeColour(WOOD, -0.24));
  }

  for (const { x } of [...POSTS, ...MORE_POSTS].filter((post) => post.top === top)) {
    fill(context, x + 2, top + 2, 2, 2, IRON);
    fill(context, x + 2, top + 2, 1, 1, '#8d96b3');
  }

  if (setting.hasSnow) {
    for (let x = start; x < end; x++) {
      const height = Math.round(Math.sin(x * 0.35) + Math.sin(x * 0.13 + 1));
      fill(context, x, back - 1 - Math.max(0, height), 1, top - back + 1 + Math.max(0, height), SNOW);
      fill(context, x, top - 1, 1, 2 + Math.max(0, Math.round(Math.sin(x * 0.9) * 1.4)), shadeColour(SNOW, -0.07));
    }
  }
}

/** A rope that hangs in loops along the side. */
function drawRope(context: Context2D): void {
  for (let x = POSTS[2].x + 3; x < POSTS[3].x + 4; x++) {
    const progress = (x - POSTS[2].x - 3) / (POSTS[3].x - POSTS[2].x);
    const y = DECK.top + 4 + Math.round(Math.sin(progress * Math.PI) * 9);
    fill(context, x, y - 1, 1, 4, INK);
    fill(context, x, y, 1, 2, x % 3 ? ROPE : shadeColour(ROPE, -0.3));
  }
}

function drawLanternPole(context: Context2D, { hasSnow, darkness }: Setting): void {
  const { x, y } = LANTERN;
  fill(context, 10, y - 7, 5, DECK.back - y + 9, INK);
  fill(context, 11, y - 6, 3, DECK.back - y + 8, shadeColour(WOOD, -0.18));
  fill(context, 11, y - 6, 1, DECK.back - y + 8, shadeColour(WOOD, 0.12));
  fill(context, 13, y - 5, 9, 3, INK);
  fill(context, 13, y - 4, 8, 1, IRON);

  // The lantern
  fill(context, x - 3, y - 2, 7, 11, INK);
  fill(context, x - 4, y, 9, 2, INK);
  fill(context, x - 2, y + 2, 5, 5, darkness > 0.35 ? LIGHT : '#b9d5e2');
  fill(context, x - 1, y + 3, 2, 3, darkness > 0.35 ? '#fff8dc' : '#e8f4f8');
  fill(context, x - 3, y, 7, 1, '#59637f');

  if (hasSnow) {
    fill(context, x - 3, y - 3, 7, 2, SNOW);
    fill(context, 10, y - 8, 5, 2, SNOW);
  }
}

/** A bucket with the bread for the fish. */
function drawBucket(context: Context2D): void {
  const left = 33;
  const top = DECK.top - 13;

  for (const [x, y, width] of [
    [left + 1, top - 6, 4],
    [left + 5, top - 4, 4],
  ]) {
    fill(context, x - 1, y - 1, width + 2, 10, INK);
    fill(context, x, y, width, 8, '#d9974f');
    fill(context, x, y, 2, 8, '#efb96f');
    fill(context, x + 1, y + 2, 2, 1, '#fbe3ad');
    fill(context, x + 1, y + 5, 2, 1, '#fbe3ad');
  }

  for (let i = 0; i < 11; i++) {
    const inset = Math.floor(i / 4);
    fill(context, left - 2 + inset, top + i, 14 - inset * 2, 1, INK);
    fill(context, left - 1 + inset, top + i, 12 - inset * 2, 1, i === 3 || i === 8 ? '#6a7694' : '#9aa5c2');
    fill(context, left + inset, top + i, 2, 1, '#cfd7ea');
  }

  fill(context, left - 2, top - 1, 14, 1, INK);
  fill(context, left - 1, top, 12, 1, '#e3e9f6');
}

/** Everything except for who sits on it. */
export const drawJetty = createLakeLayer((context, setting) => {
  MORE_POSTS.forEach((post) => drawPost(context, setting, post));
  POSTS.slice(0, 2).forEach((post) => drawPost(context, setting, post));
  drawBrace(context, setting, -1);
  drawBrace(context, setting, 1);
  POSTS.slice(2).forEach((post) => drawPost(context, setting, post));
  drawDeck(context, setting);
  drawRope(context);
  drawLanternPole(context, setting);
  drawBucket(context);

  // Its shadow in the water
  const start = getDeckStart(setting);

  for (let i = 0; i < 34; i++) {
    const colour = withAlpha('#0b1a3c', 0.24 * (1 - i / 34));
    fill(context, start, getOpenWaterTop(setting) + i, DECK.end - 4 - start + Math.round(i * 0.3), 1, colour);
  }
});

/** The light of the lantern at night. */
export function drawLanternLight(context: Context2D, { view, darkness, now }: Setting): void {
  if (darkness <= 0.35) {
    return;
  }

  const flicker = Math.round(Math.sin(now * 7) + Math.sin(now * 3.1));
  context.save();
  context.beginPath();
  context.rect(view.left, -100, view.width, 100);
  context.clip();
  context.globalCompositeOperation = 'lighter';

  for (const [radius, strength] of [
    [44, 0.05],
    [33, 0.06],
    [23, 0.08],
    [14, 0.12],
    [7, 0.22],
  ]) {
    const size = radius + flicker;
    fillEllipse(context, LANTERN.x, LANTERN.y + 4, size, size, withAlpha(LIGHT, strength * darkness));
  }

  context.restore();
}
