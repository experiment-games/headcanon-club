import { FLOORS, WALLS } from '../drawing/palette';
import { paintBackground } from '../rendering/background';
import { saveGame } from '../save';
import { room } from '../world/state';
import { setPressed } from './elements';

/** What can get another colour. These are also the names of the settings of a room. */
export type Surface = 'floor' | 'wall';

interface Swatch {
  name: string;
  background: string;
}

const SWATCHES: Record<Surface, Swatch[]> = {
  floor: FLOORS.map(({ name, oddTile, evenTile }) => ({
    name,
    background: `linear-gradient(135deg,${oddTile} 50%,${evenTile} 50%)`,
  })),
  wall: WALLS.map(({ name, colour }) => ({ name, background: colour })),
};

/** Shows which style the current room has. */
export function updateStylePicker(container: HTMLElement, surface: Surface): void {
  container.querySelectorAll('button').forEach((button, i) => setPressed(button, i === room[surface]));
}

/** Fills a container with a button for every style, which changes the current room right away. */
export function fillStylePicker(container: HTMLElement, surface: Surface): void {
  const buttons = SWATCHES[surface].map(({ name, background }, i) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'swatch';
    button.title = name;
    button.setAttribute('aria-label', name);
    button.style.background = background;

    button.onclick = () => {
      room[surface] = i;
      paintBackground();
      saveGame();
      updateStylePicker(container, surface);
    };

    return button;
  });

  container.replaceChildren(...buttons);
  updateStylePicker(container, surface);
}
