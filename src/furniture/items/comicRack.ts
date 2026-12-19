import { COLOURS } from '../../drawing/palette';
import type { SolidDefinition } from '../definition';

const COVERS = ['#ffc94d', '#ff7a6b', '#4fd1b8', '#5ec8ff', '#f08bb8', '#7b6cf6'];

export default {
  name: 'Comic rack',
  category: 'work',
  searchWords: 'book reading library magazine',
  width: 1,
  depth: 1,
  build({ startShape, addBox, addMark }) {
    startShape();
    addBox(0.12, 0.08, 0, 0.62, 0.92, 4, COLOURS.darkWood, { bevel: 0.02 });
    startShape();
    addBox(0.12, 0.1, 4, 0.24, 0.9, 38, COLOURS.wood, { bevel: 0.02 });

    // Three shelves, each a bit further back than the one below
    [0.52, 0.43, 0.34].forEach((front, shelf) => {
      const bottom = 4 + shelf * 10;
      startShape();
      addBox(0.24, 0.1, bottom, front, 0.9, bottom + 2, COLOURS.darkWood);

      for (let i = 0; i < 3; i++) {
        const start = 0.14 + i * 0.25;
        const cover = COVERS[(shelf * 2 + i) % COVERS.length];
        const picture = COVERS[(shelf * 2 + i + 3) % COVERS.length];
        startShape();
        addBox(front - 0.08, start, bottom + 2, front - 0.04, start + 0.2, bottom + 9, cover);
        addMark({ x: front - 0.04, y: start + 0.1, z: bottom + 5 }, 2, 2, picture);
      }

      // Edge that keeps the comics in place
      startShape();
      addBox(front - 0.03, 0.1, bottom + 2, front, 0.9, bottom + 3, COLOURS.wood);
    });
  },
} satisfies SolidDefinition;
