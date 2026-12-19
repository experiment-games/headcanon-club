import { mixColours, shadeColour, withAlpha } from '../../drawing/colour';
import { createLayer, createShades, fill, fillGradient, isDithered } from '../../drawing/paint';
import { COLOURS } from '../../drawing/palette';
import { fillEllipse } from '../../drawing/pixels';
import type { Context2D } from '../../types';
import { INK } from '../closeUpParts';
import { type CabinetLook, PANEL_TOP, PICTURE, SIGN } from './cabinetLook';
import { drawRocketShape, drawVisitor } from './shapes';
import { SCREEN } from './visit';

// The cabinet without anything that moves, in the room where it stands. It has the colours of the one in the room. A
// phone that is upright shows all of it, down to the floor.

const CABINET = COLOURS.plum;
const SIGN_COLOUR = COLOURS.mustard;
const GLOW = '#5ef2ff';

const PANELLING_TOP = 74;
const FLOOR_TOP = 116;

/** The sides of the cabinet go from here to the edge at getSideWidth(). */
const BEZEL = 8;
const EDGE_WIDTH = 3;

const CABINET_TOP = -31;
const CABINET_BOTTOM = 326;

/** Where the panel with the controls ends, and how far the cabinet sticks out next to the screen below it. */
const PANEL_BOTTOM = 162;
const FRONT_SIDE_WIDTH = 31;

const KICK_PLATE_HEIGHT = 18;

/** The large visitor on the front, with a speaker on both sides. */
const EMBLEM = { x: SCREEN.width / 2, y: 206, size: 5 };
const SPEAKERS = { lefts: [10, SCREEN.width - 44], top: 188, columns: 9, rows: 10, distance: 4 };

/** The painted bands on the sides. Each starts this far down at the screen, and goes up towards the edge. */
const BANDS = [
  { start: 92, width: 6, colour: COLOURS.coral },
  { start: 101, width: 6, colour: COLOURS.mustard },
  { start: 110, width: 6, colour: COLOURS.teal },
];
const BAND_SLOPE = 1.7;

/** Painted stars, by their distance from the screen. */
const SIDE_STARS = [
  { distance: 13, y: 8, isLarge: true },
  { distance: 19, y: 22, isLarge: false },
  { distance: 12, y: 33, isLarge: false },
  { distance: 20, y: 60, isLarge: true },
  { distance: 12, y: 68, isLarge: false },
];

const SIGN_VISITORS = [
  { offset: -74, kind: 0, colour: COLOURS.plum },
  { offset: -40, kind: 1, colour: '#c9473a' },
  { offset: 40, kind: 2, colour: '#1f7d75' },
  { offset: 74, kind: 0, colour: COLOURS.plum },
];

function drawRoom(context: Context2D, { view, wall, floor, darkness }: CabinetLook): void {
  const { left, top, width, height: viewHeight } = view;
  const wallArea = { left, top, width, height: PANELLING_TOP - top };
  const shadeCount = Math.max(6, Math.round(wallArea.height / 16));
  const wallShades = createShades([shadeColour(wall.colour, 0.1), shadeColour(wall.colour, -0.12)], shadeCount);
  fillGradient(context, wallArea, wallShades);

  for (let x = left; x < left + width; x += 12) {
    fill(context, x, top, 5, PANELLING_TOP - top, withAlpha('#0d0a24', 0.07));
  }

  fill(context, left, PANELLING_TOP, width, FLOOR_TOP - PANELLING_TOP, wall.panelling);

  for (let x = left + 5; x < left + width; x += 14) {
    fill(context, x, PANELLING_TOP + 3, 1, FLOOR_TOP - PANELLING_TOP - 6, shadeColour(wall.panelling, -0.15));
  }

  fill(context, left, PANELLING_TOP, width, 2, wall.trim);
  fill(context, left, PANELLING_TOP + 2, width, 1, shadeColour(wall.panelling, -0.2));
  fill(context, left, FLOOR_TOP - 4, width, 4, shadeColour(wall.panelling, -0.3));

  for (let i = 0, y = FLOOR_TOP; y < top + viewHeight; i++) {
    const height = 5 + i * 2;
    fill(context, left, y, width, height, i % 2 ? floor.oddTile : floor.evenTile);
    fill(context, left, y, width, 1, floor.line);

    for (let x = left + ((i * 23) % 40); x < left + width; x += 40) {
      fill(context, x, y, 1, height, floor.line);
    }

    y += height;
  }

  // It is never very light in the corner of an arcade game, and the screen gives the wall some of its colour.
  fill(context, left, top, width, viewHeight, withAlpha('#0e0c34', 0.34 + darkness * 0.34));

  for (const radius of [132, 122, 112]) {
    fillEllipse(context, SCREEN.width / 2, 56, radius, 84, withAlpha(GLOW, 0.05 + darkness * 0.03));
  }
}

