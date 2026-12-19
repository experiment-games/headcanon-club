import { shadeColour, withAlpha } from '../../drawing/colour';
import { fillEllipse } from '../../drawing/pixels';
import { drawRows, fill, isDithered } from '../../drawing/paint';
import { createRandom } from '../../random';
import type { Context2D } from '../../types';
import { WATER } from './lake';
import { createLakeLayer, dim, listColumns, type Setting } from './paint';

// The ground below the bed of the lake, with what has been in it for a very long time. There is only space for it on a
// screen that is higher than wide, where the player has their thumb.

/** From the top down. Each starts this far below the bed, and has a wavy edge. */
const LAYERS = [
  { start: 0, colour: '#96705a' },
  { start: 26, colour: '#7b5560' },
  { start: 66, colour: '#5f4765' },
  { start: 118, colour: '#493b62' },
  { start: 184, colour: '#383056' },
  { start: 262, colour: '#2b264a' },
];

const EDGE_HEIGHT = 5;

const STONE_COUNT = 190;
const STONES_DEPTH = 340;

const FISH_FOSSIL = [
  '.......b.b.b.......',
  'b......b.b.b..bbb..',
  'bb...b.b.b.b.bbbbb.',
  '.bb..b.b.b.b.bb.bbb',
  '..bbbbbbbbbbbbbbbbb',
  '.bb..b.b.b.b.bbbb..',
  'bb...b.b.b.b.bbbbb.',
  'b......b.b.b..bbb..',
  '.......b.b.b.......',
];

const FOSSILS = [
  { x: 78, y: 46, kind: 'shell' },
  { x: 196, y: 60, kind: 'fish' },
  { x: 112, y: 92, kind: 'fish' },
  { x: 232, y: 108, kind: 'shell' },
  { x: 62, y: 146, kind: 'shell' },
  { x: 178, y: 158, kind: 'shell' },
  { x: 92, y: 204, kind: 'fish' },
  { x: 222, y: 222, kind: 'shell' },
];

/** Where a layer starts at this place, in pixels from the surface of the water. */
function getLayerTop(x: number, index: number): number {
  const wave = index ? Math.sin(x * 0.045 + index * 2) * 4 + Math.sin(x * 0.13 + index) * 1.6 : 0;

  return WATER.depth + LAYERS[index].start + Math.round(wave);
}

function drawLayers(context: Context2D, setting: Setting): void {
  const bottom = setting.view.top + setting.view.height;

  LAYERS.forEach(({ colour }, index) => {
    const layerColour = dim(colour, setting, 0.3);
    const edgeColour = shadeColour(layerColour, 0.22);

    for (const x of listColumns(setting)) {
      const layerTop = getLayerTop(x, index);
      fill(context, x, layerTop, 1, Math.max(0, bottom - layerTop), layerColour);
      fill(context, x, layerTop, 1, 1, edgeColour);

      // Some of the light edge crumbles into what is below it.
      for (let i = 1; i < EDGE_HEIGHT; i++) {
        if (isDithered(x, layerTop + i, 0.6 - i / EDGE_HEIGHT)) {
          fill(context, x, layerTop + i, 1, 1, edgeColour);
        }
      }
    }
  });
}

/** The colour of the ground at a place, to draw something in it that doesn't stand out much. */
function getGroundColour(x: number, y: number, setting: Setting): string {
  const index = LAYERS.findLastIndex((_layer, i) => y >= getLayerTop(x, i));

  return dim(LAYERS[Math.max(0, index)].colour, setting, 0.3);
}

function drawStones(context: Context2D, setting: Setting): void {
  const random = createRandom(61);

  for (let i = 0; i < STONE_COUNT; i++) {
    const x = -170 + Math.floor(random() * 620);
    const y = WATER.depth + 8 + Math.floor(random() * STONES_DEPTH);
    const radius = 1 + Math.floor(random() ** 2 * 5);
    const colour = shadeColour(getGroundColour(x, y, setting), random() < 0.5 ? 0.2 : -0.2);
    fillEllipse(context, x, y + 1, radius + 2, radius, shadeColour(colour, -0.35));
    fillEllipse(context, x, y, radius + 1, radius, colour);
    fill(context, x - radius + 1, y - Math.floor(radius / 2), radius, 1, shadeColour(colour, 0.25));
  }
}

/** The shell of an ammonite, which is a spiral. */
function drawShell(context: Context2D, x: number, y: number, colour: string): void {
  fillEllipse(context, x + 1, y + 1, 11, 10, shadeColour(colour, -0.5));

  for (let angle = 0; angle < Math.PI * 5; angle += 0.09) {
    const distance = 1 + angle * 0.52;
    fill(context, x + Math.cos(angle) * distance, y + Math.sin(angle) * distance * 0.9, 2, 2, colour);
  }
}

function drawFossils(context: Context2D, setting: Setting): void {
  for (const { x, y: depth, kind } of FOSSILS) {
    const y = WATER.depth + depth;
    const colour = shadeColour(getGroundColour(x, y, setting), 0.42);

    if (kind === 'shell') {
      drawShell(context, x, y, colour);
    } else {
      fillEllipse(context, x + 9, y + 4, 13, 7, withAlpha('#1b1730', 0.22));
      drawRows(context, FISH_FOSSIL, { b: colour }, { x, y });
    }
  }
}

const drawStillGround = createLakeLayer((context, setting) => {
  drawLayers(context, setting);
  drawStones(context, setting);
  drawFossils(context, setting);
});

export function drawGround(context: Context2D, setting: Setting): void {
  if (setting.view.top + setting.view.height > WATER.depth) {
    drawStillGround(context, setting);
  }
}
