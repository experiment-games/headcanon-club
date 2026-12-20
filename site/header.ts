import { getChild } from '../src/ui/elements';

// At the top of a page, the logo is large and only the menu has a panel behind it. Further down, the logo is small and
// the panel reaches behind it. The styles say what both look like, and how the header gets from one to the other.

/** How far down the logo becomes small, and how far up it becomes large again. They differ, so that it never flickers. */
const SHRINK_AT = 24;
const GROW_AT = 8;

const header = getChild(document.body, '.site-header');
let isSmall = false;

function followScroll(): void {
  const shouldBeSmall = scrollY > (isSmall ? GROW_AT : SHRINK_AT);

  if (shouldBeSmall !== isSmall) {
    isSmall = shouldBeSmall;
    header.classList.toggle('small', isSmall);
  }
}

addEventListener('scroll', followScroll, { passive: true });
followScroll();
