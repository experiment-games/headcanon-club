// Drawing mixes thousands of colours, so this works with whole numbers instead of lists of channels.

function parseHex(hex: string): number {
  return parseInt(hex.slice(1), 16);
}

/** Blends one channel of two colours, which is at this many bits from the end. */
function mixChannel(from: number, to: number, amount: number, shift: number): number {
  const start = (from >> shift) & 255;
  const end = (to >> shift) & 255;

  return Math.max(0, Math.min(255, Math.round(start + (end - start) * amount))) << shift;
}

/** Blends two hex colours. An amount of 0 gives the first, 1 gives the second. */
export function mixColours(from: string, to: string, amount: number): string {
  const start = parseHex(from);
  const end = parseHex(to);
  const mixed =
    mixChannel(start, end, amount, 16) | mixChannel(start, end, amount, 8) | mixChannel(start, end, amount, 0);

  return '#' + mixed.toString(16).padStart(6, '0');
}

/** Lightens a colour for positive amounts and darkens it for negative ones. */
export function shadeColour(colour: string, amount: number): string {
  return amount >= 0 ? mixColours(colour, '#ffffff', amount) : mixColours(colour, '#0d0a24', -amount);
}

export function withAlpha(colour: string, alpha: number): string {
  const value = parseHex(colour);

  return `rgba(${value >> 16},${(value >> 8) & 255},${value & 255},${alpha})`;
}
