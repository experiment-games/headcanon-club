import { mixColours, shadeColour, withAlpha } from '../../drawing/colour';
import { createLayer, createShades, drawRows, fill, fillGradient } from '../../drawing/paint';
import { COLOURS, FLOORS, WALLS } from '../../drawing/palette';
import { fillEllipse, fillPolygon } from '../../drawing/pixels';
import type { Context2D } from '../../types';
import { gym } from '../../world/state';
import { INK } from '../closeUpParts';
import { CASE, type TableLook, VIEW } from './tableLook';

// The gym behind the table, with the same wall, floor and furniture as the room itself.

const FLOOR_TOP = -25;
const PANELLING_TOP = -37;

const LOCKERS = [COLOURS.coral, COLOURS.mustard, COLOURS.teal, '#5c8fd6'];
const LOCKER_WIDTH = 13;
const LOCKERS_LEFT = -18;

const WINDOW = { left: 47, top: -53, width: 39, height: 22 };

const BANNERS = [
  { colour: '#e4503f', emblem: '#ffc94d' },
  { colour: '#3f7fd0', emblem: '#fffdf6' },
  { colour: '#2fa59a', emblem: '#ffc94d' },
];
const BANNERS_LEFT = 163;

const STAR = ['..s..', 'sssss', '.sss.', 's...s'];

const HOOP_X = 222;

function drawWall(context: Context2D): void {
  const { colour, panelling, trim } = WALLS[gym.wall];
  const { left, top, width } = VIEW;
  const wallArea = { left, top, width, height: PANELLING_TOP - top };
  fillGradient(context, wallArea, createShades([shadeColour(colour, 0.14), shadeColour(colour, -0.06)], 5));

  for (let x = left; x < left + width; x += 12) {
    fill(context, x, top, 5, PANELLING_TOP - top, withAlpha('#0d0a24', 0.06));
  }

  fill(context, left, PANELLING_TOP, width, FLOOR_TOP - PANELLING_TOP, panelling);

  for (let x = left; x < left + width; x += 14) {
    fill(context, x, PANELLING_TOP + 3, 1, FLOOR_TOP - PANELLING_TOP - 5, shadeColour(panelling, -0.12));
  }

  fill(context, left, PANELLING_TOP, width, 2, trim);
  fill(context, left, PANELLING_TOP + 2, width, 1, shadeColour(panelling, -0.16));
  fill(context, left, FLOOR_TOP - 2, width, 2, shadeColour(panelling, -0.3));
}

/** Boards that get wider towards the eye. */
function drawFloor(context: Context2D): void {
  const { oddTile, evenTile, line } = FLOORS[gym.floor];
  const { left, width, top, height } = VIEW;
  let y = FLOOR_TOP;

  for (let i = 0; y < top + height; i++) {
    const boardHeight = 3 + Math.floor(i * 0.7);
    fill(context, left, y, width, boardHeight, i % 2 ? oddTile : evenTile);
    fill(context, left, y, width, 1, line);

    for (let x = left + ((i * 37) % 61); x < left + width; x += 61) {
      fill(context, x, y, 1, boardHeight, line);
    }

    y += boardHeight;
  }

  // The wall and the table keep light away.
  fill(context, left, FLOOR_TOP, width, 3, withAlpha('#0d0a24', 0.22));
  fill(context, left, -CASE.back - 4, width, height, withAlpha('#0d0a24', 0.3));
}

function drawLockers(context: Context2D): void {
  const top = -52;
  const height = FLOOR_TOP - top + 2;
  fill(context, LOCKERS_LEFT - 2, top - 2, LOCKERS.length * LOCKER_WIDTH + 4, height + 3, INK);
  fill(context, LOCKERS_LEFT - 1, top - 1, LOCKERS.length * LOCKER_WIDTH + 2, height + 1, COLOURS.navy);

  LOCKERS.forEach((colour, i) => {
    const left = LOCKERS_LEFT + i * LOCKER_WIDTH;
    fill(context, left, top + 1, LOCKER_WIDTH - 1, height - 3, colour);
    fill(context, left, top + 1, LOCKER_WIDTH - 1, 1, shadeColour(colour, 0.3));
    fill(context, left, top + 1, 1, height - 3, shadeColour(colour, 0.2));
    fill(context, left + LOCKER_WIDTH - 2, top + 1, 1, height - 3, shadeColour(colour, -0.25));

    for (const y of [4, 6, 8]) {
      fill(context, left + 3, top + y, 6, 1, shadeColour(colour, -0.4));
    }

    fill(context, left + 4, top + 11, 4, 3, '#fffdf6');
    fill(context, left + 9, top + 16, 1, 4, shadeColour(colour, -0.5));
  });

  // A forgotten towel
  fill(context, LOCKERS_LEFT + 16, top - 4, 12, 3, INK);
  fill(context, LOCKERS_LEFT + 17, top - 4, 10, 2, '#8fd3e8');
}

