import type { DaggerheartModifyResourcesParams, DaggerheartModifyResourcesResult } from '@/commands/types';
import { formatZodError } from '@/systems/shared/validation';
import { requireDaggerheart } from '@/systems/daggerheart/shared/infrastructure';
import {
  createDaggerheartResourceService,
  DaggerheartResourceGateway,
  getDaggerheartResourceGame,
  modifyResourcesRequestSchema,
  RequestToCommandMapper
} from '@/systems/daggerheart/resources';
import { toDaggerheartModifyResourcesResult } from './daggerheartMappers';

export async function daggerheartModifyResourcesHandler(params: DaggerheartModifyResourcesParams): Promise<DaggerheartModifyResourcesResult> {
  requireDaggerheart('daggerheart/modify-resources');

  const parsed = modifyResourcesRequestSchema.safeParse(params);
  if (!parsed.success) {
    throw new Error(formatZodError(parsed.error));
  }

  const command = RequestToCommandMapper.toModifyResourcesCommand(parsed.data);
  const service = createDaggerheartResourceService({ resources: new DaggerheartResourceGateway(getDaggerheartResourceGame()) });

  return toDaggerheartModifyResourcesResult(await service.modifyResources(command));
}
