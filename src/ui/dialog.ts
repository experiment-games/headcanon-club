import { texts } from '../languages/texts';
import { getElement } from './elements';

// Windows over everything else in the game, one at a time: the settings, and everything for parents.

const dialog = getElement('dialog');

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

/** Goes back to what was there before. The Escape key does the same. */
export function createBackButton(onClick: Action): HTMLButtonElement {
  const button = createButton(texts.menus.back, onClick);
  button.dataset.back = '';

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
  row.className = 'dialog-buttons';
  row.append(...buttons);

  return row;
}

export function createInput(maximumLength: number): HTMLInputElement {
  const input = document.createElement('input');
  input.maxLength = maximumLength;
  input.autocomplete = 'off';

  return input;
}

export function createNumberField(label: string, length: number): { field: HTMLElement; input: HTMLInputElement } {
  const input = createInput(length);
  input.inputMode = 'numeric';
  const field = document.createElement('label');
  field.className = 'dialog-field';
  field.append(createText('b', label), input);

  return { field, input };
}

export function createSwitch(isOn: boolean): HTMLInputElement {
  const input = document.createElement('input');
  input.type = 'checkbox';
  input.className = 'switch';
  input.checked = isOn;

  return input;
}

/** A card with a title and a few words on the left, and what a parent can use next to it. A message can go below those. */
export function createSettingCard(title: string, text: string, ...controls: HTMLElement[]): HTMLElement {
  const card = document.createElement('div');
  card.className = 'setting-card';
  card.append(createText('b', title), createText('p', text), ...controls);

  return card;
}

/** Says how something went, or what is wrong with what someone filled in. */
export function createMessage(): HTMLElement {
  const message = createText('p', '');
  message.className = 'dialog-message';
  message.setAttribute('role', 'status');

  return message;
}

/** Shows a screen instead of the one that was there. Enter and its main button do the same. */
export function showDialog(className: string, onSubmit: Action, ...content: HTMLElement[]): void {
  const form = document.createElement('form');
  form.className = `card ${className}`;
  form.append(...content);

  form.onsubmit = (event) => {
    event.preventDefault();
    onSubmit();
  };

  dialog.replaceChildren(form);
  dialog.hidden = false;
}

/** Shows a small card with a single question. */
export function showQuestion(title: string, onSubmit: Action, ...content: HTMLElement[]): void {
  showDialog('dialog-question', onSubmit, createText('h2', title), ...content);
  dialog.querySelector<HTMLElement>('input, .main')?.focus({ preventScroll: true });
}

export function isDialogOpen(): boolean {
  return !dialog.hidden;
}

export function closeDialog(): void {
  dialog.hidden = true;
  dialog.replaceChildren();
}

export function setUpDialog(): void {
  // Keeps what is typed here from doing something in the room.
  dialog.addEventListener('keydown', (event) => {
    event.stopPropagation();

    if (event.key === 'Escape') {
      dialog.querySelector<HTMLElement>('[data-back]')?.click();
    }
  });
}
