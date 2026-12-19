import { FOOSBALL_RODS } from '../../furniture/foosballShape';
import { playBlip } from '../../sound';
import type { Point } from '../../types';

// The rules of table football: a ball, and two teams that each slide and turn all of their rods at once. Everything is
// in pixels of the close-up. The player has the goal on the left, and the opponent the one on the right.

export const PLAYER = 0;
export const OPPONENT = 1;

export type TeamIndex = typeof PLAYER | typeof OPPONENT;

export const FIELD = { width: 220, depth: 104 };
export const GOAL_DEPTH = 54;
export const GOALS_TO_WIN = 3;

export const BALL_RADIUS = 4;

/** Half the size of a football player on a rod. */
export const FIGURE = { halfWidth: 3, halfDepth: 6 };

/** How far the outermost figures of a rod stay from the edge of the field. */
const EDGE_SPACE = 7;

/** How long the legs swing after a kick, and the first part of that in which they can hit the ball. */
export const KICK_SECONDS = 0.28;
const HIT_SECONDS = 0.12;
const PLAYER_KICK_SPEED = 250;

/** How much a ball at the side of a foot goes sideways, and how much of the speed of a sliding rod it takes over. */
const SIDE_SPEED = 130;
const SLIDE_INFLUENCE = 0.2;

/** Which balls a kick reaches, from the middle of a figure. A ball that is a bit behind it is taken along. */
const REACH = { behind: 10, ahead: 13, sideways: FIGURE.halfDepth + BALL_RADIUS };

/** The part of its speed that a ball keeps every second, and after it bounces. */
const ROLL_FACTOR = 0.72;
const WALL_BOUNCE = 0.5;
const FIGURE_BOUNCE = 0.2;

/**
 * A ball that is slower than this rolls to the nearest rod and waits there, as if the field is a bit hollow. Otherwise it
 * could stop where nobody can reach it.
 */
const SLOW_SPEED = 48;
const FRONT_DISTANCE = 8;

const KICK_OFF_SPEED = 60;

/** The pause after a goal, and the least time that a result is shown. */
const GOAL_SECONDS = 1.3;
const RESULT_SECONDS = 0.8;

/** Short enough for a fast ball not to skip a figure. */
const STEP_SECONDS = 1 / 120;

export interface Ball extends Point {
  velocityX: number;
  velocityY: number;
}

/** How far a rod is pushed or pulled, in pixels, and where it is going. */
export interface RodSlide {
  position: number;
  target: number;
  velocity: number;
}

export interface Team {
  /** 1 for a team that plays to the right, and -1 for one that plays to the left. */
  direction: 1 | -1;
  /** How fast its rods slide, and how fast the ball is after a kick, in pixels per second. */
  slideSpeed: number;
  kickSpeed: number;
  /** Since the last kick. */
  kickSeconds: number;
  /** Whether that kick has hit the ball already. */
  hasHit: boolean;
  goals: number;
}

export interface Match {
  /** It waits for the player before the first ball and after the last one. */
  phase: 'ready' | 'playing' | 'goal' | 'finished';
  /** Since the phase started. */
  seconds: number;
  ball: Ball;
  teams: [player: Team, opponent: Team];
  /** In the order of FOOSBALL_RODS. */
  slides: RodSlide[];
  /** Who gets the next ball. */
  nextTeam: TeamIndex;
}

/** A football player on a rod, with its position on the field. */
export interface Figure extends Point {
  team: TeamIndex;
  /** How fast it slides along with its rod, in pixels per second. */
  velocityY: number;
}

const PLAYER_SLIDE_SPEED = 340;

/** How far from the right height a figure can be before another one on its rod takes over. */
const TAKE_OVER_DISTANCE = 8;

function createTeam(direction: 1 | -1): Team {
  return {
    direction,
    slideSpeed: PLAYER_SLIDE_SPEED,
    kickSpeed: PLAYER_KICK_SPEED,
    kickSeconds: Infinity,
    hasHit: false,
    goals: 0,
  };
}

function createBall(): Ball {
  return { x: FIELD.width / 2, y: FIELD.depth / 2, velocityX: 0, velocityY: 0 };
}

export function createMatch(): Match {
  return {
    phase: 'ready',
    seconds: 0,
    ball: createBall(),
    teams: [createTeam(1), createTeam(-1)],
    slides: FOOSBALL_RODS.map(() => ({ position: 0, target: 0, velocity: 0 })),
    nextTeam: PLAYER,
  };
}

function enterPhase(match: Match, phase: Match['phase']): void {
  Object.assign(match, { phase, seconds: 0 });
}

/** How far the figures on a rod can go to each side. */
export function getSlideRange(players: number[]): number {
  return Math.min(...players) * FIELD.depth - EDGE_SPACE;
}

