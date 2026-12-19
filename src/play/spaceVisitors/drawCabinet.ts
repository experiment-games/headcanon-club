import { shadeColour } from '../../drawing/colour';
import { drawIcon, ICON_SIZE } from '../../drawing/icons';
import { COLOURS } from '../../drawing/palette';
import { fillEllipse } from '../../drawing/pixels';
import { createRandom } from '../../random';
import type { Context2D, Point } from '../../types';
import { getVisitorPosition, isDizzy, isSafe, PUFF_SECONDS, ROCKET, ROCKET_Y, SCREEN, type Visit } from './visit';

/** Where the screen is in the picture. The sign is above it, and the controls are below. */
export const SCREEN_LEFT = 16;
export const SCREEN_TOP = 32;
export const PICTURE = { width: SCREEN.width + SCREEN_LEFT * 2, height: SCREEN_TOP + SCREEN.height + 44 };

const INK = '#1b1730';
const CABINET = COLOURS.plum;
const SPACE = '#1d2a5c';
const MARKER = '#ffc94d';
const SLIME = '#b9cf3a';

const VISITOR_COLOURS = ['#9bffd9', '#ff8fc0', '#ffc94d', '#5ec8ff'];

interface VisitorShape {
  body: string[];
  /** The last row, for both steps of the march. */
  feet: [string, string];
}

/** One letter for every pixel: a # for the colour of the visitor, and otherwise one of SHAPE_COLOURS. */
const VISITOR_SHAPES: VisitorShape[] = [
  {
    body: ['.....#.....', '....###....', '..#######..', '.##wk#wk##.', '.##ww#ww##.', '.#########.', '.#.##.##.#.'],
    feet: ['#..#...#..#', '.#..#.#..#.'],
  },
  {
    body: ['.#.......#.', '..#.....#..', '..#######..', '.###www###.', '.###wkw###.', '.#########.', '..#######..'],
    feet: ['.##.....##.', '...##.##...'],
  },
  {
    body: ['.##.....##.', '.#########.', '##wk###wk##', '##ww###ww##', '###########', '.##kkkkk##.', '..#######..'],
    feet: ['..#.#.#.#..', '...#.#.#...'],
  },
];

const ROCKET_SHAPE = [
  '.....c.....',
  '....ccc....',
  '....www....',
  '...wwwww...',
  '...wbbbw...',
  '...wbbbw...',
  '...wwwww...',
  '..cwwwwwc..',
  '.ccwwwwwcc.',
  '.cc.....cc.',
];

const SHAPE_COLOURS: Record<string, string> = { w: '#fffdf6', k: INK, b: '#5ec8ff', c: COLOURS.coral };

const random = createRandom(7);

const STARS = Array.from({ length: 46 }, () => ({
  x: Math.floor(random() * SCREEN.width),
  y: Math.floor(random() * SCREEN.height),
  isBright: random() < 0.25,
}));

function fill(context: Context2D, left: number, top: number, width: number, height: number, colour: string): void {
  context.fillStyle = colour;
  context.fillRect(Math.round(left), Math.round(top), width, height);
}

/** Draws a shape around a point. */
function drawShape(context: Context2D, rows: string[], { x, y }: Point, mainColour: string): void {
  const left = Math.round(x - rows[0].length / 2);
  const top = Math.round(y - rows.length / 2);

  rows.forEach((row, i) => {
    [...row].forEach((letter, j) => {
      if (letter !== '.') {
        fill(context, left + j, top + i, 1, 1, SHAPE_COLOURS[letter] ?? mainColour);
      }
    });
  });
}

function drawVisitor(context: Context2D, position: Point, kind: number, colour: string, step: number): void {
  const { body, feet } = VISITOR_SHAPES[kind];
  drawShape(context, [...body, feet[step]], position, colour);
}

