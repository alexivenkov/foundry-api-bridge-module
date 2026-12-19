import type { DaggerheartActorSummary, DaggerheartGetActorSummaryParams } from '@/commands/types';
import { formatZodError } from '@/systems/shared/validation';
import { requireDaggerheart } from '@/systems/daggerheart/shared/infrastructure';
import {
  createDaggerheartSummaryService,
  DaggerheartSummaryGateway,
  getDaggerheartSummaryGame,
  getActorSummaryRequestSchema,
  RequestToCommandMapper
} from '@/systems/daggerheart/summary';
import { toDaggerheartActorSummary } from './daggerheartMappers';

export async function daggerheartGetActorSummaryHandler(params: DaggerheartGetActorSummaryParams): Promise<DaggerheartActorSummary> {
  requireDaggerheart('daggerheart/get-actor-summary');

  const parsed = getActorSummaryRequestSchema.safeParse(params);
  if (!parsed.success) {
    throw new Error(formatZodError(parsed.error));
  }

  const command = RequestToCommandMapper.toGetActorSummaryCommand(parsed.data);
  const service = createDaggerheartSummaryService({ summary: new DaggerheartSummaryGateway(getDaggerheartSummaryGame()) });

  return toDaggerheartActorSummary(await service.getSummary(command));
}
