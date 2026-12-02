import type { DaggerheartCheckResult, DaggerheartRollTraitParams } from '@/commands/types';
import { formatZodError } from '@/systems/shared/validation';
import { requireDaggerheart } from '@/systems/daggerheart/shared/infrastructure';
import {
  createDaggerheartRollService,
  DaggerheartRollGateway,
  getDaggerheartRollGame,
  rollTraitRequestSchema,
  RequestToCommandMapper
} from '@/systems/daggerheart/rolls';
import { toDaggerheartCheckResult } from './daggerheartMappers';

export async function daggerheartRollTraitHandler(params: DaggerheartRollTraitParams): Promise<DaggerheartCheckResult> {
  requireDaggerheart('daggerheart/roll-trait');

  const parsed = rollTraitRequestSchema.safeParse(params);
  if (!parsed.success) {
    throw new Error(formatZodError(parsed.error));
  }

  const command = RequestToCommandMapper.toRollCheckCommand(parsed.data);
  const service = createDaggerheartRollService({ rolls: new DaggerheartRollGateway(getDaggerheartRollGame()) });

  return toDaggerheartCheckResult(await service.rollTrait(command));
}