/** How far the cabinet sticks out next to the screen at a height: furthest at the sign and at the controls. */
function getSideWidth(y: number): number {
  if (y < -6) {
    return 34;
  }

  if (y < 6) {
    return 34 - Math.round((y + 6) * 0.6);
  }

  if (y < PANEL_TOP - 16) {
    return 27;
  }

  return y < PANEL_BOTTOM ? Math.min(37, 27 + Math.round((y - PANEL_TOP + 16) * 0.65)) : FRONT_SIDE_WIDTH;
}

function getSideColour(distance: number, y: number): string {
  const height = y + (distance - BEZEL) * BAND_SLOPE;
  const band = BANDS.find(({ start, width }) => height >= start && height < start + width);

  if (band) {
    return height < band.start + 1 ? shadeColour(band.colour, 0.35) : band.colour;
  }

  // The bottom is darker, and so is what is close to the screen.
  const shade = (y - PICTURE.top) / PICTURE.height - 0.15 + (distance < BEZEL + 4 ? 0.3 : 0);

  return isDithered(distance, y, shade) ? shadeColour(CABINET, -0.14) : shadeColour(CABINET, 0.06);
}

/** The sides, with painted bands and stars, and a bright edge of rubber around them. */
function drawSides(context: Context2D): void {
  for (const direction of [-1, 1]) {
    const toX = (distance: number) => (direction === 1 ? SCREEN.width - 1 + distance : -distance);

    for (let y = CABINET_TOP; y < CABINET_BOTTOM; y++) {
      const sideWidth = getSideWidth(y);

      for (let distance = 1; distance <= sideWidth + 1; distance++) {
        const edge = sideWidth - distance;
        let colour = getSideColour(distance, y);

        if (edge < 0 || edge === EDGE_WIDTH) {
          colour = INK;
        } else if (edge < EDGE_WIDTH) {
          colour = shadeColour(SIGN_COLOUR, [-0.3, 0.1, 0.45][edge]);
        }

        fill(context, toX(distance), y, 1, 1, colour);
      }
    }

    for (const { distance, y, isLarge } of SIDE_STARS) {
      const reach = isLarge ? 2 : 1;
      const colour = isLarge ? '#fff3c4' : '#d9b6e0';
      fill(context, toX(distance) - reach, y, reach * 2 + 1, 1, colour);
      fill(context, toX(distance), y - reach, 1, reach * 2 + 1, colour);
    }

    const visitorX = toX(16);
    drawVisitor(context, { x: visitorX + 1, y: 47 }, 1, shadeColour(CABINET, -0.5), 0);
    drawVisitor(context, { x: visitorX, y: 46 }, 1, '#9bffd9', 0);
  }
}

/** The edge of the top, above the sign. */
function drawTop(context: Context2D): void {
  const left = -getSideWidth(CABINET_TOP);
  const width = SCREEN.width - left * 2;
  fill(context, left - 1, CABINET_TOP - 1, width + 2, 1, INK);
  fill(context, left, CABINET_TOP, width, 1, shadeColour(SIGN_COLOUR, 0.45));
  fill(context, left, CABINET_TOP + 1, width, 2, SIGN_COLOUR);
  fill(context, left, CABINET_TOP + 3, width, 1, INK);
  fill(context, 0, CABINET_TOP + 4, SCREEN.width, SIGN.top - CABINET_TOP - 4, CABINET);
}

