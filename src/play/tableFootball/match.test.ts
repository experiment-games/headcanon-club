import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createRandom } from '../../random';
import { getEase, LEVEL_NAMES, MINIMUM_EASE } from '../level';
import {
  aimAt,
  canReach,
  createMatch,
  FIELD,
  GOALS_TO_WIN,
  kick,
  listFigures,
  type Match,
  OPPONENT,
  PLAYER,
  press,
  type TeamIndex,
  updateMatch,
} from './match';
import { updateOpponent } from './opponent';
import { findBestShot } from './shot';

const FRAME_SECONDS = 1 / 60;

function runFor(match: Match, seconds: number, onFrame = () => {}): void {
  for (let time = 0; time < seconds; time += FRAME_SECONDS) {
    onFrame();
    updateMatch(match, FRAME_SECONDS);
  }
}

function startMatch(): Match {
  const match = createMatch();
  press(match);

  return match;
}

function isInReach(match: Match, team: TeamIndex): boolean {
  return listFigures(match).some(
    (figure) => figure.team === team && canReach(figure, match.teams[team].direction, match.ball),
  );
}

/** Puts the ball right in front of the goal that a team shoots at. */
function shootAtGoal(match: Match, team: TeamIndex): void {
  const { direction } = match.teams[team];
  const x = team === PLAYER ? FIELD.width - 5 : 5;
  Object.assign(match.ball, { x, y: FIELD.depth / 2, velocityX: direction * 200, velocityY: 0 });
}