function drawSpace(context: Context2D, seconds: number): void {
  fill(context, 0, 0, SCREEN.width, SCREEN.height, SPACE);

  // A planet
  fillEllipse(context, 146, 92, 13, 13, '#2c3d7c');
  fillEllipse(context, 142, 88, 8, 8, '#354a90');

  STARS.forEach(({ x, y, isBright }, i) => {
    const isTwinkling = Math.floor(seconds * 2 + i) % 9 === 0;
    fill(context, x, y, 1, 1, isBright && !isTwinkling ? '#dfe6ff' : '#5b6bb0');
  });
}

function drawFleet(context: Context2D, visit: Visit): void {
  for (const visitor of visit.visitors) {
    const look = visitor.row + visit.fleetNumber;
    const colour = VISITOR_COLOURS[look % VISITOR_COLOURS.length];
    const position = getVisitorPosition(visit, visitor);
    drawVisitor(context, position, look % VISITOR_SHAPES.length, colour, visit.stepCount % 2);
  }
}

/** Four sparks that fly apart. */
function drawPuffs(context: Context2D, { puffs }: Visit): void {
  for (const { x, y, seconds } of puffs) {
    const distance = 2 + Math.round((seconds / PUFF_SECONDS) * 6);

    for (const directionX of [-1, 1]) {
      for (const directionY of [-1, 1]) {
        fill(context, x + directionX * distance, y + directionY * distance, 2, 2, MARKER);
      }
    }
  }
}

function drawShots(context: Context2D, { shots, blobs }: Visit): void {
  for (const { x, y } of shots) {
    fill(context, x - 1, y - 2, 1, 5, MARKER);
    fill(context, x - 3, y, 5, 1, MARKER);
    fill(context, x - 2, y - 1, 3, 3, '#fff3c4');
  }

  for (const { x, y } of blobs) {
    fill(context, x - 1, y - 3, 2, 2, SLIME);
    fill(context, x - 2, y - 1, 4, 4, SLIME);
    fill(context, x - 1, y, 1, 1, shadeColour(SLIME, 0.6));
  }
}

/** It shakes while it is dizzy, and blinks for as long as nothing can hit it. */
function drawRocket(context: Context2D, visit: Visit): void {
  const { rocketX, seconds, secondsSinceHit } = visit;
  const isBlinking = isSafe(visit) && Math.floor(secondsSinceHit * 10) % 2 === 1;

  if (isBlinking) {
    return;
  }

  const shake = isDizzy(visit) ? Math.round(Math.sin(secondsSinceHit * 40) * 2) : 0;
  const flameLength = 2 + (Math.floor(seconds * 10) % 2);
  fill(context, rocketX + shake - 1.5, ROCKET_Y + ROCKET.height / 2 - 1, 3, flameLength, MARKER);
  drawShape(context, ROCKET_SHAPE, { x: rocketX + shake, y: ROCKET_Y }, COLOURS.coral);
}

/** The same arrow as above the player in the room. */
function drawArrow(context: Context2D, x: number, bottom: number): void {
  fill(context, x - 3, bottom - 4, 6, 1, MARKER);
  fill(context, x - 2, bottom - 3, 4, 1, MARKER);
  fill(context, x - 1, bottom - 2, 2, 1, MARKER);
}

function drawScreen(context: Context2D, visit: Visit): void {
  const { phase, seconds, rocketX } = visit;
  drawSpace(context, seconds);
  drawFleet(context, visit);
  drawPuffs(context, visit);
  drawShots(context, visit);
  drawRocket(context, visit);

  if (phase === 'ready') {
    drawArrow(context, Math.round(rocketX), ROCKET_Y - 7 - (Math.floor(seconds * 3) % 2));
  } else if (phase === 'cleared') {
    drawIcon(context, 'coin', (SCREEN.width - ICON_SIZE - 1) / 2, Math.round(SCREEN.height / 2 - seconds * 14));
  }

  // The lines of an old screen
  for (let y = 0; y < SCREEN.height; y += 2) {
    fill(context, 0, y, SCREEN.width, 1, 'rgba(13,10,36,.14)');
  }
}

