import { getLanguage, texts } from './texts';

// The page of the game has keys of the menus instead of texts, such as data-text="start" on a button.

type MenuKey = keyof typeof texts.menus;

/** What an element shows or is called, by the name of its data attribute. */
const PLACES: Record<string, (element: HTMLElement, text: string) => void> = {
  text: (element, text) => (element.textContent = text),
  title: (element, text) => (element.title = text),
  label: (element, text) => element.setAttribute('aria-label', text),
  placeholder: (element, text) => element.setAttribute('placeholder', text),
};

/** Puts the texts in the page, in the language of the player. */
export function fillPage(): void {
  document.documentElement.lang = getLanguage();

  for (const [name, show] of Object.entries(PLACES)) {
    for (const element of document.querySelectorAll<HTMLElement>(`[data-${name}]`)) {
      show(element, texts.menus[element.dataset[name] as MenuKey]);
    }
  }
}
