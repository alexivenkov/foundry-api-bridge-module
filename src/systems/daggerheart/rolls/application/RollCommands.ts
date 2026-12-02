import type { DaggerheartActorTarget } from '@/systems/daggerheart/shared/domain';
import type { DaggerheartCheckRequest } from '@/systems/daggerheart/rolls/domain';

/** Trait rolls and reaction rolls share one shape; a trait roll always names its trait. */
export interface RollCheckCommand {
  readonly target: DaggerheartActorTarget;
  readonly request: DaggerheartCheckRequest;
}
