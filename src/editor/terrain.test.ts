import { describe, expect, it } from 'vitest';
import type { PlaceData } from '../world/places';
import {
  type Change,
  findTerrainProblem,
  getLevelAt,
  listBrushTiles,
  makeSteps,
  NOTHING,
  paintGround,
  setLevel,
} from './terrain';
import { createShape } from '../world/roomShapes';

function createPlace(tiles: string[], levels = tiles.map((row) => '0'.repeat(row.length))): PlaceData {
  return {
    name: 'Test',
    icon: 'tree',
    building: null,
    smallTalk: 'general',
    fixedHour: null,
    isOutdoors: true,
    isAlwaysSummer: false,
    floor: 0,
    wall: 0,
    door: [1, 1],
    tiles,
    levels,
    landmarks: [['pine', -3, 0, 0]],
    wires: [
      [
        [1, 1],
        [3, 2],
      ],
    ],
    guests: [['Poppy', 2, 1, 3]],
    furniture: [['bush', 0, 1, 0]],
  };
}

const MEADOW = createPlace([',,,,', ',,,,', ',,,,', ',,,,']);

function getData(change: Change): PlaceData {
  if ('refusal' in change) {
    throw new Error(change.refusal);
  }

  return change.data;
}

describe('setting a level', () => {
  it('raises everything behind it too, and nothing else', () => {
    expect(getData(setLevel(MEADOW, [{ x: 1, y: 2 }], 1)).levels).toEqual(['1100', '1100', '1100', '0000']);
  });

  it('lowers everything in front of it too', () => {
    const hill = createPlace(MEADOW.tiles, ['2222', '2222', '2222', '2222']);

    expect(getData(setLevel(hill, [{ x: 2, y: 1 }], 1)).levels).toEqual(['2222', '2211', '2211', '2211']);
  });

  it('leaves what is high enough already as it is', () => {
    const hill = createPlace(MEADOW.tiles, ['3300', '3300', '0000', '0000']);

    expect(getData(setLevel(hill, [{ x: 1, y: 2 }], 1)).levels).toEqual(['3300', '3300', '1100', '0000']);
  });

  it('goes below the lowest level by raising everything else', () => {
    expect(getData(setLevel(MEADOW, [{ x: 2, y: 2 }], -1)).levels).toEqual(['1111', '1111', '1100', '1100']);
  });

  it('does not change what it gets', () => {
    const before = JSON.stringify(MEADOW);
    setLevel(MEADOW, [{ x: 1, y: 2 }], 1);

    expect(JSON.stringify(MEADOW)).toBe(before);
  });

  it('moves a lake as a whole', () => {
    const lake = createPlace([',~~,', ',~~,', ',,,,']);

    expect(getData(setLevel(lake, [{ x: 1, y: 0 }], 1)).levels).toEqual(['1110', '1110', '0000']);
    expect(getData(setLevel(lake, [{ x: 3, y: 0 }], 1)).levels).toEqual(['1111', '1110', '0000']);
  });

  it('is refused if it goes too high', () => {
    expect(setLevel(MEADOW, [{ x: 0, y: 0 }], 10)).toHaveProperty('refusal');
  });

  it('keeps steps that still go down, and flattens the others', () => {
    const steps = createPlace([',,,,,'], ['22>>0']);

    expect(getData(setLevel(steps, [{ x: 4, y: 0 }], 1)).levels).toEqual(['22>11']);
    expect(getData(setLevel(steps, [{ x: 4, y: 0 }], 2)).levels).toEqual(['22222']);
    expect(getLevelAt(steps, { x: 2, y: 0 })).toBe(0);
  });
});

describe('painting', () => {
  it('changes the ground', () => {
    expect(getData(paintGround(MEADOW, [{ x: 1, y: 0 }], '~')).tiles[0]).toBe(',~,,');
  });

  it('makes the place larger, and everything in it stays on its own ground', () => {
    const change = paintGround(MEADOW, [{ x: -1, y: -2 }], '=');
    const data = getData(change);

    expect(change).toMatchObject({ shift: { x: 1, y: 2 } });
    expect(data.tiles).toEqual(['=....', '.....', '.,,,,', '.,,,,', '.,,,,', '.,,,,']);
    expect(data).toMatchObject({
      door: [2, 3],
      guests: [['Poppy', 3, 3, 3]],
      furniture: [['bush', 1, 3, 0]],
      landmarks: [['pine', -2, 2, 0]],
      wires: [
        [
          [2, 3],
          [4, 4],
        ],
      ],
    });
  });

  it('makes the place smaller when its edge is removed, but never cuts off what stands there', () => {
    const column = (x: number) => MEADOW.tiles.map((_row, y) => ({ x, y }));

    expect(getData(paintGround(MEADOW, column(3), NOTHING)).tiles).toEqual([',,,', ',,,', ',,,', ',,,']);
    expect(getData(paintGround(MEADOW, column(0), NOTHING)).tiles[0]).toBe('.,,,');
  });

  it('gives new ground a height that fits between what is around it', () => {
    const ledge = createPlace([',.,'], ['200']);
    const { levels } = getData(paintGround(ledge, [{ x: 1, y: 0 }], ','));

    expect(findTerrainProblem(createShape('test', createPlace([',,,'], levels)))).toBeNull();
    expect(getData(paintGround(createPlace([',,'], ['22']), [{ x: 2, y: 0 }], ',')).levels).toEqual(['222']);
  });

  it('makes water flat', () => {
    expect(getData(paintGround(createPlace([',,,'], ['1>0']), [{ x: 1, y: 0 }], '~')).levels).toEqual(['100']);
  });

  it('never removes everything', () => {
    const all = MEADOW.tiles.flatMap((row, y) => [...row].map((_letter, x) => ({ x, y })));

    expect(paintGround(MEADOW, all, NOTHING)).toHaveProperty('refusal');
  });
});

describe('making steps', () => {
  const ledge = createPlace([',,,,', ',,,,'], ['2200', '2200']);

  it('goes from the level before them to the one after them', () => {
    const tiles = [0, 1].flatMap((y) => [1, 2].map((x) => ({ x, y })));

    expect(getData(makeSteps(ledge, tiles, '>')).levels).toEqual(['2>>0', '2>>0']);
  });

  it('is refused where they go nowhere, or stick out in front of something lower', () => {
    expect(makeSteps(MEADOW, [{ x: 1, y: 1 }], '>')).toHaveProperty('refusal');
    expect(makeSteps(ledge, [{ x: 2, y: 1 }], '>')).toHaveProperty('refusal');
    expect(makeSteps(ledge, [{ x: 2, y: 0 }], '>')).toHaveProperty('data');
  });
});

it('has a brush with the tile in its middle', () => {
  expect(listBrushTiles({ x: 5, y: 5 }, 1)).toEqual([{ x: 5, y: 5 }]);
  expect(listBrushTiles({ x: 5, y: 5 }, 3)).toHaveLength(9);
  expect(listBrushTiles({ x: 5, y: 5 }, 3)[0]).toEqual({ x: 4, y: 4 });
});
