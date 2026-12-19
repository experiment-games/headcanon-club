import { FOOSBALL_RODS } from '../../furniture/foosballShape';
import {
  aimAt,
  type Ball,
  BALL_RADIUS,
  bounceOffWalls,
  canReach,
  type Figure,
  FIGURE,
  FIELD,
  findScorer,
  getKickVelocity,
  KICK_SECONDS,
  listFigures,
  type Match,
  rollBall,
  type TeamIndex,
} from './match';

// Finds out where the ball goes, by trying it on a copy of the match. Nobody moves in there after a kick.

/** The places next to the ball to try, in pixels. Further away, a foot hardly touches it. */
const LARGEST_OFFSET = 9;
const OFFSET_STEP = 1;

const STEP_SECONDS = 1 / 120;
const LONGEST_SECONDS = 1.5;

/** Space between the ball and the other team that is worth something. More than this is just as good. */
const ENOUGH_SPACE = 12;

/** How much a pixel that the rods still have to slide counts against a shot. */
const SLIDE_COST = 0.15;

export interface Shot {
  /** The height on the field to aim the rods at before the kick. */
  aimY: number;
  isGoal: boolean;
  /** How good it is, compared to other shots. */
  score: number;
}

/** The space between the ball and a figure. */
function getSpace(ball: Ball, figure: Figure): number {
  const distanceX = Math.max(0, Math.abs(ball.x - figure.x) - FIGURE.halfWidth);
  const distanceY = Math.max(0, Math.abs(ball.y - figure.y) - FIGURE.halfDepth);

  return Math.hypot(distanceX, distanceY) - BALL_RADIUS;
}

/** Follows the ball until it is in a goal, touches someone or takes too long. */
function followBall(match: Match, figures: Figure[], shooter: TeamIndex): Pick<Shot, 'isGoal' | 'score'> {
  const { ball } = match;
  const startX = ball.x;
  let space = ENOUGH_SPACE;

  for (let seconds = 0; seconds < LONGEST_SECONDS; seconds += STEP_SECONDS) {
    rollBall(match, STEP_SECONDS);

    for (const figure of figures) {
      const isOther = figure.team !== shooter;
      const figureSpace = getSpace(ball, figure);

      // The legs of the own team are in the air during the kick.
      if (figureSpace <= 0 && (isOther || seconds > KICK_SECONDS)) {
        return { isGoal: false, score: Math.abs(ball.x - startX) };
      }

      space = isOther ? Math.min(space, figureSpace) : space;
    }

    bounceOffWalls(ball);

    if (findScorer(match) === shooter) {
      return { isGoal: true, score: FIELD.width + space };
    }
  }

  return { isGoal: false, score: Math.abs(ball.x - startX) };
}

/** What happens if a team aims at a height, waits for its rods and then kicks. Null if that doesn't reach the ball. */
export function tryShot(match: Match, shooter: TeamIndex, aimY: number): Shot | null {
  const attempt: Match = {
    ...match,
    ball: { ...match.ball },
    slides: match.slides.map((slide) => ({ ...slide })),
  };
  aimAt(attempt, shooter, aimY);

  attempt.slides.forEach((slide, i) => {
    if (FOOSBALL_RODS[i].team === shooter) {
      Object.assign(slide, { position: slide.target, velocity: 0 });
    }
  });

  const team = match.teams[shooter];
  const figures = listFigures(attempt);
  const kicker = figures.find((figure) => figure.team === shooter && canReach(figure, team.direction, attempt.ball));

  if (!kicker) {
    return null;
  }

  Object.assign(attempt.ball, getKickVelocity(attempt.ball, kicker, team));
  const { isGoal, score } = followBall(attempt, figures, shooter);
  const slideDistance = Math.max(
    ...attempt.slides.map(({ position }, i) => Math.abs(position - match.slides[i].position)),
  );

  return { aimY, isGoal, score: score - slideDistance * SLIDE_COST };
}

/** The best way to kick the ball from where it is: past the other team into the goal, or else as far as possible. */
export function findBestShot(match: Match, shooter: TeamIndex): Shot | null {
  let best: Shot | null = null;

  for (let offset = -LARGEST_OFFSET; offset <= LARGEST_OFFSET; offset += OFFSET_STEP) {
    const shot = tryShot(match, shooter, match.ball.y + offset);

    if (shot && shot.score > (best?.score ?? -Infinity)) {
      best = shot;
    }
  }

  return best;
}

/** The height at which a ball that rolls to the goal of a team gets to its next rod. Otherwise, the height where it is. */
export function predictHeight(match: Match, defender: TeamIndex): number {
  const toGoal = -match.teams[defender].direction;
  const attempt: Match = { ...match, ball: { ...match.ball } };
  const { ball } = attempt;
  const getDistance = (x: number) => (x - ball.x) * toGoal;
  const rodDistances = FOOSBALL_RODS.filter(({ team }) => team === defender)
    .map(({ position }) => getDistance(position * FIELD.width))
    .filter((distance) => distance > 0);

  if (ball.velocityX * toGoal <= 0 || !rodDistances.length) {
    return ball.y;
  }

  const rodX = ball.x + Math.min(...rodDistances) * toGoal;

  for (let seconds = 0; seconds < LONGEST_SECONDS && getDistance(rodX) > 0; seconds += STEP_SECONDS) {
    rollBall(attempt, STEP_SECONDS);
    bounceOffWalls(ball);
  }

  return ball.y;
}
