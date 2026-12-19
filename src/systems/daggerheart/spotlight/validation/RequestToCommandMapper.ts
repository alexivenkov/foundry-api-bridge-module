import type { SetSpotlightCommand } from '@/systems/daggerheart/spotlight/application';
import type { SpotlightRequestData } from './SpotlightRequestSchema';

export const RequestToCommandMapper = {
  toSetSpotlightCommand(request: SpotlightRequestData): SetSpotlightCommand {
    return {
      request: {
        combatantId: request.combatantId,
        tokenId: request.tokenId,
        actorId: request.actorId,
        clear: request.clear ?? false
      }
    };
  }
};
