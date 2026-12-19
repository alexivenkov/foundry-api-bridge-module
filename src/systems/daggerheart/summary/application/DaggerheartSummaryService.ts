import type { DaggerheartActorSummary, DaggerheartSummaryPort } from '@/systems/daggerheart/summary/domain';
import type { GetActorSummaryCommand } from './SummaryCommands';

export class DaggerheartSummaryService {
  constructor(private readonly summary: DaggerheartSummaryPort) {}

  async getSummary(command: GetActorSummaryCommand): Promise<DaggerheartActorSummary> {
    return this.summary.getSummary(command.target);
  }
}
