import type { DaggerheartActorTarget } from '@/systems/daggerheart/shared/domain';
import type { ApplyDamageOptions } from '@/systems/daggerheart/damage/domain';

export interface ApplyDamageCommand {
  readonly target: DaggerheartActorTarget;
  readonly options: ApplyDamageOptions;
}
