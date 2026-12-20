import type { IconName } from '../drawing/icons';
import { getLanguage, texts } from '../languages/texts';
import { ACTIVITIES } from '../play/activityList';
import { BUILDING, listDoings, listWeek, LOOKING_AROUND } from '../playTime';
import { createIcon } from './elements';
import { createText } from './dialog';
import { formatDuration, type Section } from './parentSection';

// The section that shows parents how long their child played, and with what. It is there to have something to talk about.
// It never judges, and never tells what the child said.

/** How many things are shown of what they did. The others took too little time to matter. */
const SHOWN_DOINGS = 6;

const weekdayFormat = new Intl.DateTimeFormat(getLanguage(), { weekday: 'short' });

function describeDoing(doing: string): { name: string; icon: IconName } | undefined {
  if (doing === BUILDING) {
    return { name: texts.parents.building, icon: 'hammer' };
  }

  if (doing === LOOKING_AROUND) {
    return { name: texts.parents.lookingAround, icon: 'map' };
  }

  return ACTIVITIES.find(({ id }) => id === doing);
}

function createBar(part: number, side: 'width' | 'height'): HTMLElement {
  const bar = document.createElement('i');
  bar.style[side] = `${part * 100}%`;

  return bar;
}

/** A bar for each of the last seven days, all compared to the longest one. */
function createWeek(): HTMLElement {
  const week = listWeek();
  const longest = Math.max(...week.map(({ seconds }) => seconds));
  const list = document.createElement('ol');
  list.className = 'week';

  for (const { date, seconds } of week) {
    const amount = document.createElement('span');
    amount.textContent = seconds ? formatDuration(seconds) : '';
    const track = document.createElement('div');
    track.append(createBar(seconds / longest, 'height'));
    const day = document.createElement('li');
    day.append(amount, track, createText('b', weekdayFormat.format(date)));
    list.append(day);
  }

  return list;
}

function createDoings(): HTMLElement {
  const doings = listDoings();
  const longest = doings[0].seconds;
  const list = document.createElement('ol');
  list.className = 'doings';

  for (const { doing, seconds } of doings) {
    const description = describeDoing(doing);

    if (description && list.childElementCount < SHOWN_DOINGS) {
      const amount = document.createElement('span');
      amount.textContent = formatDuration(seconds);
      const track = document.createElement('div');
      track.append(createBar(seconds / longest, 'width'));
      const row = document.createElement('li');
      row.append(createIcon(description.icon), createText('b', description.name), track, amount);
      list.append(row);
    }
  }

  return list;
}

export function createInsightsSection(): Section {
  const hasPlayed = listDoings().length > 0;

  return {
    id: 'insights',
    name: texts.parents.insights,
    icon: 'magnifier',
    content: [
      ...(hasPlayed
        ? [
            createText('h3', texts.parents.lastSevenDays),
            createWeek(),
            createText('h3', texts.parents.whatTheyDidMost),
            createDoings(),
          ]
        : [createText('p', texts.parents.noInsights)]),
      createText('p', texts.parents.insightsStayHere),
    ],
  };
}
