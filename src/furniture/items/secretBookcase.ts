import { playSlide } from '../../sound';
import type { SolidDefinition } from '../definition';
import { addCog, INVENTOR } from '../inventorShape';

const WOOD = '#8a5230';
const FRONT_WOOD = '#a5683a';
const HEIGHT = 46;
const SHELVES = [4, 18, 32];
const SHELF_THICKNESS = 4;
const BOOK_COLOURS = ['#e4503f', '#2fa59a', '#ffc94d', '#5f7fe0', '#c77ae6', '#6cc873', '#ee8a3c', '#f8ecd2'];
const BOOKS_PER_SHELF = 6;
const SHELF_WIDTH = 0.76;

/** Sunk into the floor, so that people can walk over it. */
const OPEN = 1;

export default {
  name: 'Secret bookcase',
  category: 'machines',
  searchWords: 'wire spark door hidden passage open shelf books',
  width: 1,
  depth: 1,
  stateCount: 2,
  openState: OPEN,
  interaction: {
    use({ furniture }) {
      const isOpening = furniture.state !== OPEN;
      furniture.state = isOpening ? OPEN : 0;
      playSlide(isOpening ? 240 : 110, isOpening ? 110 : 240, 0.35);
    },
  },
  build(shapes, state) {
    const { startShape, addBox, addMark, turnParts } = shapes;

    if (state === OPEN) {
      startShape();
      addBox(0.02, 0.02, 0, 0.98, 0.98, 0.8, INVENTOR.brass);
      startShape();
      addBox(0.1, 0.1, 0.8, 0.9, 0.9, 1.2, WOOD);

      return;
    }

    startShape();
    addBox(0.04, 0.02, 0, 0.12, 0.98, HEIGHT, WOOD);

    // The back gives the secret away: rails and the cog that lets the case sink into the floor
    startShape();
    addBox(0.02, 0.06, 6, 0.04, 0.94, 9, INVENTOR.steel);
    addBox(0.02, 0.06, HEIGHT - 12, 0.04, 0.94, HEIGHT - 9, INVENTOR.steel);
    turnParts({ x: 0.03, y: 0.5, z: HEIGHT / 2 }, { twist: 180 }, () =>
      addCog(
        shapes,
        { x: 0.03, y: 0.5, z: HEIGHT / 2 },
        { radius: 0.22, thickness: 0.05, toothCount: 8, colour: INVENTOR.brass },
      ),
    );

    for (const y of [0.02, 0.9]) {
      startShape();
      addBox(0.04, y, 0, 0.94, y + 0.08, HEIGHT, FRONT_WOOD);
    }

    startShape();
    addBox(0.02, 0, HEIGHT, 0.96, 1, HEIGHT + 3, FRONT_WOOD, { bevel: 0.03 });
    addMark({ x: 0.96, y: 0.5, z: HEIGHT + 1.5 }, 3, 1, INVENTOR.paleBrass);

    SHELVES.forEach((z, shelf) => {
      startShape();
      addBox(0.12, 0.1, z - SHELF_THICKNESS, 0.92, 0.9, z, FRONT_WOOD);

      for (let i = 0; i < BOOKS_PER_SHELF; i++) {
        const book = shelf * 5 + i;
        const y = 0.12 + (i * SHELF_WIDTH) / BOOKS_PER_SHELF;
        startShape();
        addBox(0.3, y, z, 0.82, y + 0.12, z + 7 + ((book * 2) % 3), BOOK_COLOURS[book % BOOK_COLOURS.length]);
      }
    });
  },
} satisfies SolidDefinition;
