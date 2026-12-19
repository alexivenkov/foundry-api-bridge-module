import type { DaggerheartCheckResult, DaggerheartRollReactionParams } from '@/commands/types';
import { formatZodError } from '@/systems/shared/validation';
import { requireDaggerheart } from '@/systems/daggerheart/shared/infrastructure';
import {
  createDaggerheartRollService,
  DaggerheartRollGateway,
  getDaggerheartRollGame,
  rollReactionRequestSchema,
  RequestToCommandMapper
} from '@/systems/daggerheart/rolls';
import { toDaggerheartCheckResult } from './daggerheartMappers';

export async function daggerheartRollReactionHandler(params: DaggerheartRollReactionParams): Promise<DaggerheartCheckResult> {
  requireDaggerheart('daggerheart/roll-reaction');

  const parsed = rollReactionRequestSchema.safeParse(params);
  if (!parsed.success) {
    throw new Error(formatZodError(parsed.error));
  }

  const command = RequestToCommandMapper.toRollCheckCommand(parsed.data);
  const service = createDaggerheartRollService({ rolls: new DaggerheartRollGateway(getDaggerheartRollGame()) });

  return toDaggerheartCheckResult(await service.rollReaction(command));
}
