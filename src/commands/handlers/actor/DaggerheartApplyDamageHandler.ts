import type { DaggerheartApplyDamageParams, DaggerheartApplyDamageResult } from '@/commands/types';
import { formatZodError } from '@/systems/shared/validation';
import { requireDaggerheart } from '@/systems/daggerheart/shared/infrastructure';
import {
  createDaggerheartDamageService,
  DaggerheartDamageGateway,
  getDaggerheartDamageGame,
  applyDamageRequestSchema,
  RequestToCommandMapper
} from '@/systems/daggerheart/damage';
import { toDaggerheartApplyDamageResult } from './daggerheartMappers';

export async function daggerheartApplyDamageHandler(params: DaggerheartApplyDamageParams): Promise<DaggerheartApplyDamageResult> {
  requireDaggerheart('daggerheart/apply-damage');

  const parsed = applyDamageRequestSchema.safeParse(params);
  if (!parsed.success) {
    throw new Error(formatZodError(parsed.error));
  }

  const command = RequestToCommandMapper.toApplyDamageCommand(parsed.data);
  const service = createDaggerheartDamageService({ damage: new DaggerheartDamageGateway(getDaggerheartDamageGame()) });

  return toDaggerheartApplyDamageResult(await service.applyDamage(command));
}
