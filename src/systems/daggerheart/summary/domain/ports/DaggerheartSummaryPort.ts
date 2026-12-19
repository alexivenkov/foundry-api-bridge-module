import type { DaggerheartActorTarget } from '@/systems/daggerheart/shared/domain';
import type { DaggerheartActorSummary } from '../SummaryOutcome';

export interface DaggerheartSummaryPort {
  getSummary(target: DaggerheartActorTarget): Promise<DaggerheartActorSummary>;
}
