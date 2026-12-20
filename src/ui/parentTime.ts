import { fillIn, texts } from '../languages/texts';
import {
  getLimits,
  getPlayedSeconds,
  getSecondsLeft,
  giveExtraTime,
  type Limit,
  LIMIT_OPTIONS,
  type Limits,
} from '../playTime';
import { createButton, createMessage, createSettingCard, createText } from './dialog';
import { type Choice, formatDuration } from './parentSection';

// The section where parents choose how long their child can play.

const EXTRA_MINUTES = 15;

const LIMIT_NAMES = new Map<Limit, string>([
  [null, texts.parents.noLimit],
  [15, texts.parents.fifteenMinutes],
  [30, texts.parents.thirtyMinutes],
  [45, texts.parents.fortyFiveMinutes],
  [60, texts.parents.oneHour],
  [90, texts.parents.oneAndAHalfHours],
  [120, texts.parents.twoHours],
  [180, texts.parents.threeHours],
]);

function createLimitSelect(name: string, limit: Limit): HTMLSelectElement {
  const select = document.createElement('select');
  select.setAttribute('aria-label', name);
  select.append(...LIMIT_OPTIONS.map((option) => new Option(LIMIT_NAMES.get(option), String(option))));
  select.value = String(limit);

  return select;
}

function readLimit({ value }: HTMLSelectElement): Limit {
  return LIMIT_OPTIONS.find((option) => String(option) === value) ?? null;
}

/** How long the child played today, with more time for who has a limit. */
function createTodayCard(): HTMLElement {
  const message = createMessage();
  const card = createSettingCard(
    texts.parents.today,
    fillIn(texts.parents.played, { time: formatDuration(getPlayedSeconds()) }),
  );

  if (getSecondsLeft() === null) {
    return card;
  }

  const button = createButton(texts.parents.extraTime, () => {
    giveExtraTime(EXTRA_MINUTES);
    message.textContent = fillIn(texts.parents.timeLeft, {
      time: formatDuration(getSecondsLeft() ?? 0),
    });
  });
  card.append(button, message);

  return card;
}

/** The value is how long the child can play. Before the first game, there is nothing to tell about today. */
export function createTimeSection(hasPlayed: boolean): Choice<Limits> {
  const { schoolDay, weekend } = getLimits();
  const schoolDaySelect = createLimitSelect(texts.parents.schoolDays, schoolDay);
  const weekendSelect = createLimitSelect(texts.parents.weekend, weekend);

  return {
    section: {
      id: 'time',
      name: texts.parents.time,
      icon: 'bell',
      content: [
        createText('p', texts.parents.timeIntroduction),
        createSettingCard(texts.parents.schoolDays, texts.parents.mondayToFriday, schoolDaySelect),
        createSettingCard(texts.parents.weekend, texts.parents.saturdayAndSunday, weekendSelect),
        ...(hasPlayed ? [createTodayCard()] : []),
        createText('p', texts.parents.timeWarning),
      ],
    },
    getValue: () => ({ schoolDay: readLimit(schoolDaySelect), weekend: readLimit(weekendSelect) }),
  };
}
