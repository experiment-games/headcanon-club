function hexToRgb(hex: string): number[] {
  const value = parseInt(hex.slice(1), 16);

  return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
}

function channelToHex(channel: number): string {
  const value = Math.max(0, Math.min(255, Math.round(channel)));

  return value.toString(16).padStart(2, '0');
}

/** Blends two hex colours. An amount of 0 gives the first, 1 gives the second. */
export function mixColours(from: string, to: string, amount: number): string {
  const target = hexToRgb(to);
  const channels = hexToRgb(from).map((channel, i) => channel + (target[i] - channel) * amount);

  return '#' + channels.map(channelToHex).join('');
}

/** Lightens a colour for positive amounts and darkens it for negative ones. */
export function shadeColour(colour: string, amount: number): string {
  return amount >= 0 ? mixColours(colour, '#ffffff', amount) : mixColours(colour, '#0d0a24', -amount);
}

export function withAlpha(colour: string, alpha: number): string {
  const [red, green, blue] = hexToRgb(colour);

  return `rgba(${red},${green},${blue},${alpha})`;
}
