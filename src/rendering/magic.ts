import { drawLine } from '../drawing/pixels';
import { CATALOGUE } from '../furniture/catalogue';
import { getCoveredTiles, getFootprint } from '../furniture/geometry';
import { getFurnitureLift, listActiveSpells } from '../magic/enchantments';
import { SPELLS } from '../magic/spells';
import { wand } from '../magic/wandState';
import { getTileNumber } from '../random';
import type { Context2D, Furniture, Vector } from '../types';
import { clock, room } from '../world/state';
import { fillTile, toScreen } from './view';

// Draws what magic adds to a room: the line of the wand, the sparks of a spell and the shadow of what is in the air.

const WHITE = '#fffdf6';
const DRAWING_COLOUR = '#b79cff';
const FAILED_COLOUR = '#8d96b3';
const SHADOW_COLOUR = 'rgba(20,14,50,.3)';

const TRAIL_SECONDS = 0.5;

/** The sparks that come off every tile of a piece when a spell hits it. */
const BURST_SECONDS = 0.9;
const BURST_SPARKS_PER_TILE = 12;
const BURST_HEIGHT = 34;

/** After that, there is only a single spark now and then. */
const TWINKLE_SECONDS = 1.1;
const TWINKLE_HEIGHT = 26;

/** How far sparks rise, in pixels. */
const RISE = 16;

/** Draws a shadow on the floor under every piece that is in the air. */
export function drawFloatingShadows(context: Context2D): void {
  for (const furniture of room.furniture) {
    const { type, x, y, rotation } = furniture;
    const tiles = getFurnitureLift(furniture) ? getCoveredTiles(CATALOGUE[type], x, y, rotation) : [];
    tiles.forEach((tile) => fillTile(context, tile, 14, 7, SHADOW_COLOUR));
  }
}

/** Draws a spark that starts as a dot, opens up to a small cross, and goes out again. */
function drawSpark(context: Context2D, [x, y]: Vector, progress: number, colour: string): void {
  const left = Math.round(x);
  const top = Math.round(y);
  context.fillStyle = colour;

  if (progress > 0.15 && progress < 0.7) {
    context.fillRect(left - 1, top, 3, 1);
    context.fillRect(left, top - 1, 1, 3);
    context.fillStyle = WHITE;
  }

  context.fillRect(left, top, 1, 1);
}

interface Spark {
  /** Decides where on the piece it is. */
  seed: number;
  /** How high above the bottom of the piece it can start, in pixels. */
  height: number;
  progress: number;
  colour: string;
}

function drawSparkOn(context: Context2D, furniture: Furniture, { seed, height, progress, colour }: Spark): void {
  const { id, type, x, y, rotation } = furniture;
  const { width, depth } = getFootprint(CATALOGUE[type], rotation);
  const position = toScreen(
    x + getTileNumber(id, seed, 1) * width,
    y + getTileNumber(id, seed, 2) * depth,
    getFurnitureLift(furniture) + getTileNumber(id, seed, 3) * height + progress * RISE,
  );
  drawSpark(context, position, progress, colour);
}

function drawSparksOn(context: Context2D, furniture: Furniture): void {
  const { width, depth } = CATALOGUE[furniture.type];

  for (const { spell, age } of listActiveSpells(furniture)) {
    const { colour } = SPELLS[spell];

    if (age < BURST_SECONDS) {
      for (let seed = 0; seed < width * depth * BURST_SPARKS_PER_TILE; seed++) {
        drawSparkOn(context, furniture, { seed, height: BURST_HEIGHT, progress: age / BURST_SECONDS, colour });
      }
    } else {
      const twinkles = age / TWINKLE_SECONDS;
      const seed = Math.floor(twinkles);
      drawSparkOn(context, furniture, { seed, height: TWINKLE_HEIGHT, progress: twinkles - seed, colour });
    }
  }
}

/** Draws a coloured line with a light core. */
function drawMagicLine(context: Context2D, points: Vector[], colour: string): void {
  const drawAt = (offsetX: number, offsetY: number, lineColour: string) => {
    for (let i = 1; i < points.length; i++) {
      const [startX, startY] = points[i - 1];
      const [endX, endY] = points[i];
      drawLine(context, [startX + offsetX, startY + offsetY], [endX + offsetX, endY + offsetY], lineColour);
    }
  };

  drawAt(-1, 0, colour);
  drawAt(1, 0, colour);
  drawAt(0, -1, colour);
  drawAt(0, 1, colour);
  drawAt(0, 0, WHITE);
}

/** Draws the line that the player is drawing, and the last one while it fades. */
function drawTrail(context: Context2D): void {
  const { line, trail } = wand;

  if (line) {
    drawMagicLine(context, line, DRAWING_COLOUR);
  }

  const progress = trail ? (clock.now - trail.releasedAt) / TRAIL_SECONDS : 1;

  if (trail && progress < 1) {
    context.globalAlpha = 1 - progress;
    drawMagicLine(context, trail.points, trail.spell ? SPELLS[trail.spell].colour : FAILED_COLOUR);
    context.globalAlpha = 1;
  }
}

/** Draws everything that gives light by itself, so it goes on top of the dark. */
export function drawMagic(context: Context2D): void {
  room.furniture.forEach((furniture) => drawSparksOn(context, furniture));
  drawTrail(context);
}
