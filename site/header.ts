import { getChild } from '../src/ui/elements';
import { sharpenPictures } from './sharpen';

// At the top of a page, the logo is large and only the menu has a panel behind it. Further down, the logo is small and
// the panel reaches behind it. The styles say what both look like, and how the header gets from one to the other.

/** How far down the logo becomes small, and how far up it becomes large again. They differ, so that it never flickers. */
const SHRINK_AT = 24;
const GROW_AT = 8;

const header = getChild(document.body, '.site-header');
const brand = getChild(header, '.brand');
let isSmall = false;

function followScroll(): void {
  const shouldBeSmall = scrollY > (isSmall ? GROW_AT : SHRINK_AT);

  if (shouldBeSmall !== isSmall) {
    isSmall = shouldBeSmall;
    header.classList.toggle('small', isSmall);
    // Without an animation, the logo has its new size right away.
    sharpenPictures(brand);
  }
}

brand.addEventListener('transitionend', () => sharpenPictures(brand));
addEventListener('scroll', followScroll, { passive: true });
followScroll();
