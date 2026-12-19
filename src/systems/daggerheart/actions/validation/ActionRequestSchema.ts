import { z } from 'zod';
import { DAGGERHEART_ADVANTAGE_MODES } from '@/systems/daggerheart/shared/domain';
import {
  daggerheartActorTargetShape,
  hasActorOrToken,
  targetRefinement
} from '@/systems/daggerheart/shared/validation';

export const useActionRequestSchema = z
  .object({
    ...daggerheartActorTargetShape,
    item: z.string().min(1).optional(),
    action: z.string().min(1).optional(),
    attack: z.boolean().optional(),
    advantage: z.enum(DAGGERHEART_ADVANTAGE_MODES).optional(),
    rollDamage: z.boolean().optional(),
    applyResources: z.boolean().optional(),
    showInChat: z.boolean().optional()
  })
  .refine(hasActorOrToken, targetRefinement)
  .refine((request) => (request.item !== undefined) !== (request.attack === true), {
    message: 'Pass either item or attack: true',
    path: ['item']
  })
  .refine((request) => !(request.attack === true && request.action !== undefined), {
    message: 'action only applies to an item',
    path: ['action']
  });

export type UseActionRequestData = z.infer<typeof useActionRequestSchema>;
