/** A part of something that takes long, which is short enough to do between two frames. */
export type Step = () => void;

/** Makes steps that each handle an equal part of a list. The list is only made once the first of them runs. */
export function splitIntoSteps<Item>(
  count: number,
  listItems: () => Item[],
  handleItems: (items: Item[]) => void,
): Step[] {
  let items: Item[] | null = null;

  return Array.from({ length: count }, (_value, i) => () => {
    items ??= listItems();
    handleItems(items.slice(Math.floor((i * items.length) / count), Math.floor(((i + 1) * items.length) / count)));
  });
}

/** Does steps until the time is up, in milliseconds, and at least one. Returns how many are done after that. */
export function runSteps(
  steps: Step[],
  doneCount: number,
  duration: number,
  getTime = () => performance.now(),
): number {
  const end = getTime() + duration;
  let count = doneCount;

  while (count < steps.length && (count === doneCount || getTime() < end)) {
    steps[count]();
    count++;
  }

  return count;
}