beforeEach(() => {
  vi.spyOn(Math, 'random').mockImplementation(createRandom(1));
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('a match', () => {
  it('waits for the player before the first ball', () => {
    const match = createMatch();
    const ball = { ...match.ball };
    runFor(match, 60);
    expect(match.ball).toEqual(ball);

    press(match);
    runFor(match, 0.2);
    expect(match.ball.x).not.toBe(ball.x);
  });

  it.each([PLAYER, OPPONENT] as const)('is won by team %i with enough goals, and can be played again', (team) => {
    const match = startMatch();

    for (let i = 1; i <= GOALS_TO_WIN; i++) {
      shootAtGoal(match, team);
      expect(updateMatch(match, 0.1)).toBe(team);
      expect(match.teams[team].goals).toBe(i);
      runFor(match, 2);
    }

    runFor(match, 60);
    expect(match.phase).toBe('finished');

    press(match);
    expect(match.phase).toBe('playing');
    expect(match.teams.map(({ goals }) => goals)).toEqual([0, 0]);
  });

  it('gives the next ball to the team that did not score', () => {
    const match = startMatch();
    shootAtGoal(match, PLAYER);
    updateMatch(match, 0.1);

    expect(match.nextTeam).toBe(OPPONENT);
  });
});

describe('the rods', () => {
  it('bring a figure close to every height that a player points at', () => {
    const match = createMatch();

    for (let y = 5; y < FIELD.depth; y += 3) {
      aimAt(match, PLAYER, y);
      runFor(match, 1);
      const figures = listFigures(match).filter(({ team }) => team === PLAYER);

      for (const rodX of new Set(figures.map(({ x }) => x))) {
        const distances = figures.filter(({ x }) => x === rodX).map((figure) => Math.abs(figure.y - y));

        expect(Math.min(...distances)).toBeLessThanOrEqual(8);
      }
    }
  });

  it('stay where they are for the other team', () => {
    const match = createMatch();
    aimAt(match, PLAYER, 0);
    runFor(match, 1);

    expect(listFigures(match).filter(({ team }) => team === OPPONENT)).toEqual(
      listFigures(createMatch()).filter(({ team }) => team === OPPONENT),
    );
  });
});

describe('the ball', () => {
  it.each([PLAYER, OPPONENT] as const)('goes forward when team %i kicks it', (team) => {
    const match = startMatch();
    const { direction } = match.teams[team];
    const figure = listFigures(match).find((other) => other.team === team)!;
    Object.assign(match.ball, { x: figure.x + direction * 8, y: figure.y, velocityX: 0, velocityY: 0 });
    kick(match.teams[team]);
    updateMatch(match, 0.05);

    expect(match.ball.velocityX * direction).toBeGreaterThan(100);
  });

  it('does not move for a kick that does not reach it', () => {
    const match = startMatch();
    Object.assign(match.ball, { x: FIELD.width / 2, y: 50, velocityX: 0, velocityY: 0 });
    kick(match.teams[PLAYER]);
    updateMatch(match, 0.05);

    expect(Math.abs(match.ball.velocityX)).toBeLessThan(60);
  });

  it('always ends up where one of the teams can kick it', () => {
    for (let x = 5; x < FIELD.width; x += 10) {
      for (let y = 5; y < FIELD.depth; y += 10) {
        const match = startMatch();
        Object.assign(match.ball, { x, y, velocityX: 0, velocityY: 0 });

        runFor(match, 8, () => {
          aimAt(match, PLAYER, match.ball.y);
          aimAt(match, OPPONENT, match.ball.y);
        });

        expect(isInReach(match, PLAYER) || isInReach(match, OPPONENT)).toBe(true);
      }
    }
  });

  it('stays on the table', () => {
    const match = startMatch();

    runFor(match, 300, () => {
      press(match);
      kick(match.teams[OPPONENT]);
      aimAt(match, PLAYER, Math.random() * FIELD.depth);
      aimAt(match, OPPONENT, Math.random() * FIELD.depth);

      expect(Math.abs(match.ball.x - FIELD.width / 2)).toBeLessThan(FIELD.width / 2 + 10);
      expect(Math.abs(match.ball.y - FIELD.depth / 2)).toBeLessThan(FIELD.depth / 2);
    });
  });
});

describe('the opponent', () => {
  /** Plays for a while with someone who points at the ball and kicks it. Returns the goals of both teams. */
  function play(ease: number): [player: number, opponent: number] {
    const match = startMatch();
    const goals: [number, number] = [0, 0];
    let secondsUntilLook = 0;

    for (let time = 0; time < 900; time += FRAME_SECONDS) {
      secondsUntilLook -= FRAME_SECONDS;

      if (secondsUntilLook <= 0) {
        secondsUntilLook = 0.3;
        aimAt(match, PLAYER, match.ball.y + (Math.random() - 0.5) * 20);

        if (match.phase === 'finished' || isInReach(match, PLAYER)) {
          press(match);
        }
      }

      updateOpponent(match, ease, FRAME_SECONDS);
      const scorer = updateMatch(match, FRAME_SECONDS);

      if (scorer !== null) {
        goals[scorer]++;
      }
    }

    return goals;
  }

  it('can score, but can also be beaten at its best', () => {
    const [playerGoals, opponentGoals] = play(MINIMUM_EASE);

    expect(playerGoals).toBeGreaterThan(10);
    expect(opponentGoals).toBeGreaterThan(10);
  });

  it('is easier to beat at an easier level, and with help', () => {
    const getShare = ([playerGoals, opponentGoals]: [number, number]) => playerGoals / (playerGoals + opponentGoals);
    const [easy, medium, hard, veryHard] = LEVEL_NAMES.map((level) => getShare(play(getEase(level, false))));
    const hardWithHelp = getShare(play(getEase('hard', true)));

    expect(easy).toBeGreaterThan(medium);
    expect(medium).toBeGreaterThan(hard);
    expect(hard).toBeGreaterThan(veryHard);
    expect(hardWithHelp).toBeGreaterThan(hard);
  });

  describe('at its best', () => {
    /** Puts the ball in front of the front rod of the opponent, with the rods of the player at a height. */
    function giveBall(ballY: number, playerY: number): Match {
      const match = createMatch();
      // As in the game, the opponent gets ready before the first ball, and forgets what happened in another match.
      updateOpponent(match, MINIMUM_EASE, FRAME_SECONDS);
      press(match);
      aimAt(match, PLAYER, playerY);
      runFor(match, 1);
      const frontX = Math.min(...listFigures(match).flatMap(({ team, x }) => (team === OPPONENT ? [x] : [])));
      Object.assign(match.ball, { x: frontX - 8, y: ballY, velocityX: 0, velocityY: 0 });

      return match;
    }

    /** Lets it play until the ball has been kicked and is in a goal, or is still not after a while. */
    function scoresWithFirstKick(match: Match): boolean {
      let kickCount = 0;
      let hasScored = false;

      for (let time = 0; time < 3 && !hasScored; time += FRAME_SECONDS) {
        updateOpponent(match, MINIMUM_EASE, FRAME_SECONDS);
        kickCount += match.teams[OPPONENT].kickSeconds === 0 ? 1 : 0;
        hasScored = updateMatch(match, FRAME_SECONDS) === OPPONENT;
      }

      return hasScored && kickCount === 1;
    }

    // In the middle is a keeper who stands still, and at both sides the goal is open.
    it.each([0, FIELD.depth / 2, FIELD.depth])('always scores if there is a way past a keeper at %i', (playerY) => {
      let shotCount = 0;

      for (let ballY = 5; ballY < FIELD.depth - 4; ballY++) {
        const match = giveBall(ballY, playerY);

        if (findBestShot(match, OPPONENT)?.isGoal) {
          shotCount++;
          expect(scoresWithFirstKick(match), `ball at ${ballY}`).toBe(true);
        }
      }

      expect(shotCount).toBeGreaterThan(60);
    });

    it('finds a way into an open goal from everywhere but the sides of the field', () => {
      for (let ballY = 12; ballY < FIELD.depth - 11; ballY++) {
        // Nobody can aim a ball that is right between two figures.
        if (Math.abs(ballY - FIELD.depth / 2) > 1) {
          expect(findBestShot(giveBall(ballY, 0), OPPONENT)?.isGoal, `ball at ${ballY}`).toBe(true);
        }
      }
    });
  });

  it('does not score against someone who is away while the ball is theirs', () => {
    const match = startMatch();
    runFor(match, 300, () => updateOpponent(match, 0, FRAME_SECONDS));

    expect(match.teams[OPPONENT].goals).toBe(0);
  });
});