/** The lit sign, with rays that come from the rocket in its middle. */
function drawSign(context: Context2D): void {
  const { left, top, width, height } = SIGN;
  const middle = left + width / 2;
  fill(context, left - 1, top - 1, width + 2, height + 2, INK);
  fill(context, left, top, width, height, shadeColour(CABINET, 0.12));
  fill(context, left, top, width, 1, shadeColour(CABINET, 0.4));
  fill(context, left + 3, top + 3, width - 6, height - 6, INK);

  for (let y = top + 4; y < top + height - 4; y++) {
    for (let x = left + 4; x < left + width - 4; x++) {
      const distance = Math.abs(x - middle) / (width / 2);
      const angle = Math.atan2((y - top - height / 2) * 3, x - middle);
      const isRay = Math.sin(angle * 14) > 0;
      const light = 0.55 - distance * 0.6 + (isRay ? 0.14 : 0);
      fill(context, x, y, 1, 1, shadeColour(SIGN_COLOUR, Math.round(light * 8) / 8));
    }
  }

  const y = top + height / 2;

  for (const { offset, kind, colour } of SIGN_VISITORS) {
    drawVisitor(context, { x: middle + offset, y }, kind, colour, 0);
  }

  fillEllipse(context, middle, y, 12, 5, shadeColour(CABINET, -0.3));
  drawRocketShape(context, { x: middle, y });
}

/** The dark edge around the screen. It slopes inwards, so each side gets another amount of light. */
function drawBezel(context: Context2D): void {
  const { width, height } = SCREEN;
  fill(context, -BEZEL, -7, width + BEZEL * 2, height + 14, INK);

  for (let i = 0; i < 6; i++) {
    const inset = 6 - i;
    const shade = i * 0.03;
    fill(context, -inset, -inset, width + inset * 2, 1, shadeColour('#1d1938', shade));
    fill(context, -inset, -inset, 1, height + inset * 2, shadeColour('#2a2548', shade));
    fill(context, width + inset - 1, -inset, 1, height + inset * 2, shadeColour('#231f40', shade));
    fill(context, -inset, height + inset - 1, width + inset * 2, 1, shadeColour('#3d3766', shade));
  }

  for (const x of [-5, width + 3]) {
    for (const y of [-5, height + 3]) {
      fill(context, x, y, 2, 2, '#6d6790');
      fill(context, x, y, 1, 1, '#b3aed0');
    }
  }
}

/** The panel with the controls, which comes towards the player. */
function drawPanel(context: Context2D): void {
  for (let y = PANEL_TOP; y < PANEL_BOTTOM; y++) {
    const reach = getSideWidth(y) - EDGE_WIDTH - 1;
    const width = SCREEN.width + reach * 2;

    for (let x = -reach; x < width - reach; x++) {
      const isDark = isDithered(x, y, (y - PANEL_TOP) / 26);
      fill(context, x, y, 1, 1, shadeColour(CABINET, isDark ? -0.34 : -0.2));
    }
  }

  const reach = getSideWidth(PANEL_TOP) - EDGE_WIDTH - 1;
  fill(context, -reach, PANEL_TOP, SCREEN.width + reach * 2, 1, INK);
  fill(context, -reach, PANEL_TOP + 1, SCREEN.width + reach * 2, 1, '#c3cbe0');
  fill(context, -reach, PANEL_TOP + 2, SCREEN.width + reach * 2, 1, '#6d7693');

  // The screen shines on it.
  for (let i = 0; i < 5; i++) {
    fill(context, 12 - i, PANEL_TOP + 3 + i, SCREEN.width - 24 + i * 2, 1, withAlpha(GLOW, 0.16 - i * 0.03));
  }
}

