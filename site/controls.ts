import { TOPICS } from '../src/chat/phrases';
import { getChild, getElement } from '../src/ui/elements';
import { decorate } from './decorate';
import { FIXED_TOPICS, OPEN_PLACES, type Theme, THEMES } from './themes';

// An example of the parent area. Nothing is saved: the choices only change what the preview shows.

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
  const row = document.createElement('label');
  row.className = 'line';
  row.id = `topic-${id}`;
  row.append(createDescription(title, `“${phrases[0].text}”`), createSwitch(`${title}: say and hear`));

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

/** Whether the child can talk about a topic, and hear others talk about it. */
function isAllowed(topic: string): boolean {
  if (FIXED_TOPICS.includes(topic)) {
    return true;
  }

  return isTopicInClub(topic) && getChild<HTMLInputElement>(getElement(`topic-${topic}`), 'input').checked;
}

function showList(id: string, texts: string[]): void {
  const entries = texts.map((text) => {
    const entry = document.createElement('li');
    entry.textContent = text;

    return entry;
  });
  getElement(id).replaceChildren(...entries);
}

function listFriendNames(): string[] {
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

  const names = choice === 'friends' ? listFriendNames() : [];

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

  const friends = listFriendNames().length
    ? 'Your friends have a star next to their name. Someone else can have the same name, but never the star. '
    : '';

  return `Your parent chose some rules for you. ${club} On school days, you can play until ${end}. ${friends}You can always ask them why.`;
}

function showPreview(): void {
  updateAvailability();

  const partners = describePartners();
  const topics = partners ? Object.keys(TOPICS).filter(isAllowed) : [];
  showList('previewPlaces', [...OPEN_PLACES, ...THEMES.filter(isOpen).flatMap(({ places }) => places)]);
  showList(
    'previewTopics',
    topics.map((topic) => TOPICS[topic].title),
  );
  getElement('previewPeople').textContent = partners
    ? `Talks with ${partners}, about:`
    : 'There is no chat. They can still play next to others.';
  getElement('previewNote').textContent = describeRules();
}

function createContactButton(text: string, action: string): HTMLButtonElement {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'button';
  button.dataset.action = action;
  button.textContent = text;

  return button;
}

/** An example of a link for one friend. A real one has to come from the server. */
function createInvitationLink(): string {
  return `headcanonclub.example/invite/${Math.random().toString(36).slice(2, 10)}`;
}

/** Makes a link to send to another parent. Whoever it was sent to tells who the friend is, because a name can't. */
function inviteFriend(): void {
  const note = getElement<HTMLInputElement>('friendNote');
  const title = document.createElement('b');
  title.textContent = note.value.trim() || 'Your invitation';
  const link = document.createElement('strong');
  link.className = 'link';
  link.textContent = createInvitationLink();
  const text = document.createElement('span');
  text.append('Send this link to their parent: ', link, '. It works once, for seven days.');
  const texts = document.createElement('div');
  texts.append(title, text);
  const invitation = document.createElement('li');
  invitation.append(texts, createContactButton('Copy', 'copy'), createContactButton('Cancel', 'cancel'));
  contacts.append(invitation);
  note.value = '';
}

/** Copies the link of an invitation. It is selected too, for a browser that doesn't allow this. */
function copyLink(contact: HTMLElement, button: HTMLButtonElement): void {
  const link = getChild(contact, '.link');
  getSelection()?.selectAllChildren(link);
  navigator.clipboard?.writeText(link.textContent ?? '').then(
    () => (button.textContent = 'Copied'),
    () => {},
  );
}

function acceptInvitation(contact: HTMLElement): void {
  getChild(contact, 'span').textContent = 'Both parents said yes.';
  contact.querySelectorAll('button').forEach((button) => button.remove());
  contact.append(createContactButton('Remove', 'remove'));
}

function changeContact(button: HTMLButtonElement): void {
  const contact = button.closest('li');

  if (!contact) {
    return;
  }

  if (button.dataset.action === 'copy') {
    copyLink(contact, button);
  } else if (button.dataset.action === 'accept') {
    acceptInvitation(contact);
  } else {
    contact.remove();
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

getElement('inviteForm').addEventListener('submit', (event) => {
  event.preventDefault();
  inviteFriend();
});

document.addEventListener('change', showPreview);
showPreview();
