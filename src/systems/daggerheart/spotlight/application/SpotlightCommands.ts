import type { SpotlightRequest } from '@/systems/daggerheart/spotlight/domain';

export interface SetSpotlightCommand {
  readonly request: SpotlightRequest;
}
