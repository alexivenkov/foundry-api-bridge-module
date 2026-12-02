import type {
  DaggerheartFearOutcome,
  DaggerheartModifyResourcesOutcome,
  DaggerheartResourcePort
} from '@/systems/daggerheart/resources/domain';
import type { FearCommand, ModifyResourcesCommand } from './ResourceCommands';

export class DaggerheartResourceService {
  constructor(private readonly resources: DaggerheartResourcePort) {}

  async modifyResources(command: ModifyResourcesCommand): Promise<DaggerheartModifyResourcesOutcome> {
    return this.resources.modifyResources(command.target, command.deltas);
  }

  async fear(command: FearCommand): Promise<DaggerheartFearOutcome> {
    return this.resources.fear(command.action, command.amount);
  }
}
