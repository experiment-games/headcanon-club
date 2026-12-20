import { getContext } from '../drawing/canvas';
import { drawIcon, ICON_SIZE, type IconName } from '../drawing/icons';

/** Finds an element that has to be on the page. */
export function getElement<ElementType extends HTMLElement = HTMLElement>(id: string): ElementType {
  const element = document.getElementById(id);

  if (!element) {
    throw new Error(`There is no element with id "${id}" on the page.`);
  }

  return element as ElementType;
}

/** Finds an element that has to be inside another one. */
export function getChild<ElementType extends HTMLElement = HTMLElement>(
  parent: HTMLElement,
  selector: string,
): ElementType {
  const element = parent.querySelector<ElementType>(selector);

  if (!element) {
    throw new Error(`There is no "${selector}" in the element with id "${parent.id}".`);
  }

  return element;
}

/** Changes a text, for what runs every frame. The browser works out the page again for the same text too. */
export function setText(element: HTMLElement, text: string): void {
  if (element.textContent !== text) {
    element.textContent = text;
  }
}

export function setPressed(element: HTMLElement, isPressed: boolean): void {
  const value = String(isPressed);

  if (element.getAttribute('aria-pressed') !== value) {
    element.setAttribute('aria-pressed', value);
  }
}

export function createIcon(name: IconName): HTMLElement {
  const canvas = document.createElement('canvas');
  canvas.width = ICON_SIZE;
  canvas.height = ICON_SIZE;
  canvas.className = 'icon';
  canvas.setAttribute('aria-hidden', 'true');
  drawIcon(getContext(canvas), name, 0, 0);

  return canvas;
}
