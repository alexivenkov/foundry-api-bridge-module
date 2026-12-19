import {
  adversarySystem,
  dualityContext,
  makeActor,
  makeGame,
  makeItem,
  makeTracker
} from '@/systems/daggerheart/shared/__tests__/daggerheartTestFixtures';
import { daggerheartRollTraitHandler } from '../DaggerheartRollTraitHandler';
import { daggerheartRollReactionHandler } from '../DaggerheartRollReactionHandler';
import { daggerheartApplyDamageHandler } from '../DaggerheartApplyDamageHandler';
import { daggerheartModifyResourcesHandler } from '../DaggerheartModifyResourcesHandler';
import { daggerheartFearHandler } from '../DaggerheartFearHandler';
import { daggerheartGetActorSummaryHandler } from '../DaggerheartGetActorSummaryHandler';
import { daggerheartUseActionHandler } from '@/commands/handlers/item-use/DaggerheartUseActionHandler';
import { daggerheartSetConditionHandler } from '@/commands/handlers/condition/DaggerheartSetConditionHandler';
import { daggerheartSpotlightHandler } from '@/commands/handlers/combat/DaggerheartSpotlightHandler';

type Globals = Record<string, unknown>;

describe('daggerheart handlers', () => {
  let actor = makeActor();
  let adversary = makeActor();
  let tracker = makeTracker([]);

  function install(systemId = 'daggerheart'): void {
    actor = makeActor({ items: [makeItem()] });
    adversary = makeActor({ id: 'adv', type: 'adversary', name: 'Skeleton', system: adversarySystem() });
    tracker = makeTracker([{ id: 'cb1', name: 'Marlowe', tokenId: 't1', actorId: 'a1' }]);
    const game = makeGame({ actors: [actor, adversary], settings: { 'daggerheart.ResourcesFear': 2 } });
    (globalThis as Globals)['game'] = { ...game, system: { ...game.system, id: systemId }, release: { generation: 14 } };
    (globalThis as Globals)['CONFIG'] = { statusEffects: [{ id: 'vulnerable' }, { id: 'hidden' }, { id: 'restrained' }] };
    (globalThis as Globals)['ui'] = { combat: tracker };
  }

  beforeEach(() => install());

  afterEach(() => {
    delete (globalThis as Globals)['game'];
    delete (globalThis as Globals)['CONFIG'];
    delete (globalThis as Globals)['ui'];
  });

  it('refuses every daggerheart/* command in another system', async () => {
    install('dnd5e');
    const calls: [string, () => Promise<unknown>][] = [
      ['daggerheart/roll-trait', () => daggerheartRollTraitHandler({ actorId: 'a1', trait: 'agility' })],
      ['daggerheart/roll-reaction', () => daggerheartRollReactionHandler({ actorId: 'adv' })],
      ['daggerheart/use-action', () => daggerheartUseActionHandler({ actorId: 'a1', item: 'Longsword' })],
      ['daggerheart/apply-damage', () => daggerheartApplyDamageHandler({ actorId: 'a1', damage: 5 })],
      ['daggerheart/modify-resources', () => daggerheartModifyResourcesHandler({ actorId: 'a1', hope: 1 })],
      ['daggerheart/fear', () => daggerheartFearHandler({ action: 'add', amount: 1 })],
      ['daggerheart/set-condition', () => daggerheartSetConditionHandler({ actorId: 'a1', condition: 'hidden', active: true })],
      ['daggerheart/spotlight', () => daggerheartSpotlightHandler({ combatantId: 'cb1' })],
      ['daggerheart/get-actor-summary', () => daggerheartGetActorSummaryHandler({ actorId: 'a1' })]
    ];
    for (const [operation, call] of calls) {
      await expect(call()).rejects.toThrow(`Operation '${operation}' is not supported by game system 'dnd5e'`);
    }
    expect(actor.rollTrait).not.toHaveBeenCalled();
    expect(actor.takeDamage).not.toHaveBeenCalled();
    expect(tracker.setCombatantSpotlight).not.toHaveBeenCalled();
  });

  it('reports invalid params with the field name', async () => {
    await expect(daggerheartRollTraitHandler({ actorId: 'a1', trait: 'luck' as 'agility' })).rejects.toThrow(/^trait: /);
    await expect(daggerheartFearHandler({ action: 'add' })).rejects.toThrow(
      'amount: amount is required for add, spend and set'
    );
    await expect(daggerheartApplyDamageHandler({ damage: 3 })).rejects.toThrow('Either actorId or tokenId is required');
  });

  it('rolls a trait and a reaction', async () => {
    actor.rollTrait.mockResolvedValue(dualityContext(6, 6, 2));
    await expect(daggerheartRollTraitHandler({ actorId: 'a1', trait: 'agility', experiences: ['Sailor'] })).resolves.toMatchObject({
      actorId: 'a1',
      actionType: 'action',
      trait: 'agility',
      kind: 'duality',
      result: 'critical',
      isCritical: true,
      total: 14,
      experiences: [{ id: 'exp1', name: 'Sailor', value: 2 }]
    });
    await expect(daggerheartRollReactionHandler({ actorId: 'adv', difficulty: 10 })).resolves.toMatchObject({
      actorId: 'adv',
      actionType: 'reaction',
      kind: 'd20',
      d20: 12
    });
  });

  it('uses an action', async () => {
    await expect(daggerheartUseActionHandler({ actorId: 'a1', item: 'Longsword' })).resolves.toMatchObject({
      actorId: 'a1',
      item: { id: 'i1', name: 'Longsword', type: 'weapon' },
      action: { id: 'act1', name: 'Attack', type: 'attack' },
      roll: { kind: 'duality', total: 15 },
      targets: []
    });
  });

  it('applies damage and changes resources', async () => {
    await expect(daggerheartApplyDamageHandler({ actorId: 'a1', damage: 14, armorSlots: 1 })).resolves.toMatchObject({
      applied: true,
      severity: 'severe',
      hitPointsMarked: 2,
      armorSlotsMarked: 1,
      after: { hitPoints: { value: 3, max: 6 }, armor: { value: 1, max: 3 } }
    });
    await expect(daggerheartModifyResourcesHandler({ actorId: 'a1', hope: -2, hitPoints: -1 })).resolves.toMatchObject({
      before: { hope: { value: 3, max: 6 }, hitPoints: { value: 3, max: 6 } },
      after: { hope: { value: 1, max: 6 }, hitPoints: { value: 2, max: 6 } }
    });
  });

  it('tracks Fear', async () => {
    await expect(daggerheartFearHandler({ action: 'get' })).resolves.toEqual({ before: 2, value: 2, max: 12 });
    await expect(daggerheartFearHandler({ action: 'add', amount: 3 })).resolves.toEqual({ before: 2, value: 5, max: 12 });
    await expect(daggerheartFearHandler({ action: 'spend', amount: 9 })).rejects.toThrow('Not enough Fear: has 5, needs 9');
  });

  it('sets a condition from CONFIG.statusEffects', async () => {
    await expect(
      daggerheartSetConditionHandler({ actorId: 'a1', condition: 'Vulnerable', active: true })
    ).resolves.toEqual({ actorId: 'a1', condition: 'vulnerable', active: true, changed: true, conditions: ['vulnerable'] });
    await expect(daggerheartSetConditionHandler({ actorId: 'a1', condition: 'prone', active: true })).rejects.toThrow(
      'Unknown Daggerheart condition: prone. Valid conditions: vulnerable, hidden, restrained'
    );
  });

  it('moves the spotlight on the tracker\'s combat', async () => {
    await expect(daggerheartSpotlightHandler({ tokenId: 't1' })).resolves.toEqual({
      combatId: 'c1',
      spotlight: { combatantId: 'cb1', name: 'Marlowe', tokenId: 't1', actorId: 'a1' },
      changed: true
    });
    await expect(daggerheartSpotlightHandler({ clear: true })).resolves.toEqual({ combatId: 'c1', spotlight: null, changed: true });
  });

  it('answers the summary', async () => {
    await expect(daggerheartGetActorSummaryHandler({ actorId: 'adv' })).resolves.toMatchObject({
      actorId: 'adv',
      type: 'adversary',
      difficulty: 13,
      attack: { id: 'adv-attack', name: 'Claws', type: 'attack' }
    });
  });
});
