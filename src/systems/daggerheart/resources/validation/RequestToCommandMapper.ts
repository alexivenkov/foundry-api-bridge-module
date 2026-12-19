import { DAGGERHEART_RESOURCE_KEYS } from '@/systems/daggerheart/shared/domain';
import { toActorTarget } from '@/systems/daggerheart/shared/validation';
import type { FearCommand, ModifyResourcesCommand } from '@/systems/daggerheart/resources/application';
import type { DaggerheartResourceDeltas } from '@/systems/daggerheart/resources/domain';
import type { FearRequest, ModifyResourcesRequest } from './ResourceRequestSchemas';

export const RequestToCommandMapper = {
  toModifyResourcesCommand(request: ModifyResourcesRequest): ModifyResourcesCommand {
    const deltas: { -readonly [K in keyof DaggerheartResourceDeltas]: DaggerheartResourceDeltas[K] } = {};
    for (const key of DAGGERHEART_RESOURCE_KEYS) {
      const value = request[key];
      if (value !== undefined && value !== 0) {
        deltas[key] = value;
      }
    }
    return { target: toActorTarget(request), deltas };
  },
  toFearCommand(request: FearRequest): FearCommand {
    return { action: request.action, amount: request.amount ?? 0 };
  }
};
