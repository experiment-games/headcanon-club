import { shadeColour, withAlpha } from '../../drawing/colour';
import { GROUNDS } from '../../drawing/ground';
import { fill } from '../../drawing/paint';
import { fillEllipse } from '../../drawing/pixels';
import { getTileNumber } from '../../random';
import type { Context2D, Point } from '../../types';
import { getDistanceAt, project, type Setting } from './paint';
import { COURSE_LENGTH, CURRENT_SIZE, type Race, type Raft, RAFT_SIZE, REACH } from './race';

// Everything that the rafts float on and past: the sea, its currents, the beaches on both sides and the two lines.

const SEA = GROUNDS.sea.colour;
const SAND = GROUNDS.sand.colour;
const FOAM = '#dff8fb';

/** How far apart waves can be, and the share of those places that have one. */
const WAVE_STEP: Point = { x: 26, y: 14 };
const WAVE_SHARE = 0.4;

/** Where the beaches start, and how far that goes in and out. */
const SHORE = REACH + RAFT_SIZE.across + 12;
const SHORE_ROW = 2;

/** What stands on the beaches, and how far apart. */
const PIECES = ['coconutPalm', 'boulder', 'coconutPalm', 'bush', 'coconutPalm', 'treasureChest'];
const PIECE_STEP = 74;

const CHECK_SIZE = 7;
const LINE_COLOURS = ['#fffdf6', '#1b1730'];

/** How far from the middle of the player's raft both lines are. */
export const LINE_DISTANCE = RAFT_SIZE.along + 8;

function getShore(distance: number, side: number): number {
  return SHORE + 7 * Math.sin(distance / 83 + side) + 4 * Math.sin(distance / 31 + side * 2);
}

function drawWaves(context: Context2D, player: Raft, { view, now }: Setting): void {
  const firstRow = Math.floor(getDistanceAt(player, view.top + view.height) / WAVE_STEP.y);
  const lastRow = Math.ceil(getDistanceAt(player, view.top) / WAVE_STEP.y);
  const firstColumn = Math.floor(view.left / WAVE_STEP.x);
  const lastColumn = Math.ceil((view.left + view.width) / WAVE_STEP.x);

  for (let row = firstRow; row <= lastRow; row++) {
    for (let column = firstColumn; column <= lastColumn; column++) {
      const number = getTileNumber(column, row, 17);

      if (number > WAVE_SHARE) {
        continue;
      }

      const sway = Math.round(Math.sin(now * 1.4 + number * 40));
      const place = { x: column * WAVE_STEP.x + number * 40 + sway, distance: row * WAVE_STEP.y };
      const { x, y } = project(player, place);
      context.fillStyle = shadeColour(SEA, number < WAVE_SHARE / 2 ? 0.4 : -0.14);
      context.fillRect(x - 3, y, 2, 1);
      context.fillRect(x - 1, y - 1, 3, 1);
      context.fillRect(x + 2, y, 2, 1);
    }
  }
}

/** Draws a stream of light arrows that point ahead, and run along with the water. */
function drawCurrents(context: Context2D, { currents, rafts: [player] }: Race, { view, now }: Setting): void {
  for (const current of currents) {
    const { x, y } = project(player, current);

    if (y < view.top - 40 || y > view.top + view.height + 40) {
      continue;
    }

    fillEllipse(context, x, y, CURRENT_SIZE.across + 4, CURRENT_SIZE.along + 2, shadeColour(SEA, 0.22));
    fillEllipse(context, x, y, CURRENT_SIZE.across, CURRENT_SIZE.along - 3, shadeColour(SEA, 0.42));

    for (let i = 0; i < 4; i++) {
      const rise = (now * 34 + i * 13) % 52;
      const arrowY = Math.round(y + 24 - rise);
      context.fillStyle = withAlpha('#ffffff', Math.min(1, rise / 10, (52 - rise) / 10));

      for (let step = 0; step < 6; step++) {
        context.fillRect(x - step - 1, arrowY + step, 2, 2);
        context.fillRect(x + step, arrowY + step, 2, 2);
      }
    }
  }
}

function drawShores(context: Context2D, player: Raft, { view, now }: Setting): void {
  const right = view.left + view.width;

  for (let { top: y } = view; y < view.top + view.height; y += SHORE_ROW) {
    const distance = Math.round(getDistanceAt(player, y) / SHORE_ROW) * SHORE_ROW;

    for (const side of [-1, 1]) {
      const shore = Math.round(getShore(distance, side));
      const foam = 3 + Math.round(1.5 + 1.5 * Math.sin(now * 1.6 + distance / 24));
      const drawBand = (from: number, to: number, colour: string) => {
        const left = side === 1 ? from : -to;
        fill(context, Math.max(left, view.left), y, Math.max(0, Math.min(to - from, right - left)), SHORE_ROW, colour);
      };

      const end = Math.ceil(Math.max(Math.abs(view.left), right));

      if (end > shore) {
        drawBand(shore - foam, shore - foam + 2, FOAM);
        drawBand(shore - foam + 2, shore, shadeColour(SEA, 0.3));
        drawBand(shore, shore + 5, shadeColour(SAND, -0.14));
        drawBand(shore + 5, end + 1, SAND);
      }
    }
  }
}

/** Draws a chequered line across the water. */
function drawLine(context: Context2D, player: Raft, distance: number, { view }: Setting): void {
  const { y } = project(player, { x: 0, distance });

  if (y < view.top - CHECK_SIZE || y > view.top + view.height + CHECK_SIZE) {
    return;
  }

  const count = Math.ceil((SHORE * 2) / CHECK_SIZE);

  for (let i = 0; i < count; i++) {
    for (const row of [0, 1]) {
      const left = -SHORE + i * CHECK_SIZE;
      fill(context, left, y + row * 4, CHECK_SIZE, 4, withAlpha(LINE_COLOURS[(i + row) % 2], 0.85));
    }
  }
}

export function drawWater(context: Context2D, race: Race, setting: Setting): void {
  const [player] = race.rafts;
  const { view } = setting;
  fill(context, view.left, view.top, view.width, view.height, SEA);
  drawWaves(context, player, setting);
  drawCurrents(context, race, setting);
  drawLine(context, player, LINE_DISTANCE, setting);
  drawLine(context, player, COURSE_LENGTH + LINE_DISTANCE, setting);
  drawShores(context, player, setting);
}

/** What stands on the beaches along a part of the water. */
export function listPieces(
  from: number,
  to: number,
): { type: string; rotation: number; x: number; distance: number }[] {
  const first = Math.floor(from / PIECE_STEP);
  const count = Math.ceil(to / PIECE_STEP) - first + 1;

  return Array.from({ length: count }, (_value, i) => first + i).flatMap((index) =>
    [-1, 1].map((side) => {
      const number = getTileNumber(index, side, 29);
      const distance = index * PIECE_STEP + (side === 1 ? PIECE_STEP / 2 : 0);

      return {
        type: PIECES[Math.floor(number * 97) % PIECES.length],
        rotation: Math.floor(number * 41) % 4,
        x: side * (getShore(distance, side) + 26 + number * 30),
        distance,
      };
    }),
  );
}
