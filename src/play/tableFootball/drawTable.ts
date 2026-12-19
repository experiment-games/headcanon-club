import { getAvatarSprites } from '../../avatar/avatarSprites';
import { STANDING_STILL } from '../../avatar/posture';
import { shadeColour } from '../../drawing/colour';
import { drawIcon, ICON_SIZE } from '../../drawing/icons';
import { COLOURS } from '../../drawing/palette';
import { fillEllipse } from '../../drawing/pixels';
import {
  FOOSBALL_BALL,
  FOOSBALL_CASE,
  FOOSBALL_FIELD,
  FOOSBALL_LINE,
  FOOSBALL_ROD,
  FOOSBALL_RODS,
  FOOSBALL_SKIN,
} from '../../furniture/foosballShape';
import type { Context2D, Look } from '../../types';
import {
  BALL_RADIUS,
  FIELD,
  type Figure,
  FIGURE,
  GOAL_DEPTH,
  getSlideRange,
  GOALS_TO_WIN,
  KICK_SECONDS,
  listFigures,
  type Match,
  OPPONENT,
  PLAYER,
  type TeamIndex,
} from './match';

/** Everything that the picture shows besides the match. */
export interface TableLook {
  /** The colour of each team. */
  colours: [player: string, opponent: string];
  opponent: Look | undefined;
}

const INK = '#1b1730';
const MARKER = '#ffc94d';

const CASE_WIDTH = 9;

/** Where the field is in the picture. The opponent looks over the table at the top, and the handles are at the bottom. */
export const FIELD_LEFT = 12;
export const FIELD_TOP = 87;
export const PICTURE = { width: FIELD.width + FIELD_LEFT * 2, height: FIELD_TOP + FIELD.depth + CASE_WIDTH + 13 };

const FIELD_RIGHT = FIELD_LEFT + FIELD.width;
const FIELD_BOTTOM = FIELD_TOP + FIELD.depth;
const MIDDLE_X = FIELD_LEFT + FIELD.width / 2;
const MIDDLE_Y = FIELD_TOP + FIELD.depth / 2;

const GRASS_STRIPES = 10;
const STAND_FACING = 1;
const OPPONENT_SCALE = 2;
/** Just enough to keep the hair in the picture. */
const OPPONENT_TOP = -5;

const SCORE_SIZE = 8;
const SCORE_DISTANCE = 12;

/** How far the handles go in and out. It is less than the figures move, because there is little space. */
const HANDLE_TRAVEL = 4;

const LEG_SWING = 8;

type Fill = (left: number, top: number, width: number, height: number, colour: string) => void;

function createFill(context: Context2D): Fill {
  return (left, top, width, height, colour) => {
    context.fillStyle = colour;
    context.fillRect(Math.round(left), Math.round(top), width, height);
  };
}

function drawOpponent(context: Context2D, look: Look): void {
  const { canvas, width, height } = getAvatarSprites(look, STAND_FACING, STANDING_STILL).body;
  const scaledWidth = width * OPPONENT_SCALE;
  context.drawImage(canvas, Math.round(MIDDLE_X - scaledWidth / 2), OPPONENT_TOP, scaledWidth, height * OPPONENT_SCALE);
}

function drawCase(fill: Fill): void {
  const left = FIELD_LEFT - CASE_WIDTH;
  const top = FIELD_TOP - CASE_WIDTH;
  const width = FIELD.width + CASE_WIDTH * 2;
  const height = FIELD.depth + CASE_WIDTH * 2;
  const lightWood = shadeColour(FOOSBALL_CASE, 0.18);
  const darkWood = shadeColour(FOOSBALL_CASE, -0.35);
  fill(left, top - 1, width, height + 5, INK);
  fill(left - 1, top, width + 2, height + 3, INK);
  fill(left, top, width, height, FOOSBALL_CASE);
  fill(left, top, width, 1, lightWood);
  fill(left, top, 1, height, lightWood);

  // The front of the case, below its edge
  fill(left, top + height, width, 3, darkWood);

  // The inside of the edge at the back, and the goals
  fill(FIELD_LEFT - 1, FIELD_TOP - 4, FIELD.width + 2, FIELD.depth + 5, INK);
  fill(FIELD_LEFT, FIELD_TOP - 3, FIELD.width, 3, darkWood);

  for (const goalLeft of [FIELD_LEFT - 7, FIELD_RIGHT]) {
    fill(goalLeft, MIDDLE_Y - GOAL_DEPTH / 2, 7, GOAL_DEPTH, INK);
  }
}

