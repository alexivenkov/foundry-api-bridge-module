function escapeForPattern(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * The name of the next unlinked token of an actor whose prototype appends a
 * number, picked as `Actor#getTokenDocument` picks it (13.351, 14.371): the
 * lowest number no token of the actor on the scene carries after this name.
 */
export function numberedTokenName(name: string, namesOnScene: readonly string[]): string {
  const numbered = new RegExp(`^${escapeForPattern(name)} \\((\\d+)\\)$`);
  const taken = new Set(namesOnScene.map((placed) => Number(numbered.exec(placed)?.[1] ?? 0)));
  let number = 1;
  while (taken.has(number)) {
    number += 1;
  }
  return `${name} (${String(number)})`;
}
