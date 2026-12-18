import { COLOURS } from '../../drawing/palette';
import type { WallDefinition } from '../definition';

export default {
  name: 'Painting',
  category: 'walls',
  searchWords: 'picture art',
  isOnWall: true,
  width: 0,
  depth: 2,
  bottom: 42,
  top: 66,
  draw(wall) {
    wall.fill(0.1, 1.9, 42, 66, COLOURS.darkWood);
    wall.fill(0.2, 1.8, 44, 64, '#f6efe2');
    wall.fill(0.3, 1.7, 46, 62, '#7fd0d8');
    wall.fill(0.3, 1.7, 46, 52, '#2f6f8f');
    wall.fill(0.9, 1.7, 46, 55, '#3f9a5a');
    wall.fill(0.55, 0.8, 56, 60, '#ffc94d');
  },
} satisfies WallDefinition;
