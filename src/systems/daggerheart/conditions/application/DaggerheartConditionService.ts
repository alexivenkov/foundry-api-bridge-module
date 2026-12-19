import type {
  DaggerheartConditionPort,
  DaggerheartSetConditionOutcome
} from '@/systems/daggerheart/conditions/domain';
import type { SetConditionCommand } from './ConditionCommands';

export class DaggerheartConditionService {
  constructor(private readonly conditions: DaggerheartConditionPort) {}

  async setCondition(command: SetConditionCommand): Promise<DaggerheartSetConditionOutcome> {
    return this.conditions.setCondition(command.target, command.condition, command.active);
  }
}
