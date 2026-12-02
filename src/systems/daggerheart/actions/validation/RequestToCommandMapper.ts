import { toActorTarget } from '@/systems/daggerheart/shared/validation';
import type { UseActionCommand } from '@/systems/daggerheart/actions/application';
import type { UseActionRequestData } from './ActionRequestSchema';

export const RequestToCommandMapper = {
  toUseActionCommand(request: UseActionRequestData): UseActionCommand {
    return {
      target: toActorTarget(request),
      request: {
        item: request.item,
        action: request.action,
        attack: request.attack ?? false,
        advantage: request.advantage,
        rollDamage: request.rollDamage ?? false,
        applyResources: request.applyResources ?? true,
        showInChat: request.showInChat ?? false
      }
    };
  }
};
