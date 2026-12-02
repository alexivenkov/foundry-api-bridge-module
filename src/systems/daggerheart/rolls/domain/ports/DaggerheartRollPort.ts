import type {
  DaggerheartActorTarget,
  DaggerheartRollOptions,
  DaggerheartTraitKey
} from '@/systems/daggerheart/shared/domain';
import type { DaggerheartCheckOutcome } from '../RollOutcome';

export interface DaggerheartCheckRequest {
  /** Required for characters, refused for every other actor type. */
  readonly trait: DaggerheartTraitKey | undefined;
  /** Experience ids or names of the actor. */
  readonly experiences: readonly string[];
  readonly options: DaggerheartRollOptions;
}

/**
 * Outbound port for the system's main rolls through `actor.rollTrait` and
 * `actor.diceRoll`, with the configuration dialog skipped.
 */
export interface DaggerheartRollPort {
  rollAction(target: DaggerheartActorTarget, request: DaggerheartCheckRequest): Promise<DaggerheartCheckOutcome>;
  rollReaction(target: DaggerheartActorTarget, request: DaggerheartCheckRequest): Promise<DaggerheartCheckOutcome>;
}
