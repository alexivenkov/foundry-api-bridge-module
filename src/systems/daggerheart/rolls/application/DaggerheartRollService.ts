import type { DaggerheartCheckOutcome, DaggerheartRollPort } from '@/systems/daggerheart/rolls/domain';
import type { RollCheckCommand } from './RollCommands';

export class DaggerheartRollService {
  constructor(private readonly rolls: DaggerheartRollPort) {}

  async rollTrait(command: RollCheckCommand): Promise<DaggerheartCheckOutcome> {
    return this.rolls.rollAction(command.target, command.request);
  }

  async rollReaction(command: RollCheckCommand): Promise<DaggerheartCheckOutcome> {
    return this.rolls.rollReaction(command.target, command.request);
  }
}
