/** Finds an element that has to be in index.html. */
export function getElement<ElementType extends HTMLElement = HTMLElement>(id: string): ElementType {
  const element = document.getElementById(id);

  if (!element) {
    throw new Error(`There is no element with id "${id}" in index.html.`);
  }

  return element as ElementType;
}

export function setPressed(element: HTMLElement, isPressed: boolean): void {
  element.setAttribute('aria-pressed', String(isPressed));
}
