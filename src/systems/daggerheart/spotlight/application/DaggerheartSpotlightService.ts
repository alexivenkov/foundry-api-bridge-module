import type {
  DaggerheartSpotlightOutcome,
  DaggerheartSpotlightPort
} from '@/systems/daggerheart/spotlight/domain';
import type { SetSpotlightCommand } from './SpotlightCommands';

export class DaggerheartSpotlightService {
  constructor(private readonly spotlight: DaggerheartSpotlightPort) {}

  async setSpotlight(command: SetSpotlightCommand): Promise<DaggerheartSpotlightOutcome> {
    return this.spotlight.setSpotlight(command.request);
  }
}
