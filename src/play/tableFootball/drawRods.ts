import { shadeColour, withAlpha } from '../../drawing/colour';
import { fill } from '../../drawing/paint';
import { fillEllipse } from '../../drawing/pixels';
import { FOOSBALL_BALL, FOOSBALL_RODS } from '../../furniture/foosballShape';
import type { Context2D, Point } from '../../types';
import { INK } from '../closeUpParts';
import { drawFigureSprite } from './figureSprites';
import {
  type Ball,
  BALL_RADIUS,
  FIELD,
  type Figure,
  FIGURE,
  getSlideRange,
  KICK_SECONDS,
  listFigures,
  type Match,
  PLAYER,
  type Team,
} from './match';
import { CASE } from './tableLook';

// Everything that moves on the table: the rods with their figures, and the ball.

const SHADOW = 'rgba(13,10,36,.26)';
/** The bands of light on a chrome rod, from left to right. */
const CHROME = ['#f7faff', '#c3cbe0', '#717b99'];

/** How far the handles go in and out. It is less than the figures move, because there is little space. */
const HANDLE_TRAVEL = 4;
const HANDLE = { width: 7, length: 15 };

/** How far below its place on the field the feet of a figure are drawn, and how high it is above them. */
const FEET_DROP = 5;
const FIGURE_HEIGHT = 21;

/** Where the middle of a handle is. Those of the player are in front of the table, and the others behind it. */
function getHandle({ slides }: Match, rodIndex: number): Point {
  const { team, position, players } = FOOSBALL_RODS[rodIndex];
  const shift = (slides[rodIndex].position / getSlideRange(players)) * HANDLE_TRAVEL;
  const y = team === PLAYER ? FIELD.depth + CASE.front + 6 : -CASE.back - 8;

  return { x: Math.round(position * FIELD.width), y: Math.round(y + shift) };
}

/** How far a team is into its kick, from 0 to 1 and back. */
function getKickSwing({ kickSeconds }: Team): number {
  return kickSeconds < KICK_SECONDS ? Math.sin((kickSeconds / KICK_SECONDS) * Math.PI) : 0;
}

function drawRod(context: Context2D, x: number, top: number, bottom: number): void {
  fill(context, x + 4, 0, 3, FIELD.depth, withAlpha('#0d0a24', 0.2));
  fill(context, x - 2, top, 5, bottom - top, INK);
  CHROME.forEach((colour, i) => fill(context, x - 1 + i, top, 1, bottom - top, colour));
}

/** Where the rod goes through the case. */
function drawBearing(context: Context2D, x: number, y: number): void {
  fill(context, x - 5, y - 1, 11, 6, INK);
  fill(context, x - 4, y, 9, 4, '#8d96b3');
  fill(context, x - 4, y, 9, 1, '#dfe5f4');
  fill(context, x - 3, y + 2, 1, 1, INK);
  fill(context, x + 3, y + 2, 1, 1, INK);
}

/** A rubber grip with ridges. */
function drawHandle(context: Context2D, { x, y }: Point): void {
  const top = y - Math.floor(HANDLE.length / 2);
  fill(context, x - 4, top, 9, HANDLE.length, INK);
  fill(context, x - 3, top - 1, 7, HANDLE.length + 2, INK);
  fill(context, x - 3, top, HANDLE.width, HANDLE.length, '#3b3763');
  fill(context, x - 2, top, 2, HANDLE.length, '#6d68a3');

  for (let i = 2; i < HANDLE.length; i += 3) {
    fill(context, x - 3, top + i, HANDLE.width, 1, '#262242');
  }
}

/** Two rings of rubber that keep a figure in its place on the rod. */
function drawRings(context: Context2D, { x, y }: Figure): void {
  for (const top of [y + FEET_DROP - FIGURE_HEIGHT - 2, y + FEET_DROP + 2]) {
    fill(context, x - 3, top, 7, 3, INK);
    fill(context, x - 2, top, 2, 2, '#59537f');
  }
}

