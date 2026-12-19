import type { FoundryPf1Item } from './foundryPf1Types';

/**
 * The item's actions as `{ id, name }`. Prefers the prepared `item.actions`
 * collection (pf1 11 and 12); falls back to the stored data, an array on
 * pf1 11 and an id-keyed record on pf1 12.
 */
export function actionsOf(item: FoundryPf1Item): { id: string; name: string }[] {
  if (item.actions) {
    return item.actions.contents.map((action) => ({ id: action.id, name: action.name ?? '' }));
  }
  return Object.values(item.system.actions ?? {}).map((action) => ({ id: action._id ?? '', name: action.name ?? '' }));
}
