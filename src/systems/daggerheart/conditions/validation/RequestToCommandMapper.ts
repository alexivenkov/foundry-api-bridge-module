import { toActorTarget } from '@/systems/daggerheart/shared/validation';
import type { SetConditionCommand } from '@/systems/daggerheart/conditions/application';
import type { SetConditionRequest } from './ConditionRequestSchema';

export const RequestToCommandMapper = {
  toSetConditionCommand(request: SetConditionRequest): SetConditionCommand {
    return { target: toActorTarget(request), condition: request.condition, active: request.active };
  }
};
