import type { DaggerheartSpotlightParams, DaggerheartSpotlightResult } from '@/commands/types';
import { formatZodError } from '@/systems/shared/validation';
import { getDaggerheartCombatTracker, requireDaggerheart } from '@/systems/daggerheart/shared/infrastructure';
import {
  createDaggerheartSpotlightService,
  DaggerheartSpotlightGateway,
  spotlightRequestSchema,
  RequestToCommandMapper
} from '@/systems/daggerheart/spotlight';
import { toDaggerheartSpotlightResult } from '@/commands/handlers/actor/daggerheartMappers';

export async function daggerheartSpotlightHandler(params: DaggerheartSpotlightParams): Promise<DaggerheartSpotlightResult> {
  requireDaggerheart('daggerheart/spotlight');

  const parsed = spotlightRequestSchema.safeParse(params);
  if (!parsed.success) {
    throw new Error(formatZodError(parsed.error));
  }

  const command = RequestToCommandMapper.toSetSpotlightCommand(parsed.data);
  const service = createDaggerheartSpotlightService({ spotlight: new DaggerheartSpotlightGateway(getDaggerheartCombatTracker()) });

  return toDaggerheartSpotlightResult(await service.setSpotlight(command));
}
