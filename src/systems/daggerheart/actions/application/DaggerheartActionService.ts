import type { DaggerheartActionPort, DaggerheartUseActionOutcome } from '@/systems/daggerheart/actions/domain';
import type { UseActionCommand } from './ActionCommands';

export class DaggerheartActionService {
  constructor(private readonly actions: DaggerheartActionPort) {}

  async useAction(command: UseActionCommand): Promise<DaggerheartUseActionOutcome> {
    return this.actions.useAction(command.target, command.request);
  }
}
