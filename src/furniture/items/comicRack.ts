import { COLOURS } from '../../drawing/palette';
import type { SolidDefinition } from '../definition';

export default {
  name: 'Comic rack',
  category: 'work',
  searchWords: 'book reading library magazine',
  width: 1,
  depth: 1,
  build({ addBox }) {
    addBox(0.12, 0.1, 0, 0.6, 0.9, 4, COLOURS.darkWood);
    addBox(0.12, 0.1, 4, 0.24, 0.9, 36, COLOURS.wood);

    const covers = ['#ffc94d', '#ff7a6b', '#4fd1b8', '#5ec8ff', '#f08bb8', '#7b6cf6'];

    // Three shelves, each a bit further back than the one below
    [0.5, 0.42, 0.34].forEach((front, shelf) => {
      const bottom = 4 + shelf * 10;
      addBox(0.24, 0.1, bottom, front, 0.9, bottom + 2, COLOURS.darkWood);

      for (let i = 0; i < 3; i++) {
        const start = 0.14 + i * 0.25;
        const cover = covers[(shelf * 2 + i) % covers.length];
        addBox(front - 0.08, start, bottom + 2, front - 0.04, start + 0.2, bottom + 9, cover);
      }
    });
  },
} satisfies SolidDefinition;
