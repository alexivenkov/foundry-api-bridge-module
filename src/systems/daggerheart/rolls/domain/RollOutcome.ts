import type { DaggerheartRollOutcome, DaggerheartTraitKey } from '@/systems/daggerheart/shared/domain';

/** A trait or reaction roll of one actor. */
export interface DaggerheartCheckOutcome extends DaggerheartRollOutcome {
  readonly actorId: string;
  readonly tokenId?: string;
  readonly actionType: 'action' | 'reaction';
  /** Characters only: adversaries roll a flat d20. */
  readonly trait?: DaggerheartTraitKey;
  /** The experiences added to the roll, by id. */
  readonly experiences: readonly { readonly id: string; readonly name: string; readonly value: number }[];
}
