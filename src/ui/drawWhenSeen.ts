// The menus have hundreds of pictures, and the player only sees a few of them at a time. Drawing all of them at once would
// keep a slow device busy for seconds.

const waitingPictures = new Map<Element, () => void>();

let observer: IntersectionObserver | undefined;

function drawSeenPictures(entries: IntersectionObserverEntry[]): void {
  for (const { target, isIntersecting } of entries) {
    if (isIntersecting) {
      const draw = waitingPictures.get(target);
      waitingPictures.delete(target);
      observer?.unobserve(target);
      draw?.();
    }
  }
}

/** Draws a picture as soon as it is on the screen. Doing this again replaces what it was still going to draw. */
export function drawWhenSeen(picture: Element, draw: () => void): void {
  observer ??= new IntersectionObserver(drawSeenPictures);
  waitingPictures.set(picture, draw);

  // Only an element that is new to the observer is sure to be looked at again.
  observer.unobserve(picture);
  observer.observe(picture);
}
