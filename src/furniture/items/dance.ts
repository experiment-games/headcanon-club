import { mixColours, shadeColour } from '../../drawing/colour';
import type { FloorSurface } from '../../drawing/floors';
import { DANCE_COLOURS } from '../../drawing/palette';
import type { Point } from '../../types';
import type { FlatDefinition, Surroundings } from '../definition';

function pickColour(tile: Point, step: number): string {
  return DANCE_COLOURS[(tile.x * 3 + tile.y * 5 + step) % DANCE_COLOURS.length];
}

/** The colour of a tile while there is music, which is the brightest right on the beat. When it is calm, it stays as it is. */
function getLitColour(tile: Point, { beat, isCalm }: Surroundings): string {
  return isCalm ? pickColour(tile, 0) : shadeColour(pickColour(tile, Math.floor(beat)), (1 - (beat % 1)) * 0.3);
}

function drawTile({ fill }: FloorSurface, colour: string, isLit: boolean): void {
  const edgeColour = isLit ? colour : mixColours(colour, '#2a2740', 0.62);
  const middleColour = isLit ? shadeColour(colour, 0.3) : mixColours(colour, '#2a2740', 0.5);
  fill(0, '#1b1730');
  fill(0.07, edgeColour);
  fill(0.3, middleColour);
}

export default {
  category: 'fun',
  width: 1,
  depth: 1,
  isFlat: true,
  isDanceFloor: true,
  getLight(tile, surroundings) {
    if (!surroundings.musicOn) {
      return null;
    }

    return { z: 0, radius: 24, colour: getLitColour(tile, surroundings), intensity: 0.5, glowOnly: true };
  },
  draw(floor, surroundings) {
    const { tile } = floor;

    if (!tile) {
      drawTile(floor, DANCE_COLOURS[0], true);
    } else if (!surroundings.musicOn) {
      drawTile(floor, pickColour(tile, 0), false);
    }
  },
  drawMoving(floor, surroundings) {
    if (floor.tile && surroundings.musicOn) {
      drawTile(floor, getLitColour(floor.tile, surroundings), true);
    }
  },
} satisfies FlatDefinition;