function drawSign(context: Context2D): void {
  const width = PICTURE.width - 10;
  fill(context, 4, 0, width + 2, 24, INK);
  fill(context, 5, 1, width, 22, COLOURS.mustard);
  fill(context, 5, 1, width, 2, shadeColour(COLOURS.mustard, 0.4));
  fill(context, 5, 21, width, 2, shadeColour(COLOURS.mustard, -0.25));

  [CABINET, COLOURS.coral, CABINET].forEach((colour, kind) => {
    drawVisitor(context, { x: PICTURE.width / 2 + (kind - 1) * 34, y: 12 }, kind, colour, 0);
  });
}

function drawCase(context: Context2D): void {
  const screenBottom = SCREEN_TOP + SCREEN.height;
  fill(context, 0, 22, PICTURE.width, PICTURE.height - 22, INK);
  fill(context, 1, 23, PICTURE.width - 2, PICTURE.height - 24, CABINET);

  for (const left of [1, PICTURE.width - 7]) {
    fill(context, left, 23, 6, PICTURE.height - 24, shadeColour(CABINET, 0.12));
  }

  // The dark edge around the screen
  fill(context, SCREEN_LEFT - 6, SCREEN_TOP - 6, SCREEN.width + 12, SCREEN.height + 12, INK);
  fill(context, SCREEN_LEFT - 5, SCREEN_TOP - 5, SCREEN.width + 10, SCREEN.height + 10, COLOURS.dark);

  // The panel with the controls
  fill(context, 7, screenBottom + 9, PICTURE.width - 14, 34, INK);
  fill(context, 7, screenBottom + 10, PICTURE.width - 14, 33, shadeColour(CABINET, -0.25));
  fill(context, 7, screenBottom + 10, PICTURE.width - 14, 2, shadeColour(CABINET, -0.05));
}

/** The joystick leans to where the rocket goes, and the button goes down with every shot. */
function drawControls(context: Context2D, { rocketX, targetX, secondsSinceShot }: Visit): void {
  const top = SCREEN_TOP + SCREEN.height + 10;
  const isMoving = Math.abs(targetX - rocketX) > 1;
  const lean = isMoving ? Math.sign(targetX - rocketX) * 4 : 0;
  const stickX = 62;
  fillEllipse(context, stickX, top + 24, 12, 4, INK);

  for (let i = 0; i < 12; i++) {
    fill(context, stickX - 1.5 + (lean * i) / 12, top + 23 - i, 3, 1, COLOURS.metal);
  }

  fillEllipse(context, stickX + lean, top + 9, 7, 6, INK);
  fillEllipse(context, stickX + lean, top + 9, 6, 5, COLOURS.coral);
  fill(context, stickX + lean - 3, top + 6, 2, 2, shadeColour(COLOURS.coral, 0.5));

  const buttonX = PICTURE.width - 62;
  const buttonHeight = secondsSinceShot < 0.12 ? 0 : 3;
  fillEllipse(context, buttonX, top + 20, 12, 6, INK);
  fillEllipse(context, buttonX, top + 19, 10, 5, shadeColour(COLOURS.mustard, -0.35));
  fillEllipse(context, buttonX, top + 19 - buttonHeight, 10, 5, COLOURS.mustard);
}

/** Draws the cabinet from up close, in the colours that it has in the room. */
export function drawCabinet(context: Context2D, visit: Visit): void {
  drawCase(context);
  drawSign(context);
  drawControls(context, visit);

  context.save();
  context.beginPath();
  context.rect(SCREEN_LEFT, SCREEN_TOP, SCREEN.width, SCREEN.height);
  context.clip();
  context.translate(SCREEN_LEFT, SCREEN_TOP);
  drawScreen(context, visit);
  context.restore();
}
