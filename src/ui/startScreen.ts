import { getChild, getElement } from './elements';
import { listLogoSpots, LOGO_WIDTH, type LogoSpot } from './logoFlight';

// What players see while the game starts. It is in index.html and styles.css, so that it is there before any code is.
// Only transforms and opacity are animated there, because those go on while the code keeps the browser busy.

/** How long it is there at least, in milliseconds since the page was opened. Shorter than this is only a flash. */
const SHORTEST_DURATION = 1300;

const FLIGHT_DURATION = 520;
const FLIGHT_SPOT_COUNT = 16;

const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

const stage = getElement('stage');
const startScreen = getElement('startScreen');
const logo = getElement('startLogo');
const brandLogo = getChild(getElement('brand'), 'img');

/** Shows the floor of the travel screen instead of its own, which looks the same but has lights that twinkle. */
export function uncoverFloor(): void {
  startScreen.classList.add('see-through');
}

export function isStartScreenSeen(): boolean {
  return performance.now() >= SHORTEST_DURATION;
}

function getSpot(element: HTMLElement): LogoSpot {
  const { left, top, width } = element.getBoundingClientRect();
  const stageBox = stage.getBoundingClientRect();

  return { left: left - stageBox.left, top: top - stageBox.top, size: Math.round(width / LOGO_WIDTH) };
}

function removeStartScreen(): void {
  startScreen.remove();
  stage.classList.remove('arriving');
}

function flyLogo(): void {
  const from = getSpot(logo);
  stage.classList.replace('starting', 'arriving');
  startScreen.classList.add('leaving');

  const frames = listLogoSpots(from, getSpot(brandLogo), FLIGHT_SPOT_COUNT).map(({ left, top, size }) => ({
    left: `${left}px`,
    top: `${top}px`,
    width: `${LOGO_WIDTH * size}px`,
    easing: 'steps(1)',
  }));

  logo.animate(frames, { duration: FLIGHT_DURATION, fill: 'forwards' }).onfinish = removeStartScreen;
}

/** Shows everything that floats on the room, while the logo goes to its place there. */
export function leaveStartScreen(): void {
  if (reducedMotion.matches) {
    stage.classList.remove('starting');
    removeStartScreen();

    return;
  }

  // The first picture of the room takes a moment, and the logo would be halfway before anyone sees it move.
  requestAnimationFrame(flyLogo);
}
