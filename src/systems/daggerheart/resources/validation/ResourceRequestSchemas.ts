import { z } from 'zod';
import { DAGGERHEART_RESOURCE_KEYS } from '@/systems/daggerheart/shared/domain';
import {
  daggerheartActorTargetShape,
  hasActorOrToken,
  targetRefinement
} from '@/systems/daggerheart/shared/validation';

const delta = z.number().int().optional();

export const modifyResourcesRequestSchema = z
  .object({ ...daggerheartActorTargetShape, hitPoints: delta, stress: delta, hope: delta, armor: delta })
  .refine(hasActorOrToken, targetRefinement)
  .refine((request) => DAGGERHEART_RESOURCE_KEYS.some((key) => request[key] !== undefined && request[key] !== 0), {
    message: `At least one non-zero change is required: ${DAGGERHEART_RESOURCE_KEYS.join(', ')}`
  });

export const fearRequestSchema = z
  .object({
    action: z.enum(['get', 'add', 'spend', 'set']),
    amount: z.number().int().nonnegative().optional()
  })
  .refine((request) => request.action === 'get' || request.amount !== undefined, {
    message: 'amount is required for add, spend and set',
    path: ['amount']
  });

export type ModifyResourcesRequest = z.infer<typeof modifyResourcesRequestSchema>;
export type FearRequest = z.infer<typeof fearRequestSchema>;
