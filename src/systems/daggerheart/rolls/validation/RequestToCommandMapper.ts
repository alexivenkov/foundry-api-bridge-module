import { toActorTarget, toRollOptions } from '@/systems/daggerheart/shared/validation';
import type { RollCheckCommand } from '@/systems/daggerheart/rolls/application';
import type { RollReactionRequest } from './RollRequestSchemas';

export const RequestToCommandMapper = {
  /** A trait roll request is a reaction request whose trait is always set. */
  toRollCheckCommand(request: RollReactionRequest): RollCheckCommand {
    return {
      target: toActorTarget(request),
      request: {
        trait: request.trait,
        experiences: request.experiences ?? [],
        options: toRollOptions(request)
      }
    };
  }
};