function drawSpeakers(context: Context2D): void {
  const { lefts, top, columns, rows, distance } = SPEAKERS;

  for (const left of lefts) {
    const width = columns * distance;
    const height = rows * distance;
    fill(context, left - 3, top - 3, width + 4, height + 4, INK);
    fill(context, left - 2, top - 2, width + 2, height + 2, shadeColour(CABINET, -0.55));

    for (let i = 0; i < columns * rows; i++) {
      const x = left + (i % columns) * distance;
      const y = top + Math.floor(i / columns) * distance;
      fill(context, x, y, 2, 2, INK);
      fill(context, x, y + 2, 2, 1, shadeColour(CABINET, -0.2));
    }
  }
}

/** The front below the controls, with a visitor in large pixels. */
function drawFront(context: Context2D): void {
  const reach = FRONT_SIDE_WIDTH - EDGE_WIDTH - 1;
  const area = {
    left: -reach,
    top: PANEL_BOTTOM,
    width: SCREEN.width + reach * 2,
    height: CABINET_BOTTOM - PANEL_BOTTOM,
  };
  fillGradient(context, area, createShades([shadeColour(CABINET, -0.16), shadeColour(CABINET, -0.5)], 8));

  // The edge of the panel, and the shadow that it gives
  const edgeReach = getSideWidth(PANEL_BOTTOM - 1);
  fill(context, -edgeReach, PANEL_BOTTOM - 1, SCREEN.width + edgeReach * 2, 5, INK);
  fill(context, -edgeReach, PANEL_BOTTOM, SCREEN.width + edgeReach * 2, 3, SIGN_COLOUR);
  fill(context, -edgeReach, PANEL_BOTTOM, SCREEN.width + edgeReach * 2, 1, shadeColour(SIGN_COLOUR, 0.45));

  for (let i = 0; i < 9; i++) {
    fill(context, area.left, PANEL_BOTTOM + 4 + i, area.width, 1, withAlpha('#0d0a24', 0.5 - i * 0.055));
  }

  BANDS.forEach(({ width, colour }, i) => {
    const y = 248 + i * (width + 3);
    fill(context, area.left, y, area.width, width, shadeColour(colour, -0.12));
    fill(context, area.left, y, area.width, 1, shadeColour(colour, 0.25));
  });

  drawSpeakers(context);
  context.save();
  context.translate(EMBLEM.x, EMBLEM.y);
  context.scale(EMBLEM.size, EMBLEM.size);
  drawVisitor(context, { x: 1, y: 1 }, 0, shadeColour(CABINET, -0.6), 0);
  drawVisitor(context, { x: 0, y: 0 }, 0, '#9bffd9', 0);
  context.restore();

  const plateTop = CABINET_BOTTOM - KICK_PLATE_HEIGHT;
  fill(context, area.left, plateTop - 1, area.width, KICK_PLATE_HEIGHT + 1, INK);
  fill(context, area.left, plateTop, area.width, KICK_PLATE_HEIGHT - 2, '#6d7693');
  fill(context, area.left, plateTop, area.width, 2, '#c3cbe0');
}

/** Arrows next to the stick show what it is for, and so does a star next to the button. */
function drawPanelSigns(context: Context2D, stickX: number, buttonX: number): void {
  const y = PANEL_TOP + 12;
  const colour = mixColours(SIGN_COLOUR, CABINET, 0.15);

  for (const direction of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      fill(context, stickX + direction * (22 - i), y - i, 1, i * 2 + 1, colour);
    }
  }

  for (const x of [buttonX - 24, buttonX + 24]) {
    fill(context, x - 3, y, 7, 1, colour);
    fill(context, x, y - 3, 1, 7, colour);
    fill(context, x - 1, y - 1, 3, 3, colour);
  }
}

/** Where the controls are, from left to right. */
export const STICK_X = 44;
export const BUTTON_X = SCREEN.width - 44;

export const drawCase = createLayer<CabinetLook>(
  ({ view }) => view,
  ({ wall, floor, darkness }) => `${wall.name}|${floor.name}|${Math.round(darkness * 12)}`,
  (context, look) => {
    drawRoom(context, look);
    drawSides(context);
    drawTop(context);
    drawPanel(context);
    drawFront(context);
    drawPanelSigns(context, STICK_X, BUTTON_X);
    drawBezel(context);
    drawSign(context);
  },
);
