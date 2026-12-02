import type { DaggerheartSetConditionParams, DaggerheartSetConditionResult } from '@/commands/types';
import { formatZodError } from '@/systems/shared/validation';
import { getDaggerheartStatusIds, requireDaggerheart } from '@/systems/daggerheart/shared/infrastructure';
import {
  createDaggerheartConditionService,
  DaggerheartConditionGateway,
  getDaggerheartConditionGame,
  setConditionRequestSchema,
  RequestToCommandMapper
} from '@/systems/daggerheart/conditions';
import { toDaggerheartSetConditionResult } from '@/commands/handlers/actor/daggerheartMappers';

export async function daggerheartSetConditionHandler(params: DaggerheartSetConditionParams): Promise<DaggerheartSetConditionResult> {
  requireDaggerheart('daggerheart/set-condition');

  const parsed = setConditionRequestSchema.safeParse(params);
  if (!parsed.success) {
    throw new Error(formatZodError(parsed.error));
  }

  const command = RequestToCommandMapper.toSetConditionCommand(parsed.data);
  const service = createDaggerheartConditionService({ conditions: new DaggerheartConditionGateway(getDaggerheartConditionGame(), getDaggerheartStatusIds()) });

  return toDaggerheartSetConditionResult(await service.setCondition(command));
}
