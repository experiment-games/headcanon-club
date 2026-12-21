import { beforeEach, describe, expect, it } from 'vitest';
import { getCoins, restoreWallet } from '../../unlocks';
import { furnishPublicRooms } from '../../world/publicRooms';
import { goToRoom } from '../../world/rooms';
import { grounds, inventorsYard } from '../../world/state';
import { LEVEL_NAMES } from '../level';
import { play, restorePlay } from '../playState';
import { startActivity, stopActivity } from '../runActivity';
import { runUntil } from '../simulate';
import {
  CARD,
  createMachine,
  findPointedSlot,
  FOCUS,
  getEndPlace,
  getSlotPlace,
  LEVER,
  type Machine,
  type MachineEvent,
  pointAt,
  press,
  SLOT_REACH,
  updateMachine,
} from './machine';
import { ODD_MACHINE } from './oddMachine';
import { createCard, createPuzzle, isFair, type Plan, PULL_COUNT } from './puzzle';

const PLAN: Plan = [
  { slots: [1], ends: [0] },
  { slots: [], ends: [1, 2] },
];

describe('the parts', () => {
  it('do what they also do in a room', () => {
    expect(createCard(PLAN, ['joint', 'joint'])).toEqual(Array(3).fill(Array(PULL_COUNT).fill(0)));
    expect(createCard(PLAN, ['railwaySwitch', 'hourglass'])).toEqual([
      [null, 0, null, 0, null, 0],
      [1, null, 1, null, 1, null],
      [1, null, 1, null, 1, null],
    ]);
    expect(createCard(PLAN, ['countingCog', 'railwaySwitch'])).toEqual([
      [null, null, 0, null, null, 0],
      [null, null, 0, null, null, null],
      [null, null, null, null, null, 0],
    ]);
    expect(createCard(PLAN, ['hourglass', 'hourglass'])[2]).toEqual(Array(PULL_COUNT).fill(2));
  });
});

describe('a puzzle', () => {
  it.each(LEVEL_NAMES)('always has exactly one answer at the level %s', (level) => {
    for (let i = 0; i < 60; i++) {
      expect(isFair(createPuzzle(level))).toBe(true);
    }
  });

  it('has more missing parts at a harder level', () => {
    expect(LEVEL_NAMES.map((level) => createPuzzle(level).missing.length)).toEqual([1, 2, 3, 4]);
  });

  it.each(LEVEL_NAMES)('fits in the picture at the level %s, without overlap', (level) => {
    const { puzzle, card } = createMachine(level);
    const places = [
      { ...LEVER, reach: SLOT_REACH },
      ...puzzle.plan.map((_slot, i) => ({ ...getSlotPlace(puzzle, i), reach: SLOT_REACH })),
      ...card.map((_row, end) => ({ ...getEndPlace(puzzle, end), reach: 12 })),
    ];

    places.forEach(({ x, y, reach }, i) => {
      expect(x - reach).toBeGreaterThanOrEqual(FOCUS.left);
      expect(Math.abs(y) + reach).toBeLessThanOrEqual(FOCUS.height / 2);

      for (const other of places.slice(i + 1)) {
        const isApart = Math.abs(x - other.x) >= reach + other.reach || Math.abs(y - other.y) >= reach + other.reach;
        expect(isApart).toBe(true);
      }
    });

    expect(CARD.left + PULL_COUNT * CARD.cellWidth).toBeLessThanOrEqual(FOCUS.left + FOCUS.width);
  });
});

/** Puts a part in every place: the right ones, or a wrong one in the first. */
function fillMachine(machine: Machine, isRight: boolean): void {
  const { puzzle, parts } = machine;

  puzzle.missing.forEach((slot, i) => {
    pointAt(machine, getSlotPlace(puzzle, slot));
    expect(findPointedSlot(machine)).toBe(slot);
    const isWanted = () => parts[slot] !== null && (parts[slot] === puzzle.solution[slot]) === (isRight || i > 0);

    while (!isWanted()) {
      press(machine, false);
    }
  });
}

function test(machine: Machine): MachineEvent[] {
  const events: MachineEvent[] = [];
  pointAt(machine, LEVER);
  expect(press(machine, false)).toBe('pull');

  for (let i = 0; i < 2000 && machine.test; i++) {
    events.push(...updateMachine(machine, 'medium', 1 / 60));
  }

  return events;
}

describe('the machine', () => {
  it('can only be tried once it has all of its parts', () => {
    const machine = createMachine('medium');
    press(machine, false);
    pointAt(machine, LEVER);
    expect(press(machine, false)).toBeNull();

    fillMachine(machine, true);
    expect(test(machine).filter((event) => event !== 'ring' && event !== 'pull')).toEqual(['solved', 'next']);
  });

  it('keeps its parts when they are wrong, so that the player can change one', () => {
    const machine = createMachine('hard');
    press(machine, false);
    fillMachine(machine, false);
    const parts = [...machine.parts];

    expect(test(machine).at(-1)).toBe('missed');
    expect(machine.parts).toEqual(parts);
    fillMachine(machine, true);
    expect(test(machine)).toContain('solved');
  });

  it('only has two parts to choose from with help, of which one is right', () => {
    const machine = createMachine('easy');
    press(machine, true);
    const { puzzle, parts } = machine;
    const [slot] = puzzle.missing;
    pointAt(machine, getSlotPlace(puzzle, slot));

    const seen = Array.from({ length: 4 }, () => {
      press(machine, true);

      return parts[slot];
    });

    expect(new Set(seen).size).toBe(2);
    expect(seen).toContain(puzzle.solution[slot]);
  });
});

describe('fixing the machine', () => {
  beforeEach(() => {
    goToRoom(grounds);
    stopActivity();
    restorePlay(undefined);
    restoreWallet();
    furnishPublicRooms();
    goToRoom(inventorsYard);
  });

  it('earns a coin for a machine that works, and nothing is lost by one that does not', () => {
    startActivity(ODD_MACHINE, 'easy');
    expect(runUntil(() => ODD_MACHINE.getCloseUp!() !== null)).toBe(true);
    const closeUp = ODD_MACHINE.getCloseUp!()!;
    closeUp.press();
    // One of these is on the missing part in every plan of this level.
    const places = [
      { x: -68, y: 0 },
      { x: -24, y: 28 },
    ];

    for (let i = 0; i < 80 && !getCoins(); i++) {
      for (const place of places) {
        closeUp.pointAt(place);
        closeUp.press();
      }

      closeUp.pointAt(LEVER);
      closeUp.press();
      runUntil(() => false, 12);
    }

    expect(getCoins()).toBeGreaterThan(0);
    expect(play.activity).toBe(ODD_MACHINE);
  });
});
