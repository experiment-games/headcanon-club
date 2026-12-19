import { mixColours, shadeColour, withAlpha } from '../../drawing/colour';
import { type Area, createLayer, createShades, drawRows, fill, fillGradient } from '../../drawing/paint';
import { COLOURS, FLOORS, WALLS } from '../../drawing/palette';
import { fillEllipse, fillPolygon } from '../../drawing/pixels';
import type { Context2D } from '../../types';
import { gym } from '../../world/state';
import { INK } from '../closeUpParts';
import { FIELD } from './match';
import { CASE, type TableLook } from './tableLook';

// The gym around the table, with the same wall, floor and furniture as the room itself. A phone that is upright also
// shows what is high on the wall and in front of the table.

const FLOOR_TOP = -25;
const PANELLING_TOP = -37;

const LOCKERS = [COLOURS.coral, COLOURS.mustard, COLOURS.teal, '#5c8fd6'];
const LOCKER_WIDTH = 13;

/** Where each row of lockers starts. Only a wide screen shows the second one. */
const LOCKERS_LEFT = -18;
const MORE_LOCKERS_LEFT = -84;

const WINDOW_SIZE = { width: 39, height: 22 };
const WINDOWS: Area[] = [47, 266, 326].map((left) => ({ left, top: -53, ...WINDOW_SIZE }));
const HIGH_WINDOWS: Area[] = [-77, -19, 39, 141, 199, 257].map((left) => ({ left, top: -136, width: 39, height: 28 }));

const CEILING = -178;
const CEILING_COLOUR = '#2c2850';

/** The lamp that hangs above the middle of the table. */
const LAMP = { x: FIELD.width / 2, top: -106, bottom: -92 };
const LAMP_LIGHT = '#ffe9a3';

/** Small flags on a line, which hangs from a hook in every wall post. */
const FLAGS = { top: -82, hookDistance: 72, distance: 12, sag: 6 };

/** Lines on the floor for other sports, and a ball that someone left there. */
const FLOOR_LINES = [
  { y: 190, width: 3, colour: '#fffdf6' },
  { y: 232, width: 4, colour: '#e4503f' },
];
const FLOOR_BALL = { x: 47, y: 212 };

const BANNERS = [
  { colour: '#e4503f', emblem: '#ffc94d' },
  { colour: '#3f7fd0', emblem: '#fffdf6' },
  { colour: '#2fa59a', emblem: '#ffc94d' },
];
const BANNERS_LEFT = 163;

const STAR = ['..s..', 'sssss', '.sss.', 's...s'];

const HOOP_X = 222;

