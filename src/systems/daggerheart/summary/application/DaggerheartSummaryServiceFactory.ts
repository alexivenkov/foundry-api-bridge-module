import type { DaggerheartSummaryPort } from '@/systems/daggerheart/summary/domain';
import { DaggerheartSummaryService } from './DaggerheartSummaryService';

export interface DaggerheartSummaryServiceDependencies {
  readonly summary: DaggerheartSummaryPort;
}

export function createDaggerheartSummaryService(deps: DaggerheartSummaryServiceDependencies): DaggerheartSummaryService {
  return new DaggerheartSummaryService(deps.summary);
}
