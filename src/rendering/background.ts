import { ROOM_DEPTH, ROOM_WIDTH, WALL_HEIGHT } from '../config';
import { shadeColour } from '../drawing/colour';
import { COLOURS, type FloorStyle, FLOORS, WALLS, type WallStyle } from '../drawing/palette';
import { drawLine, fillPolygon } from '../drawing/pixels';
import type { Context2D, Vector } from '../types';
import { room } from '../world/state';
import { backgroundCanvas, backgroundContext } from './canvases';
import { toScreen, view } from './view';
import { fillWall, toWallScreen, type WallSide } from './walls';
import { drawWindowFrames } from './windows';

const PANELLING_HEIGHT = 22;
const FLOOR_THICKNESS = 6;

/** Letters of the neon sign, with a 1 for every lit dot. */
const NEON_LETTERS: Record<string, string[]> = {
  L: ['1000', '1000', '1000', '1000', '1111'],
  O: ['0110', '1001', '1001', '1001', '0110'],
  F: ['1111', '1000', '1110', '1000', '1000'],
  T: ['111', '010', '010', '010', '010'],
  Y: ['101', '101', '010', '010', '010'],
};

/** The left wall gets less light than the right one. */
function shadeWall(side: WallSide, colour: string): string {
  return side === 'left' ? shadeColour(colour, -0.12) : colour;
}

function drawWall(context: Context2D, side: WallSide, style: WallStyle): void {
  const length = side === 'left' ? ROOM_DEPTH : ROOM_WIDTH;
  const colour = shadeWall(side, style.colour);
  const panellingGap = shadeColour(style.panelling, side === 'left' ? -0.22 : -0.1);
  const skirtingBoard = shadeColour(style.panelling, side === 'left' ? -0.4 : -0.3);
  const trim = shadeWall(side, style.trim);

  fillWall(context, side, 0, length, 0, WALL_HEIGHT, colour);

  // Wallpaper stripes
  for (let i = 0; i < length * 2; i++) {
    fillWall(context, side, i / 2 + 0.125, i / 2 + 0.375, 24, WALL_HEIGHT - 3, shadeColour(colour, -0.07));
  }

  // Panelling
  fillWall(context, side, 0, length, 0, PANELLING_HEIGHT, shadeWall(side, style.panelling));

  for (let i = 0; i < length; i++) {
    fillWall(context, side, i + 0.47, i + 0.53, 4, PANELLING_HEIGHT, panellingGap);
  }

  fillWall(context, side, 0, length, PANELLING_HEIGHT, PANELLING_HEIGHT + 2, trim);
  fillWall(context, side, 0, length, 0, 4, skirtingBoard);
  fillWall(context, side, 0, length, WALL_HEIGHT - 3, WALL_HEIGHT, trim);
}

function offsetPoint([x, y]: Vector, offsetX: number, offsetY: number): Vector {
  return [x + offsetX, y + offsetY];
}

/** Draws the thickness of the walls: along the top, and at both ends. */
function drawWallEdges(context: Context2D, style: WallStyle): void {
  const corner = toWallScreen('left', 0, WALL_HEIGHT);
  const leftEnd = toWallScreen('left', ROOM_DEPTH, WALL_HEIGHT);
  const rightEnd = toWallScreen('right', ROOM_WIDTH, WALL_HEIGHT);
  const leftBottom = toWallScreen('left', ROOM_DEPTH, 0);
  const rightBottom = toWallScreen('right', ROOM_WIDTH, 0);
  const topColour = shadeColour(style.colour, 0.3);

  fillPolygon(context, [corner, leftEnd, offsetPoint(leftEnd, -4, -2), offsetPoint(corner, -4, -2)], topColour);
  fillPolygon(context, [corner, rightEnd, offsetPoint(rightEnd, 4, -2), offsetPoint(corner, 4, -2)], topColour);
  fillPolygon(
    context,
    [corner, offsetPoint(corner, -4, -2), offsetPoint(corner, 0, -4), offsetPoint(corner, 4, -2)],
    topColour,
  );
  fillPolygon(
    context,
    [leftBottom, leftEnd, offsetPoint(leftEnd, -4, -2), offsetPoint(leftBottom, -4, -2)],
    shadeColour(shadeWall('left', style.colour), -0.3),
  );
  fillPolygon(
    context,
    [rightBottom, rightEnd, offsetPoint(rightEnd, 4, -2), offsetPoint(rightBottom, 4, -2)],
    shadeColour(style.colour, -0.35),
  );
}

