import { TOPICS } from '../src/chat/phrases';
import { getChild, getElement } from '../src/ui/elements';
import { decorate } from './decorate';
import { FIXED_TOPICS, OPEN_PLACES, type Theme, THEMES } from './themes';

// An example of the parent area. Nothing is saved: the choices only change what the preview shows.

type Direction = 'say' | 'hear';

const themeList = getElement('themes');
const topicList = getElement('topics');
const contacts = getElement('contacts');

const changeableTopics = Object.keys(TOPICS).filter((id) => !FIXED_TOPICS.includes(id));

function createSwitch(label: string): HTMLInputElement {
  const input = document.createElement('input');
  input.type = 'checkbox';
  input.className = 'switch';
  input.checked = true;
  input.setAttribute('aria-label', label);

  return input;
}

/** A name in bold, with what it is about behind it. */
function createDescription(name: string, description: string): HTMLElement {
  const title = document.createElement('b');
  title.textContent = name;
  const text = document.createElement('span');
  text.append(title, description);

  return text;
}

function createThemeRow({ id, name, description, icon }: Theme): HTMLElement {
  const row = document.createElement('label');
  row.className = 'line';
  const picture = document.createElement('i');
  picture.dataset.icon = icon;
  const input = createSwitch(name);
  input.id = `theme-${id}`;
  row.append(picture, createDescription(name, description), input);

  return row;
}

function createTopicRow(id: string): HTMLElement {
  const { title, phrases } = TOPICS[id];
  const row = document.createElement('div');
  row.className = 'line';
  row.id = `topic-${id}`;
  const switches = (['say', 'hear'] satisfies Direction[]).map((direction) => {
    const input = createSwitch(`${title}: your child can ${direction} it`);
    input.name = direction;

    return input;
  });
  row.append(createDescription(title, `“${phrases[0].text}”`), ...switches);

  return row;
}

function findWhole({ partOf }: Theme): Theme | undefined {
  return THEMES.find(({ id }) => id === partOf);
}

function isChosen({ id }: Theme): boolean {
  return getElement<HTMLInputElement>(`theme-${id}`).checked;
}

/** Whether a theme is in the club. One that is a part of another can't be there without it. */
function isOpen(theme: Theme): boolean {
  const whole = findWhole(theme);

  return isChosen(theme) && (!whole || isChosen(whole));
}

function isTopicInClub(topic: string): boolean {
  return THEMES.every((theme) => !theme.topics.includes(topic) || isOpen(theme));
}

function isAllowed(topic: string, direction: Direction): boolean {
  if (FIXED_TOPICS.includes(topic)) {
    return true;
  }

  return (
    isTopicInClub(topic) && getChild<HTMLInputElement>(getElement(`topic-${topic}`), `[name=${direction}]`).checked
  );
}

/** The name of a topic as the preview shows it, or nothing if the child never comes across it. */
function listTopicLabels(topic: string): string[] {
  const { title } = TOPICS[topic];
  const canSay = isAllowed(topic, 'say');
  const canHear = isAllowed(topic, 'hear');

  if (canSay && canHear) {
    return [title];
  }

  if (!canSay && !canHear) {
    return [];
  }

  return [canSay ? `${title} (only say)` : `${title} (only hear)`];
}

function showList(id: string, texts: string[]): void {
  const entries = texts.map((text) => {
    const entry = document.createElement('li');
    entry.textContent = text;

    return entry;
  });
  getElement(id).replaceChildren(...entries);
}

function listApprovedNames(): string[] {
  return [...contacts.querySelectorAll<HTMLElement>('li')]
    .filter((contact) => contact.querySelector('[data-action=remove]'))
    .map(({ dataset }) => dataset.name ?? '');
}

/** Who the child can talk with, or null for nobody. */
function describePartners(): string | null {
  const choice = getChild<HTMLInputElement>(getElement('peopleSetting'), '[name=people]:checked').value;

  if (choice === 'everyone') {
    return 'everyone in the club';
  }

  const names = choice === 'approved' ? listApprovedNames() : [];

  return names.length ? new Intl.ListFormat('en-GB').format(names) : null;
}

/** Turns off what can't be chosen now, such as dragons in a club without a castle. */
function updateAvailability(): void {
  for (const theme of THEMES) {
    const whole = findWhole(theme);
    getElement<HTMLInputElement>(`theme-${theme.id}`).disabled = whole !== undefined && !isChosen(whole);
  }

  for (const topic of changeableTopics) {
    getElement(`topic-${topic}`).hidden = !isTopicInClub(topic);
  }
}

function describeRules(): string {
  const closedNames = THEMES.filter((theme) => !isOpen(theme)).map(({ name }) => name.toLowerCase());
  const club = closedNames.length
    ? `These are not in your club: ${closedNames.join(', ')}.`
    : 'Everything in the club is open for you.';
  const end = getElement<HTMLSelectElement>('schoolEnd').value;

  return `Your parent chose some rules for you. ${club} On school days, you can play until ${end}. You can always ask them why.`;
}

function showPreview(): void {
  updateAvailability();

  const partners = describePartners();
  const topics = partners ? Object.keys(TOPICS).flatMap(listTopicLabels) : [];
  showList('previewPlaces', [...OPEN_PLACES, ...THEMES.filter(isOpen).flatMap(({ places }) => places)]);
  showList('previewTopics', topics);
  getElement('previewPeople').textContent = partners
    ? `Talks with ${partners}, about:`
    : 'There is no chat. They can still play next to others.';
  getElement('previewNote').textContent = describeRules();
}

function changeContact(button: HTMLButtonElement): void {
  const contact = button.closest('li');

  if (!contact) {
    return;
  }

  if (button.dataset.action === 'remove') {
    contact.remove();
  } else {
    getChild(contact, 'span').textContent = 'Approved by both parents';
    button.dataset.action = 'remove';
    button.textContent = 'Remove';
    button.classList.remove('main');
  }

  showPreview();
}

themeList.append(...THEMES.map(createThemeRow));
topicList.append(...changeableTopics.map(createTopicRow));
decorate(themeList);

contacts.addEventListener('click', ({ target }) => {
  if (target instanceof HTMLButtonElement) {
    changeContact(target);
  }
});

document.addEventListener('change', showPreview);
showPreview();
