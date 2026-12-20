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
  [null, 'No limit'],
  [15, '15 minutes'],
  [30, '30 minutes'],
  [45, '45 minutes'],
  [60, '1 hour'],
  [90, '1½ hours'],
  [120, '2 hours'],
  [180, '3 hours'],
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
  const card = createSettingCard('Today', `Played ${formatDuration(getPlayedSeconds())}`);

  if (getSecondsLeft() === null) {
    return card;
  }

  const button = createButton('15 more minutes', () => {
    giveExtraTime(EXTRA_MINUTES);
    message.textContent = `They have ${formatDuration(getSecondsLeft() ?? 0)} left today.`;
  });
  card.append(button, message);

  return card;
}

/** The value is how long the child can play. Before the first game, there is nothing to tell about today. */
export function createTimeSection(hasPlayed: boolean): Choice<Limits> {
  const { schoolDay, weekend } = getLimits();
  const schoolDaySelect = createLimitSelect('School days', schoolDay);
  const weekendSelect = createLimitSelect('Weekend', weekend);

  return {
    section: {
      id: 'time',
      name: 'Time',
      icon: 'bell',
      content: [
        createText('p', 'Choose how long your child can play each day. Agree on it together first.'),
        createSettingCard('School days', 'From Monday to Friday', schoolDaySelect),
        createSettingCard('Weekend', 'Saturday and Sunday', weekendSelect),
        ...(hasPlayed ? [createTodayCard()] : []),
        createText('p', 'They hear it ten minutes before, can finish what they are doing, and lose nothing.'),
      ],
    },
    getValue: () => ({ schoolDay: readLimit(schoolDaySelect), weekend: readLimit(weekendSelect) }),
  };
}
