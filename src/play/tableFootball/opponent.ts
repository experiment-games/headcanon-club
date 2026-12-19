import { type EaseRange, pickByEase } from '../level';
import { aimAt, canReach, FIELD, kick, listFigures, type Match, OPPONENT } from './match';

/** In pixels per second. */
const SLIDE_SPEED: EaseRange = { hard: 90, easy: 22 };
const KICK_SPEED: EaseRange = { hard: 250, easy: 110 };

/** How long it takes to kick a ball that can be reached. */
const REACTION_SECONDS: EaseRange = { hard: 0.28, easy: 0.9 };

/** How far it can be from the right place, in pixels. */
const AIM_ERROR: EaseRange = { hard: 8, easy: 15 };

/** How often it looks where it should be. */
const LOOK_SECONDS = 0.3;

const opponent = { secondsUntilLook: 0, reachSeconds: 0 };

/** Plays against the player: follows the ball, and kicks it a moment after it can. */
export function updateOpponent(match: Match, ease: number, seconds: number): void {
  const { ball, teams } = match;
  const team = teams[OPPONENT];
  team.slideSpeed = pickByEase(SLIDE_SPEED, ease);
  team.kickSpeed = pickByEase(KICK_SPEED, ease);

  if (match.phase !== 'playing') {
    aimAt(match, OPPONENT, FIELD.depth / 2);
    opponent.reachSeconds = 0;

    return;
  }

  opponent.secondsUntilLook -= seconds;

  if (opponent.secondsUntilLook <= 0) {
    const error = (Math.random() * 2 - 1) * pickByEase(AIM_ERROR, ease);
    aimAt(match, OPPONENT, ball.y + error);
    opponent.secondsUntilLook = LOOK_SECONDS;
  }

  const isInReach = listFigures(match).some(
    (figure) => figure.team === OPPONENT && canReach(figure, team.direction, ball),
  );
  opponent.reachSeconds = isInReach ? opponent.reachSeconds + seconds : 0;

  if (opponent.reachSeconds > pickByEase(REACTION_SECONDS, ease)) {
    kick(team);
    opponent.reachSeconds = 0;
  }
}
