/** Orders parts so that each is drawn after everything behind it. */
export function sortBackToFront<Part>(parts: Part[], isBehind: (part: Part, other: Part) => boolean): Part[] {
  const remaining = [...parts];
  const sorted: Part[] = [];

  while (remaining.length) {
    const nextIndex = remaining.findIndex(
      (part) => !remaining.some((other) => other !== part && isBehind(other, part) && !isBehind(part, other)),
    );

    // Parts that are behind each other in a circle have no right order, so take the first one.
    sorted.push(...remaining.splice(Math.max(0, nextIndex), 1));
  }

  return sorted;
}
