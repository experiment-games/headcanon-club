import { mixColours, shadeColour } from '../../drawing/colour';
import { DANCE_COLOURS } from '../../drawing/palette';
import type { Point } from '../../types';
import type { FlatDefinition, Surroundings } from '../definition';

function getDanceTileColour(tile: Point, { musicOn, beat }: Surroundings): string {
  const step = musicOn ? Math.floor(beat) : 0;
  const colour = DANCE_COLOURS[(tile.x * 3 + tile.y * 5 + step) % DANCE_COLOURS.length];

  return musicOn ? shadeColour(colour, (1 - (beat % 1)) * 0.3) : colour;
}

export default {
  name: 'Dance floor',
  category: 'fun',
  searchWords: 'disco tile party music',
  width: 1,
  depth: 1,
  isFlat: true,
  isDanceFloor: true,
  getLight(tile, surroundings) {
    if (!surroundings.musicOn) {
      return null;
    }

    return { z: 0, radius: 24, colour: getDanceTileColour(tile, surroundings), intensity: 0.5, glowOnly: true };
  },
  draw({ tile, fill }, surroundings) {
    const isLit = surroundings.musicOn || !tile;
    const colour = tile ? getDanceTileColour(tile, surroundings) : DANCE_COLOURS[0];
    const edgeColour = isLit ? colour : mixColours(colour, '#2a2740', 0.62);
    const middleColour = isLit ? shadeColour(colour, 0.3) : mixColours(colour, '#2a2740', 0.5);
    fill(0, '#1b1730');
    fill(0.07, edgeColour);
    fill(0.3, middleColour);
  },
} satisfies FlatDefinition;
