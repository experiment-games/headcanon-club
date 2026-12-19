import { shadeColour } from '../../drawing/colour';
import { COLOURS } from '../../drawing/palette';
import type { WallDefinition } from '../definition';

export default {
  name: 'Painting',
  category: 'walls',
  searchWords: 'picture art',
  isOnWall: true,
  width: 0,
  depth: 2,
  bottom: 41,
  top: 67,
  draw(wall) {
    // Frame, with light on its upper edge
    wall.fill(0.04, 1.96, 41, 67, shadeColour(COLOURS.darkWood, -0.6));
    wall.fill(0.1, 1.9, 42, 66, COLOURS.darkWood);
    wall.fill(0.1, 1.9, 65, 66, shadeColour(COLOURS.wood, 0.25));
    wall.fill(0.1, 1.9, 42, 43, shadeColour(COLOURS.darkWood, -0.3));
    wall.fill(0.2, 1.8, 44, 64, '#f6efe2');

    // Sun above hills by the sea
    wall.fill(0.3, 1.7, 46, 62, '#7fd0d8');
    wall.fill(0.3, 1.7, 57, 62, '#a6e2e2');
    wall.fill(0.55, 0.8, 56, 60, '#ffc94d');
    wall.fill(0.3, 1.7, 46, 52, '#2f6f8f');
    wall.fill(0.45, 0.8, 49, 50, '#5fa8bf');
    wall.fill(0.9, 1.7, 46, 53, '#3f9a5a');
    wall.fill(1.1, 1.6, 53, 55, '#55b36c');
  },
} satisfies WallDefinition;
