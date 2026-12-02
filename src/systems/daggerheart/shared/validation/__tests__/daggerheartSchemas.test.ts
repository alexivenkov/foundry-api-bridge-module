import { rollReactionRequestSchema, rollTraitRequestSchema, RequestToCommandMapper as RollMapper } from '@/systems/daggerheart/rolls';
import { useActionRequestSchema, RequestToCommandMapper as ActionMapper } from '@/systems/daggerheart/actions';
import { applyDamageRequestSchema, RequestToCommandMapper as DamageMapper } from '@/systems/daggerheart/damage';
import {
  fearRequestSchema,
  modifyResourcesRequestSchema,
  RequestToCommandMapper as ResourceMapper
} from '@/systems/daggerheart/resources';
import { setConditionRequestSchema } from '@/systems/daggerheart/conditions';
import { spotlightRequestSchema, RequestToCommandMapper as SpotlightMapper } from '@/systems/daggerheart/spotlight';
import { getActorSummaryRequestSchema } from '@/systems/daggerheart/summary';
import { formatZodError } from '@/systems/shared/validation';

function errorOf(schema: { safeParse(value: unknown): { success: boolean; error?: unknown } }, value: unknown): string {
  const parsed = schema.safeParse(value);
  if (parsed.success) {
    return '';
  }
  return formatZodError(parsed.error as Parameters<typeof formatZodError>[0]);
}

describe('daggerheart request schemas', () => {
  it('require an actor or a token on every actor-bound command', () => {
    const message = 'Either actorId or tokenId is required';
    expect(errorOf(rollTraitRequestSchema, { trait: 'agility' })).toContain(message);
    expect(errorOf(rollReactionRequestSchema, {})).toContain(message);
    expect(errorOf(useActionRequestSchema, { item: 'x' })).toContain(message);
    expect(errorOf(applyDamageRequestSchema, { damage: 3 })).toContain(message);
    expect(errorOf(modifyResourcesRequestSchema, { hope: 1 })).toContain(message);
    expect(errorOf(setConditionRequestSchema, { condition: 'hidden', active: true })).toContain(message);
    expect(errorOf(getActorSummaryRequestSchema, {})).toContain(message);
  });

  it('validate rolls and fill the defaults', () => {
    expect(errorOf(rollTraitRequestSchema, { actorId: 'a1', trait: 'luck' })).toMatch(/^trait: /);
    expect(errorOf(rollTraitRequestSchema, { actorId: 'a1', trait: 'agility', difficulty: 0 })).toMatch(/^difficulty: /);
    expect(errorOf(rollTraitRequestSchema, { actorId: 'a1', trait: 'agility', advantage: 'both' })).toMatch(/^advantage: /);

    const parsed = rollReactionRequestSchema.parse({ tokenId: 't1', sceneId: 's1' });
    expect(RollMapper.toRollCheckCommand(parsed)).toEqual({
      target: { actorId: undefined, tokenId: 't1', sceneId: 's1' },
      request: {
        trait: undefined,
        experiences: [],
        options: { difficulty: undefined, advantage: undefined, applyResources: true, showInChat: false }
      }
    });
  });

  it('validate action use', () => {
    expect(errorOf(useActionRequestSchema, { actorId: 'a1' })).toContain('Pass either item or attack: true');
    expect(errorOf(useActionRequestSchema, { actorId: 'a1', item: 'Bow', attack: true })).toContain(
      'Pass either item or attack: true'
    );
    expect(errorOf(useActionRequestSchema, { actorId: 'a1', attack: true, action: 'x' })).toContain(
      'action only applies to an item'
    );
    expect(ActionMapper.toUseActionCommand(useActionRequestSchema.parse({ actorId: 'a1', attack: true })).request).toEqual({
      item: undefined,
      action: undefined,
      attack: true,
      advantage: undefined,
      rollDamage: false,
      applyResources: true,
      showInChat: false
    });
  });

  it('validate damage', () => {
    expect(errorOf(applyDamageRequestSchema, { actorId: 'a1', damage: 0 })).toMatch(/^damage: /);
    expect(errorOf(applyDamageRequestSchema, { actorId: 'a1', damage: 3, types: ['fire'] })).toMatch(/^types/);
    expect(errorOf(applyDamageRequestSchema, { actorId: 'a1', damage: 3, armorSlots: 1, askPlayer: true })).toContain(
      'armorSlots and askPlayer are mutually exclusive'
    );
    expect(
      DamageMapper.toApplyDamageCommand(
        applyDamageRequestSchema.parse({ actorId: 'a1', damage: 9, types: ['physical', 'physical'] })
      ).options
    ).toEqual({ damage: 9, types: ['physical'], armorSlots: 0, askPlayer: false });
  });

  it('validate resources and Fear', () => {
    expect(errorOf(modifyResourcesRequestSchema, { actorId: 'a1' })).toContain('At least one non-zero change is required');
    expect(errorOf(modifyResourcesRequestSchema, { actorId: 'a1', hope: 0 })).toContain('At least one non-zero change');
    expect(errorOf(modifyResourcesRequestSchema, { actorId: 'a1', hope: 1.5 })).toMatch(/^hope: /);
    expect(
      ResourceMapper.toModifyResourcesCommand(modifyResourcesRequestSchema.parse({ actorId: 'a1', hope: -1, stress: 0, armor: 2 }))
        .deltas
    ).toEqual({ hope: -1, armor: 2 });

    expect(errorOf(fearRequestSchema, { action: 'add' })).toBe('amount: amount is required for add, spend and set');
    expect(errorOf(fearRequestSchema, { action: 'spend', amount: -1 })).toMatch(/^amount: /);
    expect(errorOf(fearRequestSchema, { action: 'steal', amount: 1 })).toMatch(/^action: /);
    expect(ResourceMapper.toFearCommand(fearRequestSchema.parse({ action: 'get' }))).toEqual({ action: 'get', amount: 0 });
  });

  it('validate the spotlight reference', () => {
    const message = 'Pass exactly one of combatantId, tokenId, actorId or clear: true';
    expect(errorOf(spotlightRequestSchema, {})).toContain(message);
    expect(errorOf(spotlightRequestSchema, { combatantId: 'cb1', tokenId: 't1' })).toContain(message);
    expect(errorOf(spotlightRequestSchema, { tokenId: 't1', clear: true })).toContain(message);
    expect(SpotlightMapper.toSetSpotlightCommand(spotlightRequestSchema.parse({ clear: true })).request).toEqual({
      combatantId: undefined,
      tokenId: undefined,
      actorId: undefined,
      clear: true
    });
  });
});
