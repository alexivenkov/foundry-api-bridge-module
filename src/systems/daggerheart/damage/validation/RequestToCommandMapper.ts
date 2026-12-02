import { toActorTarget } from '@/systems/daggerheart/shared/validation';
import type { ApplyDamageCommand } from '@/systems/daggerheart/damage/application';
import type { ApplyDamageRequest } from './DamageRequestSchema';

export const RequestToCommandMapper = {
  toApplyDamageCommand(request: ApplyDamageRequest): ApplyDamageCommand {
    return {
      target: toActorTarget(request),
      options: {
        damage: request.damage,
        types: [...new Set(request.types ?? [])],
        armorSlots: request.armorSlots ?? 0,
        askPlayer: request.askPlayer ?? false
      }
    };
  }
};
