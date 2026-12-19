import { drawIcon } from '../drawing/icons';
import { drawLine } from '../drawing/pixels';
import { CATALOGUE } from '../furniture/catalogue';
import { getCoveredTiles, getFootprint } from '../furniture/geometry';
import { getFurnitureLift, listActiveSpells } from '../magic/enchantments';
import { BURST_SECONDS as CAULDRON_BURST_SECONDS, brew, DROP_SECONDS } from '../magic/brew';
import { getCharm } from '../magic/charms';
import { INGREDIENTS } from '../magic/ingredients';
import { type Spell, SPELLS } from '../magic/spells';
import { wand } from '../magic/wandState';
import { getTileNumber } from '../random';
import type { Context2D, Furniture, Vector } from '../types';
import { clock, room } from '../world/state';
import { getLift } from '../world/animation';
import { drawGlowAround } from './glow';
import { fillTile, getCharacterPosition, toScreen } from './view';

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

/** What is in the cauldron floats above it, with this many pixels from one to the next. */
const INGREDIENT_HEIGHT = 66;
const INGREDIENT_STEP = 12;

/** How high ingredients start and end, and how far they go up in between. */
const DROP_START_HEIGHT = 30;
const DROP_END_HEIGHT = 26;
const DROP_ARC = 26;

const CAULDRON_SPARKS = 90;
const CHARM_SPARKS = 16;
const GLOW_SPARKS = 3;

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

  for (const { spell, age, secondsLeft } of listActiveSpells(furniture)) {
    const { colour, endsWithSparks }: Spell = SPELLS[spell];
    const isEnding = endsWithSparks && secondsLeft < BURST_SECONDS;
    const burstAge = isEnding ? BURST_SECONDS - secondsLeft : age;

    if (burstAge < BURST_SECONDS) {
      for (let seed = 0; seed < width * depth * BURST_SPARKS_PER_TILE; seed++) {
        drawSparkOn(context, furniture, { seed, height: BURST_HEIGHT, progress: burstAge / BURST_SECONDS, colour });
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
    drawMagicLine(context, trail.points, trail.colour ?? FAILED_COLOUR);
    context.globalAlpha = 1;
  }
}

/** Draws the ingredients on their way to the cauldron, and above it what is in there already. */
function drawIngredients(context: Context2D): void {
  const { cauldron, ingredients, drops } = brew;

  if (!cauldron) {
    return;
  }

  const [middleX, middleY] = toScreen(cauldron.x + 0.5, cauldron.y + 0.5, INGREDIENT_HEIGHT);
  const landed = ingredients.filter((id) => !drops.some(({ ingredient }) => ingredient === id));

  landed.forEach((id, i) => {
    const left = Math.round(middleX - (landed.length * INGREDIENT_STEP) / 2 + i * INGREDIENT_STEP + 1);
    const top = Math.round(middleY + Math.sin(clock.now * 3 + i * 1.4) * 1.5);
    drawIcon(context, INGREDIENTS[id].icon, left, top);
  });

  for (const { ingredient, from, startedAt } of drops) {
    const progress = Math.min(1, (clock.now - startedAt) / DROP_SECONDS);
    const height = DROP_START_HEIGHT + (DROP_END_HEIGHT - DROP_START_HEIGHT) * progress;
    const [x, y] = toScreen(
      from.x + (cauldron.x - from.x) * progress + 0.5,
      from.y + (cauldron.y - from.y) * progress + 0.5,
      height + Math.sin(progress * Math.PI) * DROP_ARC,
    );
    drawIcon(context, INGREDIENTS[ingredient].icon, Math.round(x) - 4, Math.round(y) - 4);
  }
}

/** Draws the sparks that fly out of the cauldron, up and then down to the circle. */
function drawBurst(context: Context2D): void {
  const { burst } = brew;

  if (!burst) {
    return;
  }

  const { cauldron, ingredients, startedAt } = burst;
  const progress = Math.min(1, (clock.now - startedAt) / CAULDRON_BURST_SECONDS);

  for (let i = 0; i < CAULDRON_SPARKS; i++) {
    const angle = getTileNumber(i, 1, 7) * Math.PI * 2;
    const distance = (0.4 + getTileNumber(i, 2, 7) * 2) * progress;
    const height = DROP_END_HEIGHT + Math.sin(progress * Math.PI) * (18 + getTileNumber(i, 3, 7) * 34) - progress * 22;
    const position = toScreen(
      cauldron.x + 0.5 + Math.cos(angle) * distance,
      cauldron.y + 0.5 + Math.sin(angle) * distance,
      Math.max(0, height),
    );
    const { colour } = INGREDIENTS[ingredients[i % ingredients.length]];
    drawSpark(context, position, 0.16 + progress * 0.7, colour);
  }
}

/** Draws sparks around who was just charmed, and now and then around who glows. */
function drawCharms(context: Context2D): void {
  for (const character of room.characters) {
    const charm = getCharm(character);

    if (!charm) {
      continue;
    }

    const age = clock.now - charm.startedAt;
    const [x, y] = getCharacterPosition(character);
    const colours = [...charm.ingredients].map((id) => INGREDIENTS[id].colour);
    const drawAround = (seed: number, progress: number, colour: string) =>
      drawSpark(
        context,
        [
          x - 13 + getTileNumber(seed, 1, 9) * 26,
          y - getLift(character) - getTileNumber(seed, 2, 9) * 36 - progress * RISE * 0.6,
        ],
        progress,
        colour,
      );

    if (age < BURST_SECONDS) {
      for (let i = 0; i < CHARM_SPARKS; i++) {
        drawAround(i, age / BURST_SECONDS, colours[i % colours.length]);
      }
    } else if (charm.ingredients.has('starDust')) {
      for (let i = 0; i < GLOW_SPARKS; i++) {
        const twinkles = age / TWINKLE_SECONDS + i / GLOW_SPARKS;
        drawAround(Math.floor(twinkles) * GLOW_SPARKS + i, twinkles % 1, INGREDIENTS.starDust.colour);
      }
    }
  }
}

/** Draws everything that gives light by itself, so it goes on top of the dark. */
export function drawMagic(context: Context2D): void {
  room.furniture.forEach((furniture) => drawGlowAround(context, furniture));
  drawIngredients(context);
  drawBurst(context);
  drawCharms(context);
  room.furniture.forEach((furniture) => drawSparksOn(context, furniture));
  drawTrail(context);
}
