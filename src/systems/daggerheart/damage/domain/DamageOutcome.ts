import type {
  DaggerheartDamageType,
  DaggerheartResourceState,
  DaggerheartSeverity
} from '@/systems/daggerheart/shared/domain';

export interface ApplyDamageOptions {
  readonly damage: number;
  readonly types: readonly DaggerheartDamageType[];
  /** Characters: armor slots to mark, each lowering the severity by one step. */
  readonly armorSlots: number;
  /** Characters: let the owner choose the reduction in the system's dialog instead. */
  readonly askPlayer: boolean;
}

export interface DaggerheartApplyDamageOutcome {
  readonly actorId: string;
  readonly tokenId?: string;
  /** false when a hook cancelled the damage, the owner gave no answer, or nothing changed. */
  readonly applied: boolean;
  readonly damage: number;
  /** After the actor's resistance, immunity and flat reduction. */
  readonly reducedDamage: number;
  /** The threshold the reduced damage reached, before armor or any other reduction. */
  readonly severity: DaggerheartSeverity;
  readonly hitPointsMarked: number;
  readonly stressMarked: number;
  readonly armorSlotsMarked: number;
  readonly before: DaggerheartResourceState;
  readonly after: DaggerheartResourceState;
}
