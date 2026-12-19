import { beforeEach, describe, expect, it } from 'vitest';
import { CATALOGUE } from '../furniture/catalogue';
import { createAnimation, getLift, getShownFacing, turnTowards } from './animation';
import { player, sitOn, updateCharacter, walkTo, wave } from './characters';
import { addFurniture, rebuildTileMaps } from './room';
import { clock, room } from './state';

const FRAME_SECONDS = 1 / 60;

/** Runs the game until the player has nowhere to go, and returns what was measured in every frame. */
function measureWhileWalking(measure: () => number): number[] {
  const values = [measure()];

  for (let i = 0; i < 1000 && (player.path.length || player.nextTile || player.goal); i++) {
    updateCharacter(player, FRAME_SECONDS);
    values.push(measure());
  }

  return values;
}

beforeEach(() => {
  room.furniture = [];
  rebuildTileMaps();
  Object.assign(player, {
    x: 4,
    y: 5,
    facing: 0,
    nextTile: null,
    stepProgress: 0,
    path: [],
    goal: null,
    seat: null,
    gesture: null,
    animationTime: 0,
    animation: createAnimation(0),
  });
});

describe('turning', () => {
  it('takes the shortest way around', () => {
    expect(turnTowards(7, 1, 1)).toBe(0);
    expect(turnTowards(1, 7, 1)).toBe(0);
    expect(turnTowards(2, 5, 1)).toBe(3);
  });

  it('stops at the facing that it turns towards', () => {
    expect(turnTowards(2, 3, 5)).toBe(3);
    expect(turnTowards(6, 6, 1)).toBe(6);
  });

  it('goes through every facing in between', () => {
    walkTo(player, 1, 5);
    const facings = new Set(measureWhileWalking(() => getShownFacing(player)));

    expect(facings.size).toBe(5);
    expect(getShownFacing(player)).toBe(player.facing);
  });
});

describe('poses', () => {
  it('start while walking, and end after it', () => {
    walkTo(player, 7, 5);
    measureWhileWalking(() => 0);
    expect(player.animation).toMatchObject({ pose: 'walk' });
    expect(player.animation.blend).toBeGreaterThan(0);

    updateCharacter(player, 0.5);
    expect(player.animation.blend).toBe(0);
  });

  it('lower the arm after a wave', () => {
    wave(player);
    updateCharacter(player, 0.5);
    expect(player.animation).toMatchObject({ pose: 'wave', blend: 1 });

    clock.now += 10;
    updateCharacter(player, 0.1);
    expect(player.animation.blend).toBeGreaterThan(0);
    expect(player.animation.blend).toBeLessThan(1);
  });
});

describe('sitting down', () => {
  it('ends at the height of the seat, facing the same way', () => {
    sitOn(player, addFurniture('sofa', 6, 5, 2));
    measureWhileWalking(() => 0);
    expect(getShownFacing(player)).toBe(4);

    updateCharacter(player, 0.5);
    expect(getLift(player)).toBe(CATALOGUE.sofa.seatHeight);
  });

  it('brings the player back to the floor when getting up', () => {
    sitOn(player, addFurniture('stool', 6, 5));
    measureWhileWalking(() => 0);
    walkTo(player, 8, 5);
    measureWhileWalking(() => 0);

    expect(player.animation.isSeated).toBe(false);
    expect(getLift(player)).toBe(0);
  });
});
