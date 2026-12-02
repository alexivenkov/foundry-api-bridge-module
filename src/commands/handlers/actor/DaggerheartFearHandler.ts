import type { DaggerheartFearParams, DaggerheartFearResult } from '@/commands/types';
import { formatZodError } from '@/systems/shared/validation';
import { requireDaggerheart } from '@/systems/daggerheart/shared/infrastructure';
import {
  createDaggerheartResourceService,
  DaggerheartResourceGateway,
  getDaggerheartResourceGame,
  fearRequestSchema,
  RequestToCommandMapper
} from '@/systems/daggerheart/resources';

export async function daggerheartFearHandler(params: DaggerheartFearParams): Promise<DaggerheartFearResult> {
  requireDaggerheart('daggerheart/fear');

  const parsed = fearRequestSchema.safeParse(params);
  if (!parsed.success) {
    throw new Error(formatZodError(parsed.error));
  }

  const command = RequestToCommandMapper.toFearCommand(parsed.data);
  const service = createDaggerheartResourceService({
    resources: new DaggerheartResourceGateway(getDaggerheartResourceGame())
  });

  const outcome = await service.fear(command);
  return { before: outcome.before, value: outcome.value, max: outcome.max };
}