function drawField(context: Context2D, fill: Fill): void {
  const stripeWidth = FIELD.width / GRASS_STRIPES;

  for (let i = 0; i < GRASS_STRIPES; i++) {
    const colour = i % 2 ? FOOSBALL_FIELD : shadeColour(FOOSBALL_FIELD, 0.07);
    fill(FIELD_LEFT + i * stripeWidth, FIELD_TOP, stripeWidth, FIELD.depth, colour);
  }

  const line = shadeColour(FOOSBALL_LINE, -0.12);
  fill(MIDDLE_X - 1, FIELD_TOP, 2, FIELD.depth, line);

  // A circle of one pixel wide
  context.fillStyle = line;

  for (let angle = 0; angle < 360; angle += 2) {
    const radians = (angle / 180) * Math.PI;
    context.fillRect(
      Math.round(MIDDLE_X - 0.5 + Math.cos(radians) * 17),
      Math.round(MIDDLE_Y - 0.5 + Math.sin(radians) * 17),
      1,
      1,
    );
  }

  const areaTop = MIDDLE_Y - GOAL_DEPTH / 2 - 6;
  const areaHeight = GOAL_DEPTH + 12;

  for (const [areaLeft, lineLeft] of [
    [FIELD_LEFT, FIELD_LEFT + 22],
    [FIELD_RIGHT - 23, FIELD_RIGHT - 23],
  ]) {
    fill(areaLeft, areaTop, 23, 1, line);
    fill(areaLeft, areaTop + areaHeight - 1, 23, 1, line);
    fill(lineLeft, areaTop, 1, areaHeight, line);
  }
}

function drawBall(context: Context2D, { phase, ball, seconds }: Match): void {
  const isInGoal = phase === 'goal' || phase === 'finished';

  if (isInGoal) {
    return;
  }

  const x = FIELD_LEFT + ball.x;
  const y = FIELD_TOP + ball.y;

  // It hops to show that it is ready.
  const height = phase === 'ready' ? Math.round(Math.abs(Math.sin(seconds * 4)) * 5) : 0;
  fillEllipse(context, x + 1, y + 1, BALL_RADIUS, BALL_RADIUS, 'rgba(13,10,36,.35)');
  fillEllipse(context, x, y - 0.5 - height, BALL_RADIUS + 1, BALL_RADIUS + 1, INK);
  fillEllipse(context, x, y - 0.5 - height, BALL_RADIUS, BALL_RADIUS, FOOSBALL_BALL);
}

/** The rod goes all the way across the table, with the handle on the side of its team. */
function drawRod(fill: Fill, x: number, team: TeamIndex, shift: number): void {
  const top = FIELD_TOP - CASE_WIDTH - 3;
  const bottom = FIELD_BOTTOM + CASE_WIDTH + 4;
  fill(x - 1, top + shift, 3, bottom - top, INK);
  fill(x, top + shift, 1, bottom - top, FOOSBALL_ROD);
  fill(x + 2, FIELD_TOP, 1, FIELD.depth, 'rgba(13,10,36,.2)');

  if (team === PLAYER) {
    fill(x - 3, bottom - 2 + shift, 7, 8, INK);
    fill(x - 2, bottom - 2 + shift, 5, 7, shadeColour(COLOURS.dark, 0.25));
  } else {
    fill(x - 3, top - 4 + shift, 7, 8, INK);
    fill(x - 2, top - 3 + shift, 5, 7, shadeColour(COLOURS.dark, 0.25));
  }
}

/** A figure from above: its shoulders and head, and the foot that swings out when it kicks. */
function drawFigure(
  fill: Fill,
  figure: Figure,
  { direction, kickSeconds }: Match['teams'][number],
  colour: string,
): void {
  const x = Math.round(FIELD_LEFT + figure.x);
  const y = Math.round(FIELD_TOP + figure.y);
  const swing = kickSeconds < KICK_SECONDS ? Math.sin((kickSeconds / KICK_SECONDS) * Math.PI) : 0;
  const legLength = 2 + Math.round(swing * LEG_SWING);
  const { halfWidth, halfDepth } = FIGURE;
  const legLeft = direction === 1 ? x + halfWidth : x - halfWidth - legLength;
  fill(x - halfWidth - 1, y - halfDepth + 2, halfWidth * 2 + 4, halfDepth * 2, 'rgba(13,10,36,.3)');
  fill(legLeft - 1, y - 4, legLength + 2, 8, INK);
  fill(legLeft, y - 3, legLength, 6, shadeColour(colour, -0.3));
  fill(x - halfWidth - 1, y - halfDepth, halfWidth * 2 + 2, halfDepth * 2, INK);
  fill(x - halfWidth, y - halfDepth - 1, halfWidth * 2, halfDepth * 2 + 2, INK);
  fill(x - halfWidth, y - halfDepth, halfWidth * 2, halfDepth * 2, colour);
  fill(x - halfWidth, y - halfDepth, halfWidth * 2, 1, shadeColour(colour, 0.3));
  fill(x - 3, y - 3, 6, 6, shadeColour(FOOSBALL_SKIN, -0.25));
  fill(x - 3, y - 3, 6, 5, FOOSBALL_SKIN);
}

