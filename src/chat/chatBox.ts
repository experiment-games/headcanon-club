import { texts } from '../languages/texts';
import { playErrorBlip, unlockAudio } from '../sound';
import { simplify } from '../text';
import { createIcon, getElement } from '../ui/elements';
import { smallScreen } from '../ui/smallScreen';
import { player, togglePlayerDance, wave } from '../world/characters';
import { TOPICS } from './phrases';
import { playerSay } from './playerSay';
import { findExactPhrase, hasOnlyFillerWords, listPhrases, type Phrase, suggestPhrases } from './suggest';

// What is typed here only searches. Picking a phrase is what says something. On a small screen, the chat takes the place
// of the other buttons while it is open.

const toolbar = getElement('toolbar');
const form = getElement<HTMLFormElement>('chatForm');
const input = getElement<HTMLInputElement>('chatInput');
const popup = getElement('chatPopup');
const popupMessage = getElement('chatPopupMessage');
const popupPhrases = getElement('chatPopupPhrases');
const popupTopics = getElement('chatPopupTopics');

/** The title of every topic, by its key. */
const TOPIC_TITLES: Record<string, string> = texts.topics;

let shownPhrases: Phrase[] = [];
let highlightedIndex = -1;

function isPopupOpen(): boolean {
  return popup.classList.contains('open');
}

function closePopup(): void {
  shownPhrases = [];
  highlightedIndex = -1;
  popup.classList.remove('open');
  input.setAttribute('aria-expanded', 'false');
  input.removeAttribute('aria-activedescendant');
}

export function openChat(): void {
  toolbar.classList.add('chatting');
  input.focus();
}

export function closeChat(): void {
  input.blur();
}

/** Clears what was typed after it did something. A small screen then shows the room again. */
function finish(): void {
  input.value = '';
  closePopup();

  if (smallScreen.matches) {
    closeChat();
  }
}

function sendPhrase(phrase: Phrase): void {
  unlockAudio();
  playerSay(phrase.id);
  finish();
}

function createPhraseOption(phrase: Phrase, index: number): HTMLElement {
  const option = document.createElement('div');
  option.id = `chatPhrase${index}`;
  option.setAttribute('role', 'option');
  option.setAttribute('aria-selected', 'false');
  option.textContent = phrase.text;
  option.onclick = () => sendPhrase(phrase);

  return option;
}

function openPopup(message: string, phrases: Phrase[], topicButtons: HTMLElement[] = []): void {
  shownPhrases = phrases;
  highlightedIndex = -1;
  popupMessage.textContent = message;
  popupPhrases.replaceChildren(...phrases.map(createPhraseOption));
  popupPhrases.scrollTop = 0;
  popupTopics.replaceChildren(...topicButtons);
  popup.classList.add('open');
  input.setAttribute('aria-expanded', 'true');
  input.removeAttribute('aria-activedescendant');
}

function createTopicButtons(): HTMLElement[] {
  const phrases = listPhrases();
  const topics = Object.entries(TOPICS).filter(([topic]) => phrases.some((phrase) => phrase.topic === topic));

  return topics.map(([topic]) => {
    const title = TOPIC_TITLES[topic];
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'button';
    button.textContent = title;

    button.onclick = () => {
      input.value = '';
      input.focus();
      openPopup(
        title,
        phrases.filter((phrase) => phrase.topic === topic),
      );
    };

    return button;
  });
}

function updateSuggestions(): void {
  const text = input.value;

  if (simplify(text).length < 2) {
    openPopup('', [], createTopicButtons());

    return;
  }

  const phrases = suggestPhrases(text);

  if (phrases.length) {
    openPopup('', phrases);
  } else if (hasOnlyFillerWords(text)) {
    openPopup(texts.menus.keepTyping, []);
  } else {
    openPopup(texts.menus.nothingFound, [], createTopicButtons());
  }
}

function openIfClosed(): void {
  if (!isPopupOpen()) {
    updateSuggestions();
  }
}

function moveHighlight(step: 1 | -1): void {
  if (!shownPhrases.length) {
    return;
  }

  if (highlightedIndex < 0) {
    highlightedIndex = step > 0 ? 0 : shownPhrases.length - 1;
  } else {
    highlightedIndex = (highlightedIndex + step + shownPhrases.length) % shownPhrases.length;
  }

  [...popupPhrases.children].forEach((option, i) => {
    option.setAttribute('aria-selected', String(i === highlightedIndex));
  });

  const highlighted = popupPhrases.children[highlightedIndex];
  highlighted.scrollIntoView({ block: 'nearest' });
  input.setAttribute('aria-activedescendant', highlighted.id);
}

function runCommand(command: string): boolean {
  if (command !== '/dance' && command !== '/wave') {
    return false;
  }

  finish();
  unlockAudio();

  if (command === '/dance') {
    togglePlayerDance();
  } else {
    wave(player);
  }

  return true;
}

/**
 * Enter first highlights the best match and only then sends it, so that nobody says something they haven't seen.
 * A phrase that was typed in full is sent right away.
 */
function submit(): void {
  const text = input.value.trim();

  if (runCommand(text)) {
    return;
  }

  const phrase = shownPhrases[highlightedIndex] ?? findExactPhrase(text);

  if (phrase) {
    sendPhrase(phrase);
  } else if (shownPhrases.length) {
    moveHighlight(1);
  } else {
    input.focus();

    if (text) {
      unlockAudio();
      playErrorBlip();
    }
  }
}

function handleKey(event: KeyboardEvent): void {
  // Keep keys in the chat from triggering the shortcuts of the room.
  event.stopPropagation();

  if (event.key === 'Escape') {
    closePopup();
    (event.target as HTMLElement).blur();
  }

  if (event.target === input && (event.key === 'ArrowDown' || event.key === 'ArrowUp')) {
    event.preventDefault();
    openIfClosed();
    moveHighlight(event.key === 'ArrowDown' ? 1 : -1);
  }
}

function setUpButtons(): void {
  const openButton = getElement('openChatButton');
  openButton.prepend(createIcon('speech'));
  openButton.onclick = openChat;

  const closeButton = getElement('closeChatButton');
  closeButton.append(createIcon('cross'));
  closeButton.onclick = closeChat;
}

export function setUpChatBox(): void {
  setUpButtons();
  input.addEventListener('input', updateSuggestions);
  input.addEventListener('focus', openIfClosed);
  input.addEventListener('click', openIfClosed);
  form.addEventListener('keydown', handleKey);

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    submit();
  });

  form.addEventListener('focusout', (event) => {
    if (!form.contains(event.relatedTarget as Node | null)) {
      closePopup();
      toolbar.classList.remove('chatting');
    }
  });

  // Keep the focus in the input when something else in the chat is clicked. Without it, the chat would close first.
  form.addEventListener('pointerdown', (event) => {
    if ((event.target as HTMLElement).closest('[role=option], button')) {
      event.preventDefault();
    }
  });
}