function drawWall(context: Context2D, { view }: TableLook): void {
  const { colour, panelling, trim } = WALLS[gym.wall];
  const { left, top, width } = view;
  const wallArea = { left, top, width, height: PANELLING_TOP - top };
  const shadeCount = Math.max(5, Math.round(wallArea.height / 12));
  fillGradient(context, wallArea, createShades([shadeColour(colour, 0.14), shadeColour(colour, -0.06)], shadeCount));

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
function drawFloor(context: Context2D, { view }: TableLook): void {
  const { oddTile, evenTile, line } = FLOORS[gym.floor];
  const { left, width, top, height } = view;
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

  for (const floorLine of FLOOR_LINES) {
    fill(context, left, floorLine.y, width, floorLine.width, withAlpha(floorLine.colour, 0.55));
  }

  // The wall and the table keep light away.
  fill(context, left, FLOOR_TOP, width, 3, withAlpha('#0d0a24', 0.22));
  fill(context, left, -CASE.back - 4, width, top + height + CASE.back + 4, withAlpha('#0d0a24', 0.3));
}

function drawFloorBall(context: Context2D): void {
  const { x, y } = FLOOR_BALL;
  const orange = '#d9772f';
  fillEllipse(context, x + 4, y + 10, 13, 4, withAlpha('#0d0a24', 0.3));
  fillEllipse(context, x, y, 12, 12, INK);
  fillEllipse(context, x, y, 11, 11, shadeColour(orange, -0.25));
  fillEllipse(context, x - 1, y - 1, 9, 9, orange);
  fillEllipse(context, x - 4, y - 5, 3, 2, shadeColour(orange, 0.4));

  for (let i = -10; i <= 10; i++) {
    fill(context, x + i, y + 2 + Math.round(i * 0.25), 1, 1, INK);
    fill(context, x + 2 - Math.round(i * 0.25), y + i, 1, 1, INK);
  }
}

function drawLockers(context: Context2D, lockersLeft: number): void {
  const top = -52;
  const height = FLOOR_TOP - top + 2;
  fill(context, lockersLeft - 2, top - 2, LOCKERS.length * LOCKER_WIDTH + 4, height + 3, INK);
  fill(context, lockersLeft - 1, top - 1, LOCKERS.length * LOCKER_WIDTH + 2, height + 1, COLOURS.navy);

  LOCKERS.forEach((colour, i) => {
    const left = lockersLeft + i * LOCKER_WIDTH;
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
  fill(context, lockersLeft + 16, top - 4, 12, 3, INK);
  fill(context, lockersLeft + 17, top - 4, 10, 2, '#8fd3e8');
}

/** The same dark roofs as behind the windows in the room. */
function drawRoofs(context: Context2D, { left, top, height }: Area, { sky }: TableLook): void {
  for (const [x, roofWidth, roofHeight] of [
    [0, 7, 6],
    [7, 5, 10],
    [12, 9, 5],
    [22, 6, 9],
    [28, 11, 6],
  ]) {
    fill(context, left + x, top + height - roofHeight, roofWidth, roofHeight, mixColours('#2a2740', sky.bottom, 0.15));
  }
}

/** The sky outside goes with the time of day. From a high window, there is nothing else to see. */
function drawWindow(context: Context2D, area: Area, look: TableLook, isHigh: boolean): void {
  const { left, top, width, height } = area;
  const { sky } = look;
  const { trim } = WALLS[gym.wall];
  fill(context, left - 3, top - 3, width + 6, height + 6, shadeColour(trim, -0.35));
  fill(context, left - 2, top - 3, width + 4, height + 5, trim);
  fillGradient(context, area, createShades([sky.top, sky.bottom], 6));

  if (!isHigh) {
    drawRoofs(context, area, look);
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

/** Steel beams below a dark roof, high above the table. */
function drawCeiling(context: Context2D, { view }: TableLook): void {
  const { left, top, width } = view;
  const steel = '#59537f';
  fill(context, left, top, width, Math.max(0, CEILING - top), CEILING_COLOUR);

  for (let y = CEILING - 18; y > top - 18; y -= 34) {
    fill(context, left, y, width, 12, shadeColour(CEILING_COLOUR, -0.35));
    fill(context, left, y, width, 2, steel);
    fill(context, left, y + 10, width, 2, steel);

    for (let x = left; x < left + width; x++) {
      const height = Math.abs((((x - left) * 0.9) % 16) - 8);
      fill(context, x, y + 2 + height, 1, 1, shadeColour(steel, 0.2));
    }
  }

  fill(context, left, CEILING, width, 3, INK);
  fill(context, left, CEILING + 3, width, 4, shadeColour(steel, 0.1));
  fill(context, left, CEILING + 3, width, 1, shadeColour(steel, 0.5));
}

function drawFlags(context: Context2D, { view }: TableLook): void {
  const { top, hookDistance, distance, sag } = FLAGS;
  const getLineTop = (x: number) => top + Math.round(Math.abs(Math.sin((x / hookDistance) * Math.PI)) * sag);

  for (let x = view.left; x < view.left + view.width; x++) {
    fill(context, x, getLineTop(x), 1, 1, INK);
  }

  for (let i = Math.floor(view.left / distance); i * distance < view.left + view.width; i++) {
    const left = i * distance + 2;
    const flagTop = getLineTop(left + 4) + 1;
    const colour = LOCKERS[(i + LOCKERS.length * 100) % LOCKERS.length];

    for (let row = 0; row < 8; row++) {
      const inset = Math.floor(row / 2);
      fill(context, left + inset, flagTop + row, 8 - inset * 2, 1, row ? colour : shadeColour(colour, 0.3));
    }
  }
}

/** It is drawn after the haze, because it gives the light. */
function drawLamp(context: Context2D, { view, darkness }: TableLook): void {
  const { x, top, bottom } = LAMP;
  const green = '#2f7d62';

  for (const radius of [34, 24, 15]) {
    fillEllipse(context, x, bottom, radius + 8, radius, withAlpha(LAMP_LIGHT, 0.05 + darkness * 0.08));
  }

  fill(context, x - 1, view.top, 2, Math.max(0, top - view.top), INK);
  fill(context, x - 4, top - 4, 8, 5, INK);

  for (let y = top; y < bottom; y++) {
    const halfWidth = 6 + Math.round(((y - top) / (bottom - top)) ** 0.8 * 20);
    fill(context, x - halfWidth - 1, y, halfWidth * 2 + 2, 1, INK);
    fill(context, x - halfWidth, y, halfWidth * 2, 1, green);
    fill(context, x - halfWidth, y, Math.round(halfWidth * 0.6), 1, shadeColour(green, 0.25));
  }

  fill(context, x - 27, bottom, 54, 2, INK);
  fill(context, x - 14, bottom + 1, 28, 3, LAMP_LIGHT);
  fill(context, x - 10, bottom + 4, 20, 1, '#fffbe6');
}

export const drawGym = createLayer<TableLook>(
  ({ view }) => view,
  ({ hour }) => String(Math.round(hour * 4)),
  (context, look) => {
    const { left, top, width, height } = look.view;
    drawWall(context, look);
    drawCeiling(context, look);
    HIGH_WINDOWS.forEach((area) => drawWindow(context, area, look, true));
    drawFlags(context, look);
    drawLockers(context, LOCKERS_LEFT);
    drawLockers(context, MORE_LOCKERS_LEFT);
    WINDOWS.forEach((area) => drawWindow(context, area, look, false));
    drawBanners(context);
    drawFloor(context, look);
    drawFloorBall(context);
    drawHoop(context);

    // A bit of haze pushes everything back behind the table, and at night only the lamp above the table is on.
    fill(context, left, top, width, height, withAlpha(WALLS[gym.wall].colour, 0.2));
    fill(context, left, top, width, height, withAlpha('#0e0c34', 0.12 + look.darkness * 0.4));
    drawLamp(context, look);
  },
);
