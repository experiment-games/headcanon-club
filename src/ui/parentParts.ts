import { getElement } from './elements';

// What the screens for parents are made of. They are over everything else in the game, one at a time.

const parentScreen = getElement('parentScreen');

export type Action = () => void;

export function createText(tag: 'h2' | 'h3' | 'p' | 'b', text: string): HTMLElement {
  const element = document.createElement(tag);
  element.textContent = text;

  return element;
}

/** Without an action of its own, the button sends the form that it is in. */
export function createButton(text: string, onClick?: Action): HTMLButtonElement {
  const button = document.createElement('button');
  button.className = 'button';
  button.textContent = text;

  if (onClick) {
    button.type = 'button';
    button.onclick = onClick;
  }

  return button;
}

/** The one that most people need. */
export function createMainButton(text: string, onClick?: Action): HTMLButtonElement {
  const button = createButton(text, onClick);
  button.classList.add('main');

  return button;
}

export function createRow(...buttons: HTMLElement[]): HTMLElement {
  const row = document.createElement('div');
  row.className = 'parent-buttons';
  row.append(...buttons);

  return row;
}

export function createNumberField(label: string, length: number): { field: HTMLElement; input: HTMLInputElement } {
  const input = document.createElement('input');
  input.inputMode = 'numeric';
  input.maxLength = length;
  input.autocomplete = 'off';
  const field = document.createElement('label');
  field.className = 'parent-field';
  field.append(createText('b', label), input);

  return { field, input };
}

/** Says how something went, or what is wrong with what someone filled in. */
export function createMessage(): HTMLElement {
  const message = createText('p', '');
  message.className = 'parent-message';
  message.setAttribute('role', 'status');

  return message;
}

/** Shows a screen instead of the one that was there. Enter and its main button do the same. */
export function showScreen(className: string, onSubmit: Action, ...content: HTMLElement[]): void {
  const form = document.createElement('form');
  form.className = `card ${className}`;
  form.append(...content);

  form.onsubmit = (event) => {
    event.preventDefault();
    onSubmit();
  };

  parentScreen.replaceChildren(form);
  parentScreen.hidden = false;
}

/** Shows a small card with a single question. */
export function showQuestion(title: string, onSubmit: Action, ...content: HTMLElement[]): void {
  showScreen('parent-question', onSubmit, createText('h2', title), ...content);
  parentScreen.querySelector<HTMLElement>('input, .main')?.focus({ preventScroll: true });
}

export function closeParentScreen(): void {
  parentScreen.hidden = true;
  parentScreen.replaceChildren();
}

export function setUpParentScreen(): void {
  // Keeps what is typed here from doing something in the room.
  parentScreen.addEventListener('keydown', (event) => event.stopPropagation());
}
