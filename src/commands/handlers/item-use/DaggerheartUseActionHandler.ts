import type { DaggerheartUseActionParams, DaggerheartUseActionResult } from '@/commands/types';
import { formatZodError } from '@/systems/shared/validation';
import { requireDaggerheart } from '@/systems/daggerheart/shared/infrastructure';
import {
  createDaggerheartActionService,
  DaggerheartActionGateway,
  getDaggerheartActionGame,
  useActionRequestSchema,
  RequestToCommandMapper
} from '@/systems/daggerheart/actions';
import { toDaggerheartUseActionResult } from '@/commands/handlers/actor/daggerheartMappers';

export async function daggerheartUseActionHandler(params: DaggerheartUseActionParams): Promise<DaggerheartUseActionResult> {
  requireDaggerheart('daggerheart/use-action');

  const parsed = useActionRequestSchema.safeParse(params);
  if (!parsed.success) {
    throw new Error(formatZodError(parsed.error));
  }

  const command = RequestToCommandMapper.toUseActionCommand(parsed.data);
  const service = createDaggerheartActionService({ actions: new DaggerheartActionGateway(getDaggerheartActionGame()) });

  return toDaggerheartUseActionResult(await service.useAction(command));
}