function drawFigure(context: Context2D, figure: Figure, team: Team, shirt: string): void {
  const x = Math.round(figure.x);
  const y = Math.round(figure.y);
  drawRings(context, { ...figure, x, y });
  drawFigureSprite(context, { x, y: y + FEET_DROP }, { shirt, direction: team.direction, swing: getKickSwing(team) });
}

function drawFigureShadow(context: Context2D, figure: Figure): void {
  fillEllipse(context, Math.round(figure.x) + 4, Math.round(figure.y) + 2, 8, FIGURE.halfDepth + 1, SHADOW);
}

/** How fast a ball has to be to leave a trail, in pixels per second. */
const TRAIL_SPEED = 130;

function drawTrail(context: Context2D, { x, y, velocityX, velocityY }: Ball): void {
  if (Math.hypot(velocityX, velocityY) < TRAIL_SPEED) {
    return;
  }

  for (let i = 5; i > 0; i--) {
    const seconds = i * 0.012;
    const colour = withAlpha('#ffffff', 0.3 - i * 0.045);
    fillEllipse(context, x - velocityX * seconds, y - velocityY * seconds, 4 - i * 0.4, 4 - i * 0.4, colour);
  }
}

/** A ball with dark patches that roll along with it. */
function drawBall(context: Context2D, { x, y }: Point, height: number): void {
  const top = Math.round(y) - height;
  const left = Math.round(x);
  fillEllipse(context, left + 2 + Math.round(height / 2), Math.round(y) + 2, BALL_RADIUS, 3, SHADOW);
  fillEllipse(context, left, top, BALL_RADIUS + 1, BALL_RADIUS + 1, INK);
  fillEllipse(context, left, top, BALL_RADIUS, BALL_RADIUS, shadeColour(FOOSBALL_BALL, -0.16));
  fillEllipse(context, left - 1, top - 1, BALL_RADIUS - 1, BALL_RADIUS - 1, FOOSBALL_BALL);

  for (const start of [0, 4.5]) {
    const patchX = (((x * 0.7 + start) % 9) + 9) % 9;
    const patchY = (((y * 0.7 + start * 1.6) % 9) + 9) % 9;
    const offsetX = Math.round(patchX - 4.5);
    const offsetY = Math.round(patchY - 4.5);

    if (Math.hypot(offsetX, offsetY) < 3) {
      fill(context, left + offsetX - 1, top + offsetY - 1, 2, 2, '#59537f');
    }
  }

  fill(context, left - 2, top - 3, 2, 1, '#ffffff');
}

/** While it waits, the ball hops to show that it is ready. After a goal, it rolls into the net and is gone. */
function getBallHeight({ phase, seconds }: Match): number | null {
  if (phase === 'ready') {
    return Math.round(Math.abs(Math.sin(seconds * 4)) * 6);
  }

  return phase === 'playing' || seconds < 0.25 ? 0 : null;
}

/** Draws the rods from one side to the other, and then everything on the field from the back to the front. */
export function drawRods(context: Context2D, match: Match, colours: [player: string, opponent: string]): void {
  const figures = listFigures(match);
  figures.forEach((figure) => drawFigureShadow(context, figure));

  FOOSBALL_RODS.forEach(({ team }, i) => {
    const { x, y } = getHandle(match, i);
    const isPlayer = team === PLAYER;
    drawRod(context, x, isPlayer ? -CASE.back - 3 : y, isPlayer ? y : FIELD.depth + CASE.front + 2);
    drawBearing(context, x, -CASE.back + 2);
    drawBearing(context, x, FIELD.depth + 1);
    drawHandle(context, { x, y });
  });

  const height = getBallHeight(match);
  const items = figures.map(({ y }, i) => ({
    y,
    draw: () => drawFigure(context, figures[i], match.teams[figures[i].team], colours[figures[i].team]),
  }));

  if (height !== null) {
    drawTrail(context, match.ball);
    items.push({ y: match.ball.y, draw: () => drawBall(context, match.ball, height) });
  }

  items.sort((first, second) => first.y - second.y).forEach(({ draw }) => draw());
}
