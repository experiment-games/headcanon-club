import { AVATAR_SIZE, getAvatarSprites } from '../../avatar/avatarSprites';
import { STANDING_STILL } from '../../avatar/posture';
import { shadeColour, withAlpha } from '../../drawing/colour';
import { drawIcon, ICON_SIZE } from '../../drawing/icons';
import { fill } from '../../drawing/paint';
import { DANCE_COLOURS } from '../../drawing/palette';
import { fillEllipse } from '../../drawing/pixels';
import { createRandom } from '../../random';
import type { Context2D } from '../../types';
import { BORDER, drawArrow, drawFrame, INK, MARKER } from '../closeUpParts';
import { drawRods } from './drawRods';
import { drawGym } from './gymBackground';
import { FIELD, GOALS_TO_WIN, listFigures, type Match, OPPONENT, PLAYER } from './match';
import { drawCase } from './tableCase';
import { CASE, FIELD_LEFT, FIELD_TOP, PICTURE, type TableLook, VIEW } from './tableLook';

const LAMP_SIZE = 6;
const LAMP_DISTANCE = 9;
const LAMP_TOP = -CASE.back + 1;

const OPPONENT_FACING = 1;

/** Where the feet of the opponent are. The table hides them, and there is enough space for the highest hair. */
const OPPONENT_FEET = -3;

const BLINK_CYCLE_SECONDS = 3.7;
const BLINK_SECONDS = 0.13;

const ARROW_HEIGHT = 20;

const CONFETTI_SECONDS = 1.3;
const random = createRandom(19);

const CONFETTI = Array.from({ length: 60 }, (_value, i) => ({
  speedX: -30 - random() * 130,
  speedY: -95 + random() * 110,
  colour: DANCE_COLOURS[i % DANCE_COLOURS.length],
  isLong: random() < 0.5,
}));

function isAfterGoal({ phase }: Match): boolean {
  return phase === 'goal' || phase === 'finished';
}

/** The opponent stands behind the middle of the table, and looks the same as in the room. */
function drawOpponent(context: Context2D, { opponent, now }: TableLook): void {
  if (!opponent) {
    return;
  }

  const stance = { ...STANDING_STILL, isBlinking: now % BLINK_CYCLE_SECONDS < BLINK_SECONDS };
  const { canvas } = getAvatarSprites(opponent, OPPONENT_FACING, stance).body;
  context.drawImage(canvas, FIELD.width / 2 - AVATAR_SIZE.feetX, OPPONENT_FEET - AVATAR_SIZE.feetY);
}

/** A lamp for every goal that is needed to win, in the edge of the table above the own goal of each team. */
function drawScore(context: Context2D, match: Match, colours: TableLook['colours']): void {
  match.teams.forEach(({ goals, direction }, team) => {
    const firstX = team === PLAYER ? 2 : FIELD.width - 2 - LAMP_SIZE;

    for (let i = 0; i < GOALS_TO_WIN; i++) {
      const x = firstX + i * LAMP_DISTANCE * direction;
      const isNewest = i === goals - 1 && match.phase === 'goal' && match.nextTeam !== team;
      const isLit = i < goals && !(isNewest && Math.floor(match.seconds * 8) % 2);
      const colour = isLit ? shadeColour(colours[team], 0.15) : '#3d3557';

      if (isLit) {
        fillEllipse(context, x + LAMP_SIZE / 2, LAMP_TOP + LAMP_SIZE / 2, 8, 7, withAlpha(colours[team], 0.4));
      }

      fill(context, x - 1, LAMP_TOP, LAMP_SIZE + 2, LAMP_SIZE, INK);
      fill(context, x, LAMP_TOP - 1, LAMP_SIZE, LAMP_SIZE + 2, INK);
      fill(context, x, LAMP_TOP, LAMP_SIZE, LAMP_SIZE, colour);
      fill(context, x + 1, LAMP_TOP + 1, 2, 2, shadeColour(colour, isLit ? 0.75 : 0.25));
    }

    if (match.phase === 'finished' && goals === GOALS_TO_WIN) {
      const hop = Math.round(Math.abs(Math.sin(match.seconds * 5)) * 3);
      const middle = firstX + LAMP_DISTANCE * direction + LAMP_SIZE / 2;
      drawIcon(context, 'star', Math.round(middle - ICON_SIZE / 2), LAMP_TOP - ICON_SIZE - 4 - hop);
    }
  });
}

/** Celebrates a goal of the player, at the goal where the ball went in. */
function drawCelebration(context: Context2D, match: Match): void {
  const { nextTeam, seconds } = match;

  if (!isAfterGoal(match) || nextTeam !== OPPONENT || seconds > CONFETTI_SECONDS) {
    return;
  }

  for (const { speedX, speedY, colour, isLong } of CONFETTI) {
    const x = FIELD.width - 2 + speedX * seconds * (1 - seconds * 0.3);
    const y = FIELD.depth / 2 + speedY * seconds + 60 * seconds ** 2;
    const isTurned = Math.floor(seconds * 9 + speedX) % 2 === 0;
    fill(context, x, y, isLong && isTurned ? 4 : 2, isLong && !isTurned ? 4 : 2, colour);
  }

  const top = Math.round(FIELD.depth / 2 - 8 - seconds * 20);
  fillEllipse(context, FIELD.width - 20, top + 4, 9, 9, withAlpha(MARKER, 0.3));
  drawIcon(context, 'coin', FIELD.width - 24, top);
}

/** While it waits for the player, arrows show which team is theirs. */
function drawArrows(context: Context2D, match: Match): void {
  if (match.phase !== 'ready' && match.phase !== 'finished') {
    return;
  }

  const bounce = Math.floor(match.seconds * 3) % 2;

  for (const { team, x, y } of listFigures(match)) {
    if (team === PLAYER) {
      drawArrow(context, { x: Math.round(x), y: Math.round(y) - ARROW_HEIGHT - bounce });
    }
  }
}

/** Draws the table from a bit above, with the opponent behind it. */
export function drawTable(context: Context2D, match: Match, look: TableLook): void {
  drawFrame(context, PICTURE);
  context.save();
  context.beginPath();
  context.rect(BORDER, BORDER, VIEW.width, VIEW.height);
  context.clip();
  context.translate(FIELD_LEFT, FIELD_TOP);
  drawGym(context, look);
  drawOpponent(context, look);
  drawCase(context);
  drawScore(context, match, look.colours);
  drawRods(context, match, look.colours);
  drawArrows(context, match);
  drawCelebration(context, match);
  context.restore();
}
