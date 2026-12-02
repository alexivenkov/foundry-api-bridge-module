import type { FoundryDhAction, FoundryDhGame, FoundryDhItem } from './foundryDaggerheartTypes';

export interface DescribedAction {
  readonly id: string;
  readonly name: string;
  readonly type: string;
}

/** The actions an item offers on its actor: `actionsList` is an array for weapons and a collection otherwise. */
export function actionsOf(item: FoundryDhItem): FoundryDhAction[] {
  const list = item.system.actionsList;
  return list === undefined ? [] : Array.from(list);
}

/** Built-in actions keep a localization key as their name; the system localizes it wherever it shows one. */
export function describeAction(game: FoundryDhGame, action: FoundryDhAction): DescribedAction {
  return {
    id: action.id,
    name: game.i18n?.localize(action.name) ?? action.name,
    type: action.type ?? ''
  };
}
