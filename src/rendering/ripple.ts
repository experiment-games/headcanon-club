import { TILE_HALF_HEIGHT, TILE_HALF_WIDTH } from '../config';
import { createSpriteCanvas } from '../drawing/canvas';
import { shadeColour } from '../drawing/colour';
import { fillPolygon } from '../drawing/pixels';
import { getTileNumber } from '../random';
import type { Context2D, Vector } from '../types';

// A floor of dark tiles that covers the whole view. It comes and goes like a ripple: tile by tile, away from the player.

const EVEN_TILE = '#17142e';
const ODD_TILE = '#1b1836';

/** Not much brighter than the tiles, because a bright wave over the whole screen is unpleasant to look at. */
const EDGE = '#5b52a3';

/** How long the ripple takes to get to the furthest tile, and how long each tile takes, in seconds. */
const SPREAD_SECONDS = 0.34;
const TILE_SECONDS = 0.2;

/** How much the tiles at the same distance differ, in seconds. */
const VARIATION = 0.05;

/** The share of the time of a tile that its bright edge is ahead of the rest. */
const EDGE_LEAD = 0.3;

interface RippleTile {
  x: number;
  y: number;
  isOdd: boolean;
  startsAt: number;
}

/** A diamond for every size, from nothing to a whole tile. */
function createDiamonds(colour: string): HTMLCanvasElement[] {
  return Array.from({ length: TILE_HALF_HEIGHT + 1 }, (_value, size) => {
    const { canvas, context } = createSpriteCanvas(TILE_HALF_WIDTH * 2, TILE_HALF_HEIGHT * 2);
    const halfWidth = size * (TILE_HALF_WIDTH / TILE_HALF_HEIGHT);

    const corners: Vector[] = [
      [TILE_HALF_WIDTH, TILE_HALF_HEIGHT - size],
      [TILE_HALF_WIDTH + halfWidth, TILE_HALF_HEIGHT],
      [TILE_HALF_WIDTH, TILE_HALF_HEIGHT + size],
      [TILE_HALF_WIDTH - halfWidth, TILE_HALF_HEIGHT],
    ];
    fillPolygon(context, corners, colour);

    return canvas;
  });
}

const evenDiamonds = createDiamonds(EVEN_TILE);
const oddDiamonds = createDiamonds(ODD_TILE);
const edgeDiamonds = createDiamonds(EDGE);

/** The tiles that cover a view, by the top left corner of their pictures. */
function listRippleTiles(width: number, height: number, [centreX, centreY]: Vector): RippleTile[] {
  const tiles: RippleTile[] = [];

  // A step down is twice as far as it looks, because the floor is seen from the side.
  const getDistance = (x: number, y: number) =>
    Math.hypot(x + TILE_HALF_WIDTH - centreX, (y + TILE_HALF_HEIGHT - centreY) * 2);

  for (let row = -1; row * TILE_HALF_HEIGHT < height; row++) {
    for (let column = -1; column * TILE_HALF_WIDTH < width; column++) {
      if ((row + column) % 2 === 0) {
        const x = column * TILE_HALF_WIDTH;
        const y = row * TILE_HALF_HEIGHT;

        // Tiles in the same row of the floor take turns, and those are every other row of the screen.
        tiles.push({ x, y, isOdd: row % 2 !== 0, startsAt: getDistance(x, y) });
      }
    }
  }

  const longest = Math.max(...tiles.map(({ startsAt }) => startsAt));

  for (const tile of tiles) {
    tile.startsAt = (tile.startsAt / longest) * SPREAD_SECONDS + getTileNumber(tile.x, tile.y, 31) * VARIATION;
  }

  return tiles;
}

function getSize(progress: number): number {
  return Math.round(Math.max(0, Math.min(1, progress)) * TILE_HALF_HEIGHT);
}

export interface Ripple {
  /** Covers the view with tiles, or takes them away again. Returns whether it is done. */
  draw: (context: Context2D, seconds: number) => boolean;
}

/** Starts a ripple. It draws over what it drew before, so nothing else should be drawn until it is done. */
export function createRipple(width: number, height: number, centre: Vector, isOpening: boolean): Ripple {
  let tiles = listRippleTiles(width, height, centre);
  let age = 0;

  return {
    draw(context, seconds) {
      age += seconds;

      for (const { x, y, isOdd, startsAt } of tiles) {
        const progress = (age - startsAt) / TILE_SECONDS;

        if (progress <= 0) {
          continue;
        }

        const size = getSize((progress - EDGE_LEAD) / (1 - EDGE_LEAD));
        const edgeSize = getSize(progress / (1 - EDGE_LEAD));

        // Once the edge has passed, only the rest of the tile still changes.
        if (size < TILE_HALF_HEIGHT) {
          context.drawImage(edgeDiamonds[edgeSize], x, y);
        }

        context.globalCompositeOperation = isOpening ? 'destination-out' : 'source-over';
        context.drawImage((isOdd ? oddDiamonds : evenDiamonds)[size], x, y);
        context.globalCompositeOperation = 'source-over';
      }

      tiles = tiles.filter(({ startsAt }) => age - startsAt < TILE_SECONDS);

      return tiles.length === 0;
    },
  };
}

/** How many lights twinkle on the floor, and how long it takes before each does that again. */
const TWINKLE_COUNT = 46;
const TWINKLE_SECONDS = 2.6;

/** Covers the whole view with the tiles at once. */
export function createRippleFloor(width: number, height: number): HTMLCanvasElement {
  const { canvas, context } = createSpriteCanvas(width, height);

  for (const { x, y, isOdd } of listRippleTiles(width, height, [0, 0])) {
    context.drawImage((isOdd ? oddDiamonds : evenDiamonds)[TILE_HALF_HEIGHT], x, y);
  }

  return canvas;
}

/** Lets small lights come and go on the dark floor. */
export function drawTwinkles(context: Context2D, width: number, height: number, age: number): void {
  for (let i = 0; i < TWINKLE_COUNT; i++) {
    const x = Math.floor(getTileNumber(i, 1, 33) * width);
    const y = Math.floor(getTileNumber(i, 2, 33) * height);
    const brightness = Math.sin((age / TWINKLE_SECONDS + getTileNumber(i, 3, 33)) * Math.PI * 2);

    if (brightness > 0) {
      context.fillStyle = shadeColour(ODD_TILE, brightness * 0.55);
      context.fillRect(x, y, 1, 1);
    }

    if (brightness > 0.8) {
      context.fillRect(x - 1, y, 3, 1);
      context.fillRect(x, y - 1, 1, 3);
    }
  }
}