function drawDoor(context: Context2D, style: WallStyle): void {
  fillWall(context, 'left', 4.92, 6.08, 0, 57, shadeColour(style.trim, -0.1));
  fillWall(context, 'left', 5.05, 5.95, 0, 53, '#15122b');
  fillWall(context, 'left', 5.05, 5.95, 0, 3, '#3a3566');
}

function drawNeonSign(context: Context2D): void {
  fillWall(context, 'right', 4.55, 7.25, 45, 63, '#1d1938');
  fillWall(context, 'right', 4.62, 7.18, 46, 62, '#2a2550');
  let letterStart = 4.82;

  for (const letter of 'LOFTY') {
    const rows = NEON_LETTERS[letter];

    rows.forEach((row, rowIndex) => {
      [...row].forEach((dot, columnIndex) => {
        if (dot === '1') {
          const [x, y] = toWallScreen('right', letterStart + columnIndex * 0.125, 59 - rowIndex * 2);
          context.fillStyle = '#b8336f';
          context.fillRect(Math.round(x), Math.round(y) + 1, 2, 2);
          context.fillStyle = '#ff8fc0';
          context.fillRect(Math.round(x), Math.round(y), 2, 2);
        }
      });
    });

    letterStart += rows[0].length * 0.125 + 0.14;
  }
}

function drawPainting(context: Context2D): void {
  fillWall(context, 'left', 1.2, 3, 42, 66, COLOURS.darkWood);
  fillWall(context, 'left', 1.3, 2.9, 44, 64, '#f6efe2');
  fillWall(context, 'left', 1.4, 2.8, 46, 62, '#7fd0d8');
  fillWall(context, 'left', 1.4, 2.8, 46, 52, '#2f6f8f');
  fillWall(context, 'left', 1.4, 2.2, 46, 55, '#3f9a5a');
  fillWall(context, 'left', 2.3, 2.55, 56, 60, '#ffc94d');
}

function drawFloorTile(context: Context2D, tileX: number, tileY: number, style: FloorStyle): void {
  const top = toScreen(tileX, tileY);
  const outline = [top, offsetPoint(top, 16, 8), offsetPoint(top, 0, 16), offsetPoint(top, -16, 8)];
  const surface = [offsetPoint(top, 0, 1), offsetPoint(top, 14, 8), offsetPoint(top, 0, 15), offsetPoint(top, -14, 8)];

  fillPolygon(context, outline, style.line);
  fillPolygon(context, surface, (tileX + tileY) % 2 ? style.oddTile : style.evenTile);

  if (style.seam) {
    drawLine(context, offsetPoint(top, -7, 5), offsetPoint(top, 6, 11), style.seam);
  }
}

function drawFloor(context: Context2D, style: FloorStyle): void {
  for (let y = 0; y < ROOM_DEPTH; y++) {
    for (let x = 0; x < ROOM_WIDTH; x++) {
      drawFloorTile(context, x, y, style);
    }
  }

  const leftCorner = toScreen(0, ROOM_DEPTH);
  const frontCorner = toScreen(ROOM_WIDTH, ROOM_DEPTH);
  const rightCorner = toScreen(ROOM_WIDTH, 0);
  const lower = (point: Vector) => offsetPoint(point, 0, FLOOR_THICKNESS);

  fillPolygon(context, [leftCorner, frontCorner, lower(frontCorner), lower(leftCorner)], shadeColour(style.line, -0.2));
  fillPolygon(
    context,
    [rightCorner, frontCorner, lower(frontCorner), lower(rightCorner)],
    shadeColour(style.line, -0.42),
  );
}

/** Repaints the walls and floor. Only needed after a resize or a change of style. */
export function drawBackground(): void {
  const context = backgroundContext;
  const wallStyle = WALLS[room.wall];
  backgroundCanvas.width = view.width;
  backgroundCanvas.height = view.height;

  drawWall(context, 'left', wallStyle);
  drawWall(context, 'right', wallStyle);
  drawWallEdges(context, wallStyle);
  drawDoor(context, wallStyle);
  drawWindowFrames(context, wallStyle.trim);
  drawNeonSign(context);
  drawPainting(context);
  drawFloor(context, FLOORS[room.floor]);
}
