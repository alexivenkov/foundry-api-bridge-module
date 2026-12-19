import type { DaggerheartApplyDamageOutcome, DaggerheartDamagePort } from '@/systems/daggerheart/damage/domain';
import type { ApplyDamageCommand } from './DamageCommands';

export class DaggerheartDamageService {
  constructor(private readonly damage: DaggerheartDamagePort) {}

  async applyDamage(command: ApplyDamageCommand): Promise<DaggerheartApplyDamageOutcome> {
    return this.damage.applyDamage(command.target, command.options);
  }
}