export function listFigures({ slides }: Match): Figure[] {
  return FOOSBALL_RODS.flatMap(({ team, position, players }, i) =>
    players.map((place) => ({
      team,
      x: position * FIELD.width,
      y: place * FIELD.depth + slides[i].position,
      velocityY: slides[i].velocity,
    })),
  );
}

/** How far a rod has to slide to get one of its figures to a height on the field, and how far off that still is. */
function getReachableSlide(place: number, range: number, y: number): { slide: number; error: number } {
  const neededSlide = y - place * FIELD.depth;
  const slide = Math.max(-range, Math.min(range, neededSlide));

  return { slide, error: Math.abs(neededSlide - slide) };
}

/** Slides every rod of a team until one of its figures is at this height. The nearest one goes, if it gets close enough. */
export function aimAt(match: Match, aimingTeam: TeamIndex, y: number): void {
  FOOSBALL_RODS.forEach(({ team, players }, i) => {
    if (team !== aimingTeam) {
      return;
    }

    const rod = match.slides[i];
    const options = players.map((place) => getReachableSlide(place, getSlideRange(players), y));
    const [nearest] = options.toSorted(
      (first, second) => Math.abs(first.slide - rod.position) - Math.abs(second.slide - rod.position),
    );
    const [best] = options.toSorted((first, second) => first.error - second.error);
    rod.target = (nearest.error < TAKE_OVER_DISTANCE ? nearest : best).slide;
  });
}

/** Rolls a ball from the middle to one of the teams. */
function kickOff(match: Match): void {
  enterPhase(match, 'playing');
  match.ball = {
    ...createBall(),
    velocityX: match.teams[match.nextTeam].direction * KICK_OFF_SPEED,
    velocityY: (Math.random() - 0.5) * KICK_OFF_SPEED * 2,
  };
  playBlip(587, 0.08);
}

export function canReach(figure: Figure, direction: number, ball: Ball): boolean {
  const ahead = (ball.x - figure.x) * direction;

  return ahead > -REACH.behind && ahead < REACH.ahead && Math.abs(ball.y - figure.y) < REACH.sideways;
}

/** Swings the legs of all figures of a team, unless they still do. */
export function kick(team: Team): void {
  if (team.kickSeconds >= KICK_SECONDS) {
    team.kickSeconds = 0;
    team.hasHit = false;
  }
}

/** What a click does: start, play again, or kick. */
/** Whether the player decides when the next match begins. */
export function isWaiting({ phase, seconds }: Match): boolean {
  return phase === 'ready' || (phase === 'finished' && seconds > RESULT_SECONDS);
}

export function press(match: Match): void {
  if (match.phase === 'ready') {
    kickOff(match);
  } else if (isWaiting(match)) {
    match.teams.forEach((team) => {
      team.goals = 0;
    });
    kickOff(match);
  } else {
    kick(match.teams[PLAYER]);
  }
}

function moveRod(rod: RodSlide, speed: number, seconds: number): void {
  const largestChange = speed * seconds;
  const change = Math.max(-largestChange, Math.min(largestChange, rod.target - rod.position));
  rod.position += change;
  rod.velocity = change / seconds;
}

function moveTeams({ teams, slides }: Match, seconds: number): void {
  FOOSBALL_RODS.forEach(({ team }, i) => moveRod(slides[i], teams[team].slideSpeed, seconds));

  for (const team of teams) {
    team.kickSeconds += seconds;
  }
}

/** The place in front of the nearest rod, where its figures can kick a ball. */
function findNearestFront({ teams, ball }: Match): number {
  const fronts = FOOSBALL_RODS.map(
    ({ team, position }) => position * FIELD.width + teams[team].direction * FRONT_DISTANCE,
  );

  return fronts.reduce((nearest, x) => (Math.abs(x - ball.x) < Math.abs(nearest - ball.x) ? x : nearest));
}

export function rollBall(match: Match, seconds: number): void {
  const { ball } = match;
  const slowing = ROLL_FACTOR ** seconds;
  ball.velocityX *= slowing;
  ball.velocityY *= slowing;

  if (Math.hypot(ball.velocityX, ball.velocityY) < SLOW_SPEED) {
    const distance = findNearestFront(match) - ball.x;
    ball.velocityX = Math.max(-SLOW_SPEED, Math.min(SLOW_SPEED, distance * 4)) * 0.9;
    ball.velocityY *= 0.1 ** seconds;
  }

  ball.x += ball.velocityX * seconds;
  ball.y += ball.velocityY * seconds;
}

function isInGoalMouth({ y }: Point): boolean {
  return Math.abs(y - FIELD.depth / 2) < GOAL_DEPTH / 2;
}