/** The sky outside goes with the time of day, above the same dark roofs as in the room. */
function drawWindow(context: Context2D, { sky }: TableLook): void {
  const { left, top, width, height } = WINDOW;
  const { trim } = WALLS[gym.wall];
  fill(context, left - 3, top - 3, width + 6, height + 6, shadeColour(trim, -0.35));
  fill(context, left - 2, top - 3, width + 4, height + 5, trim);
  fillGradient(context, WINDOW, createShades([sky.top, sky.bottom], 6));

  for (const [x, roofWidth, roofHeight] of [
    [0, 7, 6],
    [7, 5, 10],
    [12, 9, 5],
    [22, 6, 9],
    [28, 11, 6],
  ]) {
    fill(context, left + x, top + height - roofHeight, roofWidth, roofHeight, mixColours('#2a2740', sky.bottom, 0.15));
  }

  for (let i = 0; i < 9; i++) {
    fill(context, left + 5 + i, top + 10 - i, 3, 1, withAlpha('#ffffff', 0.3));
    fill(context, left + 25 + i, top + 13 - i, 2, 1, withAlpha('#ffffff', 0.22));
  }

  fill(context, left + Math.floor(width / 2) - 1, top, 2, height, trim);
  fill(context, left, top + 10, width, 1, trim);
  fill(context, left - 4, top + height + 1, width + 8, 2, trim);
  fill(context, left - 4, top + height + 3, width + 8, 1, shadeColour(trim, -0.3));
}

function drawBanners(context: Context2D): void {
  fill(context, BANNERS_LEFT - 2, -53, 46, 2, COLOURS.darkWood);

  BANNERS.forEach(({ colour, emblem }, i) => {
    const left = BANNERS_LEFT + i * 15;
    fill(context, left, -52, 12, 13, shadeColour(colour, -0.3));
    fill(context, left + 1, -51, 10, 12, colour);
    fill(context, left + 1, -51, 2, 12, shadeColour(colour, 0.18));
    fillPolygon(
      context,
      [
        [left + 1, -39],
        [left + 11, -39],
        [left + 6, -34],
      ],
      colour,
    );
    drawRows(context, STAR, { s: emblem }, { x: left + 4, y: -48 });
  });
}

function drawHoop(context: Context2D): void {
  const red = '#e4503f';
  fill(context, HOOP_X - 1, -32, 4, 21, INK);
  fill(context, HOOP_X, -32, 2, 20, COLOURS.metal);
  fill(context, HOOP_X - 12, -55, 26, 19, INK);
  fill(context, HOOP_X - 11, -54, 24, 17, red);
  fill(context, HOOP_X - 9, -52, 20, 13, '#fffdf6');
  fill(context, HOOP_X - 4, -49, 10, 8, red);
  fill(context, HOOP_X - 2, -47, 6, 5, '#fffdf6');

  // The net below the ring
  for (let i = 0; i < 4; i++) {
    for (let x = -5 + i; x <= 5 - i; x += 2) {
      fill(context, HOOP_X + 1 + x + (i % 2), -32 + i * 2, 1, 2, withAlpha('#ffffff', 0.85));
    }
  }

  fillEllipse(context, HOOP_X + 1, -34, 8, 2, INK);
  fillEllipse(context, HOOP_X + 1, -34, 7, 1, red);
  fillEllipse(context, HOOP_X + 1, -34, 5, 0, shadeColour(red, -0.5));
}

export const drawGym = createLayer<TableLook>(
  VIEW,
  ({ hour }) => String(Math.round(hour * 4)),
  (context, look) => {
    const { left, top, width, height } = VIEW;
    drawWall(context);
    drawLockers(context);
    drawWindow(context, look);
    drawBanners(context);
    drawFloor(context);
    drawHoop(context);

    // A bit of haze pushes everything back behind the table, and at night only the lamp above the table is on.
    fill(context, left, top, width, height, withAlpha(WALLS[gym.wall].colour, 0.2));
    fill(context, left, top, width, height, withAlpha('#0e0c34', 0.12 + look.darkness * 0.4));
  },
);
