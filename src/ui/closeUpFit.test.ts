import { describe, expect, it } from 'vitest';
import { FOCUS as LAKE_FOCUS } from '../play/fishing/paint';
import { FOCUS as CABINET_FOCUS } from '../play/spaceVisitors/cabinetLook';
import { FOCUS as TABLE_FOCUS } from '../play/tableFootball/tableLook';
import { fillStage, fitPicture } from './closeUpFit';

const BAR_HEIGHT = 56;
const COLUMN_WIDTH = 58;

/** Phones as they are held upright, without the bars of the browser. */
const PHONES = [
  { width: 320, height: 450, pixelRatio: 2 },
  { width: 360, height: 560, pixelRatio: 2 },
  { width: 360, height: 640, pixelRatio: 3 },
  { width: 375, height: 553, pixelRatio: 2 },
  { width: 390, height: 664, pixelRatio: 3 },
  { width: 412, height: 780, pixelRatio: 2.625 },
  { width: 430, height: 860, pixelRatio: 3 },
];

const FOCUSES = { lake: LAKE_FOCUS, table: TABLE_FOCUS, cabinet: CABINET_FOCUS };
const CASES = Object.entries(FOCUSES).flatMap(([name, focus]) => PHONES.map((phone) => ({ name, focus, ...phone })));

function fillUpright({ width, height, pixelRatio, focus }: (typeof CASES)[number]) {
  const free = { left: 0, top: BAR_HEIGHT, width, height: height - BAR_HEIGHT };

  return { stage: { width, height }, free, ...fillStage({ width, height }, free, focus, pixelRatio) };
}

function fillSideways({ width, height, pixelRatio, focus }: (typeof CASES)[number]) {
  const stage = { width: height, height: width };
  const free = { left: COLUMN_WIDTH, top: 0, width: height - COLUMN_WIDTH * 2, height: width };

  return { stage, free, ...fillStage(stage, free, focus, pixelRatio) };
}

describe('fillStage', () => {
  it.each(CASES)('shows all of the $name between the buttons on $width by $height', (phone) => {
    const { focus, pixelRatio } = phone;

    for (const { stage, free, scale, view } of [fillUpright(phone), fillSideways(phone)]) {
      const left = (focus.left - view.left) * scale;
      const top = (focus.top - view.top) * scale;

      // The view starts at a whole pixel of the game, so the focus can be up to half of one further.
      expect(left).toBeGreaterThanOrEqual(free.left - scale);
      expect(top).toBeGreaterThanOrEqual(free.top - scale);
      expect(left + focus.width * scale).toBeLessThanOrEqual(free.left + free.width + scale);
      expect(top + focus.height * scale).toBeLessThanOrEqual(free.top + free.height + scale);

      expect(view.width * scale).toBeGreaterThanOrEqual(stage.width);
      expect(view.height * scale).toBeGreaterThanOrEqual(stage.height);
      expect(scale * pixelRatio).toBeCloseTo(Math.round(scale * pixelRatio));
    }
  });

  it.each(CASES.filter(({ name }) => name !== 'cabinet'))(
    'never makes the $name smaller on a phone of $width by $height that is turned',
    (phone) => {
      expect(fillSideways(phone).scale).toBeGreaterThanOrEqual(fillUpright(phone).scale);
    },
  );
});

describe('fitPicture', () => {
  const picture = { left: -10, top: -20, width: 272, height: 186 };
  const stage = { width: 1440, height: 900 };

  it('shows exactly the picture, in the middle if there is space', () => {
    const { scale, left, view } = fitPicture(stage, { left: 0, top: 120, width: 1400, height: 700 }, picture, 1);

    expect(scale).toBe(3);
    expect(view).toEqual(picture);
    expect(left).toBe((stage.width - picture.width * scale) / 2);
  });

  it('stays out of the place of the side panel', () => {
    const { scale, left } = fitPicture(stage, { left: 0, top: 120, width: 1100, height: 700 }, picture, 1);

    expect(left + picture.width * scale).toBeLessThan(1100);
  });
});
