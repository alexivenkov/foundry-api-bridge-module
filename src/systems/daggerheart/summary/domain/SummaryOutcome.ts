import type { DaggerheartResourceState, DaggerheartTraitKey } from '@/systems/daggerheart/shared/domain';

export interface DaggerheartActionSummary {
  readonly id: string;
  readonly name: string;
  readonly type: string;
}

export interface DaggerheartItemSummary {
  readonly id: string;
  readonly name: string;
  readonly type: string;
  /** Weapons and armor. */
  readonly equipped?: boolean;
  /** Domain cards. */
  readonly inVault?: boolean;
  readonly actions: readonly DaggerheartActionSummary[];
}

/** The sheet as the system prepared it; fields an actor type lacks are null or empty. */
export interface DaggerheartActorSummary {
  readonly actorId: string;
  readonly tokenId?: string;
  readonly name: string;
  readonly type: string;
  readonly level: number | null;
  readonly tier: number | null;
  /** Characters only. */
  readonly traits: Partial<Record<DaggerheartTraitKey, number>>;
  readonly evasion: number | null;
  readonly proficiency: number | null;
  /** Adversaries: the number attacks against it must meet. */
  readonly difficulty: number | null;
  readonly adversaryType: string | null;
  readonly damageThresholds: { readonly major: number | null; readonly severe: number | null } | null;
  readonly resources: DaggerheartResourceState;
  readonly experiences: readonly { readonly id: string; readonly name: string; readonly value: number }[];
  readonly conditions: readonly string[];
  /** The actor's own attack, usable with `daggerheart/use-action` `{ attack: true }`. */
  readonly attack: DaggerheartActionSummary | null;
  /** Every item that offers at least one action on this actor. */
  readonly items: readonly DaggerheartItemSummary[];
}