/** The same arrow as above the player in the room. */
function drawArrow(fill: Fill, x: number, bottom: number): void {
  fill(x - 4, bottom - 5, 8, 3, INK);
  fill(x - 2, bottom - 2, 4, 2, INK);
  fill(x - 3, bottom - 4, 6, 1, MARKER);
  fill(x - 2, bottom - 3, 4, 1, MARKER);
  fill(x - 1, bottom - 2, 2, 1, MARKER);
}

/** A light for every goal that is needed to win, on the side of the own goal of each team. */
function drawScore(context: Context2D, fill: Fill, match: Match, colours: TableLook['colours']): void {
  const top = FIELD_TOP - CASE_WIDTH - 20;

  match.teams.forEach(({ goals, direction }, team) => {
    const firstX = team === PLAYER ? FIELD_LEFT + 4 : FIELD_RIGHT - 4 - SCORE_SIZE;

    const plateWidth = SCORE_DISTANCE * (GOALS_TO_WIN - 1) + SCORE_SIZE + 8;
    const plateLeft = team === PLAYER ? firstX - 4 : firstX + SCORE_SIZE + 4 - plateWidth;
    fill(plateLeft, top - 4, plateWidth, SCORE_SIZE + 8, INK);
    fill(plateLeft + 1, top - 3, plateWidth - 2, SCORE_SIZE + 6, '#231f45');

    for (let i = 0; i < GOALS_TO_WIN; i++) {
      const x = firstX + i * SCORE_DISTANCE * direction;
      const isNewest = i === goals - 1 && match.phase === 'goal' && match.nextTeam !== team;
      const isLit = i < goals && !(isNewest && Math.floor(match.seconds * 8) % 2);
      fill(x - 1, top - 1, SCORE_SIZE + 2, SCORE_SIZE + 2, INK);
      fill(x, top, SCORE_SIZE, SCORE_SIZE, isLit ? colours[team] : '#3d3870');
      fill(x, top, SCORE_SIZE, 1, shadeColour(isLit ? colours[team] : '#3d3870', 0.3));
    }

    if (match.phase === 'finished' && goals === GOALS_TO_WIN) {
      const hop = Math.round(Math.abs(Math.sin(match.seconds * 5)) * 3);
      const middle = firstX + SCORE_DISTANCE * direction + SCORE_SIZE / 2;
      drawIcon(context, 'star', Math.round(middle - ICON_SIZE / 2), top - ICON_SIZE - 6 - hop);
    }
  });
}

/** Shows the coin for a goal of the player, at the goal where the ball went in. */
function drawCoin(context: Context2D, { phase, nextTeam, seconds }: Match): void {
  const isScoredByPlayer = (phase === 'goal' || phase === 'finished') && nextTeam === OPPONENT;

  if (isScoredByPlayer && seconds < 1.2) {
    drawIcon(context, 'coin', FIELD_RIGHT - 18, Math.round(MIDDLE_Y - 4 - seconds * 20));
  }
}

export function drawTable(context: Context2D, match: Match, { colours, opponent }: TableLook): void {
  const fill = createFill(context);
  const figures = listFigures(match);

  if (opponent) {
    drawOpponent(context, opponent);
  }

  drawCase(fill);
  drawField(context, fill);
  drawBall(context, match);

  FOOSBALL_RODS.forEach(({ team, position, players }, i) => {
    const shift = Math.round((match.slides[i].position / getSlideRange(players)) * HANDLE_TRAVEL);
    drawRod(fill, Math.round(FIELD_LEFT + position * FIELD.width), team, shift);
  });

  for (const figure of figures) {
    drawFigure(fill, figure, match.teams[figure.team], colours[figure.team]);
  }

  // While it waits for the player, arrows show which team is theirs.
  if (match.phase === 'ready' || match.phase === 'finished') {
    const bounce = Math.floor(match.seconds * 3) % 2;

    for (const { team, x, y } of figures) {
      if (team === PLAYER) {
        drawArrow(fill, Math.round(FIELD_LEFT + x), Math.round(FIELD_TOP + y) - FIGURE.halfDepth - 2 - bounce);
      }
    }
  }

  drawScore(context, fill, match, colours);
  drawCoin(context, match);
}
