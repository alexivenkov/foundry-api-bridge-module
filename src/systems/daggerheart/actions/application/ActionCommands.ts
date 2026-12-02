import type { DaggerheartActorTarget } from '@/systems/daggerheart/shared/domain';
import type { UseActionRequest } from '@/systems/daggerheart/actions/domain';

export interface UseActionCommand {
  readonly target: DaggerheartActorTarget;
  readonly request: UseActionRequest;
}
