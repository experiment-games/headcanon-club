import { FOOSBALL_RODS } from '../../furniture/foosballShape';
import { type EaseRange, pickByEase } from '../level';
import { aimAt, canReach, FIELD, kick, listFigures, type Match, OPPONENT } from './match';
import { findBestShot, predictHeight, type Shot, tryShot } from './shot';

/** In pixels per second. It never kicks harder than the player. */
const SLIDE_SPEED: EaseRange = { veryHard: 200, hard: 170, medium: 64, easy: 22 };
const KICK_SPEED: EaseRange = { veryHard: 250, hard: 250, medium: 200, easy: 110 };

/** How long it takes to kick a ball that can be reached. */
const REACTION_SECONDS: EaseRange = { veryHard: 0.17, hard: 0.2, medium: 0.5, easy: 0.9 };

/** How far it can be from the right place when it follows the ball, in pixels. */
const AIM_ERROR: EaseRange = { veryHard: 4, hard: 5, medium: 11, easy: 15 };

/** How often it looks where it should be. Much faster than a person could, and nobody gets a ball past it any more. */
const LOOK_SECONDS: EaseRange = { veryHard: 0.14, hard: 0.15, medium: 0.3, easy: 0.3 };

/**
 * The chance that it thinks ahead for the next kick: it goes where the ball is heading, and looks for a way past the
 * player. Otherwise it only follows the ball and kicks it forward.
 */
const CARE_CHANCE: EaseRange = { veryHard: 1, hard: 1, medium: 0, easy: 0 };

/** How long it waits for a way into the goal, before it kicks the ball as far as it can. */
const PATIENCE_SECONDS = 0.6;

/** A ball that is faster than this, in pixels per second, has to be stopped before it can be aimed. */
const CALM_SPEED = 60;

/** How close the rods have to be to the right place for a shot, in pixels. A rod that still slides would bend the ball. */
const SHOT_PRECISION = 0.01;

const opponent = {
  secondsUntilLook: 0,
  /** How long the ball has been in reach. */
  reachSeconds: 0,
  isCareful: false,
  /** The shot that it gets its rods ready for. */
  shot: null as Shot | null,
};

function startOver(ease: number): void {
  Object.assign(opponent, {
    reachSeconds: 0,
    isCareful: Math.random() < pickByEase(CARE_CHANCE, ease),
    shot: null,
  });
}

/** Moves the rods to where they are needed: in place for a good shot, or else at the height of the ball. */
function look(match: Match, ease: number): void {
  const { ball } = match;
  const isCalm = Math.hypot(ball.velocityX, ball.velocityY) < CALM_SPEED;
  const error = (Math.random() * 2 - 1) * pickByEase(AIM_ERROR, ease);
  opponent.shot = opponent.isCareful && isCalm ? findBestShot(match, OPPONENT) : null;
  opponent.secondsUntilLook = pickByEase(LOOK_SECONDS, ease);
  const height = opponent.isCareful ? predictHeight(match, OPPONENT) : ball.y;
  aimAt(match, OPPONENT, opponent.shot?.aimY ?? height + error);
}

function areRodsInPlace({ slides }: Match): boolean {
  return slides.every(
    ({ position, target }, i) => FOOSBALL_RODS[i].team !== OPPONENT || Math.abs(position - target) < SHOT_PRECISION,
  );
}

/** Whether this is the moment to kick. The player may have moved since the last look, so a shot is tried once more. */
function isReadyToKick(match: Match, ease: number): boolean {
  if (opponent.reachSeconds <= pickByEase(REACTION_SECONDS, ease)) {
    return false;
  }

  if (!opponent.isCareful || opponent.reachSeconds > PATIENCE_SECONDS) {
    return true;
  }

  return (
    opponent.shot !== null && areRodsInPlace(match) && tryShot(match, OPPONENT, opponent.shot.aimY)?.isGoal === true
  );
}

/** Plays against the player: follows the ball, and kicks it a moment after it can. */
export function updateOpponent(match: Match, ease: number, seconds: number): void {
  const { ball, teams } = match;
  const team = teams[OPPONENT];
  team.slideSpeed = pickByEase(SLIDE_SPEED, ease);
  team.kickSpeed = pickByEase(KICK_SPEED, ease);

  if (match.phase !== 'playing') {
    aimAt(match, OPPONENT, FIELD.depth / 2);
    startOver(ease);

    return;
  }

  opponent.secondsUntilLook -= seconds;

  if (opponent.secondsUntilLook <= 0) {
    look(match, ease);
  }

  const isInReach = listFigures(match).some(
    (figure) => figure.team === OPPONENT && canReach(figure, team.direction, ball),
  );
  opponent.reachSeconds = isInReach ? opponent.reachSeconds + seconds : 0;

  if (isReadyToKick(match, ease)) {
    kick(team);
    startOver(ease);
  }
}
