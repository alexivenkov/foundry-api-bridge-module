import type { DaggerheartAdvantageMode, DaggerheartRollOutcome } from '@/systems/daggerheart/shared/domain';

export interface UseActionRequest {
  /** Item id or name. Undefined with `attack`. */
  readonly item: string | undefined;
  /** Action id or name; needed when the item offers several. */
  readonly action: string | undefined;
  /** The actor's own attack: an adversary's attack, a character's unarmed strike. */
  readonly attack: boolean;
  readonly advantage: DaggerheartAdvantageMode | undefined;
  /** Roll the damage even when the system's damage automation is off. */
  readonly rollDamage: boolean;
  readonly applyResources: boolean;
  readonly showInChat: boolean;
}

export interface DaggerheartActionTargetOutcome {
  readonly tokenId: string;
  readonly name: string;
  /** The target's difficulty (adversaries) or evasion (characters). */
  readonly difficulty?: number;
  readonly hit: boolean;
}

export interface DaggerheartActionDamageOutcome {
  readonly total: number;
  readonly formula: string;
  readonly types: readonly string[];
}

export interface DaggerheartUseActionOutcome {
  readonly actorId: string;
  readonly tokenId?: string;
  readonly item?: { readonly id: string; readonly name: string; readonly type: string };
  readonly action: { readonly id: string; readonly name: string; readonly type: string };
  /** Absent for an action without a roll. */
  readonly roll?: DaggerheartRollOutcome;
  /** The GM's targets the system aimed the action at. */
  readonly targets: readonly DaggerheartActionTargetOutcome[];
  /** Rolled, not applied: `daggerheart/apply-damage` applies it per target. */
  readonly damage?: DaggerheartActionDamageOutcome;
  readonly messageId?: string;
}
