/** Groups in first-appearance order of key; each group keeps input order. */
export function groupInOrder<T>(
  items: readonly T[],
  key: (item: T) => string,
): Array<[string, T[]]> {
  const groups = new Map<string, T[]>();
  for (const item of items) {
    const k = key(item);
    const group = groups.get(k);
    if (group) group.push(item);
    else groups.set(k, [item]);
  }
  return [...groups.entries()];
}

/** New array, stable-sorted by group size descending (ties keep first-appearance order). */
export function sortByCountDesc<T>(groups: readonly [string, T[]][]): Array<[string, T[]]> {
  return [...groups].sort((a, b) => b[1].length - a[1].length);
}