export function bounceOffWalls(ball: Ball): void {
  const isAtSide = ball.y < BALL_RADIUS || ball.y > FIELD.depth - BALL_RADIUS;
  const isAtEnd = ball.x < BALL_RADIUS || ball.x > FIELD.width - BALL_RADIUS;

  if (isAtSide) {
    ball.y = Math.max(BALL_RADIUS, Math.min(FIELD.depth - BALL_RADIUS, ball.y));
    ball.velocityY *= -WALL_BOUNCE;
  }

  if (isAtEnd && !isInGoalMouth(ball)) {
    ball.x = Math.max(BALL_RADIUS, Math.min(FIELD.width - BALL_RADIUS, ball.x));
    ball.velocityX *= -WALL_BOUNCE;
  }
}

/** How fast the ball goes after a kick. It goes sideways if the figure isn't right behind it. */
export function getKickVelocity(ball: Ball, figure: Figure, team: Team): Pick<Ball, 'velocityX' | 'velocityY'> {
  const side = (ball.y - figure.y) / REACH.sideways;

  return {
    velocityX: team.direction * team.kickSpeed,
    velocityY: side * SIDE_SPEED + figure.velocityY * SLIDE_INFLUENCE,
  };
}

function hitBall(ball: Ball, figure: Figure, team: Team): void {
  Object.assign(ball, getKickVelocity(ball, figure, team));
  team.hasHit = true;
  playBlip(392, 0.05);
}

/** Lets the ball bounce off a figure that stands in its way. */
function bounceOffFigure(ball: Ball, figure: Figure): void {
  const nearestX = Math.max(figure.x - FIGURE.halfWidth, Math.min(figure.x + FIGURE.halfWidth, ball.x));
  const nearestY = Math.max(figure.y - FIGURE.halfDepth, Math.min(figure.y + FIGURE.halfDepth, ball.y));
  const distance = Math.hypot(ball.x - nearestX, ball.y - nearestY);

  if (distance >= BALL_RADIUS) {
    return;
  }

  // A figure that slides over a ball has it in its middle, and pushes it to the nearest end of the field.
  const normalX = distance ? (ball.x - nearestX) / distance : Math.sign(ball.x - figure.x) || 1;
  const normalY = distance ? (ball.y - nearestY) / distance : 0;
  const speed = ball.velocityX * normalX + ball.velocityY * normalY;
  ball.x = (distance ? nearestX : figure.x + normalX * FIGURE.halfWidth) + normalX * BALL_RADIUS;
  ball.y = nearestY + normalY * BALL_RADIUS;

  if (speed < 0) {
    ball.velocityX -= (1 + FIGURE_BOUNCE) * speed * normalX;
    ball.velocityY -= (1 + FIGURE_BOUNCE) * speed * normalY;

    if (speed < -SLOW_SPEED) {
      playBlip(294, 0.03, 0.04);
    }
  }
}

/** Figures whose legs are in the air let the ball through, and the others are in its way. */
function touchBall(match: Match, figure: Figure): void {
  const { ball } = match;
  const team = match.teams[figure.team];

  if (team.kickSeconds >= KICK_SECONDS) {
    bounceOffFigure(ball, figure);
  } else if (team.kickSeconds < HIT_SECONDS && !team.hasHit && canReach(figure, team.direction, ball)) {
    hitBall(ball, figure, team);
  }
}

/** The team that the ball just scored for. */
export function findScorer({ ball }: Match): TeamIndex | null {
  if (ball.x < -BALL_RADIUS) {
    return OPPONENT;
  }

  return ball.x > FIELD.width + BALL_RADIUS ? PLAYER : null;
}

function countGoal(match: Match, scorer: TeamIndex): void {
  const team = match.teams[scorer];
  team.goals++;
  match.nextTeam = scorer === PLAYER ? OPPONENT : PLAYER;
  enterPhase(match, team.goals === GOALS_TO_WIN ? 'finished' : 'goal');
}

function updateStep(match: Match, seconds: number): TeamIndex | null {
  match.seconds += seconds;
  moveTeams(match, seconds);

  if (match.phase === 'goal' && match.seconds > GOAL_SECONDS) {
    kickOff(match);
  }

  if (match.phase !== 'playing') {
    return null;
  }

  rollBall(match, seconds);
  listFigures(match).forEach((figure) => touchBall(match, figure));
  bounceOffWalls(match.ball);
  const scorer = findScorer(match);

  if (scorer !== null) {
    countGoal(match, scorer);
  }

  return scorer;
}

/** Moves a match forward in time. Returns who scored, if anyone did. */
export function updateMatch(match: Match, seconds: number): TeamIndex | null {
  const stepCount = Math.ceil(seconds / STEP_SECONDS);
  let scorer: TeamIndex | null = null;

  for (let i = 0; i < stepCount; i++) {
    scorer = updateStep(match, seconds / stepCount) ?? scorer;
  }

  return scorer;
}
