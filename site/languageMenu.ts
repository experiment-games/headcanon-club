import { saveLanguage } from '../src/languages/choice';
import { getChild } from '../src/ui/elements';

// The menu is made of links, so it also works without this. Whoever picks a language here gets the game in it too.

const menu = getChild<HTMLDetailsElement>(document.body, '.languages');

for (const link of menu.querySelectorAll<HTMLAnchorElement>('a')) {
  link.addEventListener('click', () => saveLanguage(link.hreflang));
}

document.addEventListener('click', ({ target }) => {
  if (!menu.contains(target as Node)) {
    menu.open = false;
  }
});

menu.addEventListener('keydown', ({ key }) => {
  if (key === 'Escape') {
    menu.open = false;
    getChild(menu, 'summary').focus();
  }
});
