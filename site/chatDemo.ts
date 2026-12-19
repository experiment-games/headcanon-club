import { suggestPhrases } from '../src/chat/suggest';
import { getElement } from '../src/ui/elements';
import './decorate';

// Lets parents try the chat. It searches in the same way as the game, so nothing here can be more careful than that.

const input = getElement<HTMLInputElement>('chatTry');
const results = getElement('chatResults');
const message = getElement('chatMessage');
const bubble = getElement('chatBubble');

function say(text: string): void {
  bubble.textContent = text;
  input.value = '';
  showPhrases();
}

function createPhraseButton(text: string): HTMLElement {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = text;
  button.onclick = () => say(text);

  return button;
}

function showPhrases(): void {
  const text = input.value.trim();
  const phrases = text ? suggestPhrases(text) : [];
  results.replaceChildren(...phrases.map((phrase) => createPhraseButton(phrase.text)));

  if (!text) {
    message.textContent = 'Write something, as your child would.';
  } else if (phrases.length) {
    message.textContent = 'Your child can pick one of these:';
  } else {
    message.textContent = 'Nothing found. Your child can’t say this, and nobody sees that they tried.';
  }
}

input.oninput = showPhrases;

for (const example of document.querySelectorAll<HTMLButtonElement>('#chatExamples button')) {
  example.onclick = () => {
    input.value = example.textContent ?? '';
    showPhrases();
  };
}

showPhrases();
