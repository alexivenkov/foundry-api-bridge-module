import type { DaggerheartActorTarget } from '@/systems/daggerheart/shared/domain';
import type { ApplyDamageOptions, DaggerheartApplyDamageOutcome } from '../DamageOutcome';

/** Outbound port for damage through `DhActor#takeDamage`. */
export interface DaggerheartDamagePort {
  applyDamage(target: DaggerheartActorTarget, options: ApplyDamageOptions): Promise<DaggerheartApplyDamageOutcome>;
}
