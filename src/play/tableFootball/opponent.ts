import { aimAt, canReach, FIELD, kick, listFigures, type Match, OPPONENT } from './match';

/** Every goal of the opponent makes it easier, and every goal of the player takes that away again. */
export const MAXIMUM_EASE = 4;

interface Range {
  hard: number;
  easy: number;
}

/** In pixels per second. */
const SLIDE_SPEED: Range = { hard: 90, easy: 22 };
const KICK_SPEED: Range = { hard: 250, easy: 110 };

/** How long it takes to kick a ball that can be reached. */
const REACTION_SECONDS: Range = { hard: 0.28, easy: 0.9 };

/** How far it can be from the right place, in pixels. */
const AIM_ERROR: Range = { hard: 8, easy: 15 };

/** How often it looks where it should be. */
const LOOK_SECONDS = 0.3;

const opponent = { secondsUntilLook: 0, reachSeconds: 0 };

function pick({ hard, easy }: Range, ease: number): number {
  return hard + (easy - hard) * (ease / MAXIMUM_EASE);
}

/** Plays against the player: follows the ball, and kicks it a moment after it can. */
export function updateOpponent(match: Match, ease: number, seconds: number): void {
  const { ball, teams } = match;
  const team = teams[OPPONENT];
  team.slideSpeed = pick(SLIDE_SPEED, ease);
  team.kickSpeed = pick(KICK_SPEED, ease);

  if (match.phase !== 'playing') {
    aimAt(match, OPPONENT, FIELD.depth / 2);
    opponent.reachSeconds = 0;

    return;
  }

  opponent.secondsUntilLook -= seconds;

  if (opponent.secondsUntilLook <= 0) {
    const error = (Math.random() * 2 - 1) * pick(AIM_ERROR, ease);
    aimAt(match, OPPONENT, ball.y + error);
    opponent.secondsUntilLook = LOOK_SECONDS;
  }

  const isInReach = listFigures(match).some(
    (figure) => figure.team === OPPONENT && canReach(figure, team.direction, ball),
  );
  opponent.reachSeconds = isInReach ? opponent.reachSeconds + seconds : 0;

  if (opponent.reachSeconds > pick(REACTION_SECONDS, ease)) {
    kick(team);
    opponent.reachSeconds = 0;
  }
}
