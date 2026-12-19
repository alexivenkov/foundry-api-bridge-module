import { Pf1CheckGateway } from '@/systems/pf1/checks/infrastructure/Pf1CheckGateway';
import { Pf1ItemUseGateway } from '@/systems/pf1/item-use/infrastructure/Pf1ItemUseGateway';
import { Pf1SummaryGateway } from '@/systems/pf1/summary/infrastructure/Pf1SummaryGateway';
import type { Pf1CheckOptions } from '@/systems/pf1/shared/domain';
import type { UseItemOptions } from '@/systems/pf1/item-use/domain';
import { byActor, d20RollData, makeGame, makeItem, makeRegistry, makeV12Actor, v12RollResult } from './pf1TestFixtures';

type Globals = Record<string, unknown>;

const quiet: Pf1CheckOptions = { bonus: undefined, dc: undefined, takeX: undefined, rollMode: undefined, showInChat: false };
const useDefaults: UseItemOptions = { actionId: undefined, cost: undefined, rollMode: undefined, showInChat: false, toggles: {} };

describe('pf1 12 worlds', () => {
  beforeEach(() => {
    (globalThis as Globals)['game'] = { system: { id: 'pf1', version: '12.0' } };
  });
  afterEach(() => {
    delete (globalThis as Globals)['game'];
  });

  it('rolls ability checks through system.rollAbility and reads the { roll, message } answer', async () => {
    const actor = makeV12Actor({ roll: v12RollResult(d20RollData([20], 3), 'card-1') });
    const outcome = await new Pf1CheckGateway(makeGame({ actors: [actor] })).rollAbility(byActor, 'dex', {
      ...quiet,
      rollMode: 'blindroll'
    });

    expect(actor.system.rollAbility).toHaveBeenCalledWith('dex', { skipDialog: true, chatMessage: false, messageMode: 'blind' });
    expect(actor.rollAbilityTest).not.toHaveBeenCalled();
    expect(outcome).toMatchObject({ kind: 'ability', id: 'dex', total: 23, natural: 20, isNat20: true, messageId: 'card-1' });
  });

  it('answers no message id when the roll was not posted', async () => {
    const actor = makeV12Actor();
    const outcome = await new Pf1CheckGateway(makeGame({ actors: [actor] })).rollSave(byActor, 'fort', quiet);
    expect(outcome.total).toBe(17);
    expect(outcome.messageId).toBeUndefined();
  });

  it('resolves skills from skill items by id or name', async () => {
    const actor = makeV12Actor();
    const gateway = new Pf1CheckGateway(makeGame({ actors: [actor] }));

    await expect(gateway.rollSkill(byActor, 'craft (alchemy)', { ...quiet, rollMode: 'gmroll' })).resolves.toMatchObject({
      id: 'crf.alchemy',
      name: 'Craft (Alchemy)'
    });
    expect(actor.rollSkill).toHaveBeenCalledWith('crf.alchemy', { skipDialog: true, chatMessage: false, messageMode: 'gm' });
    await expect(gateway.rollSkill(byActor, 'Swim', quiet)).rejects.toThrow('Skill not found: Swim');
  });

  it('rolls caster level and concentration on the spellcasting profile', async () => {
    const actor = makeV12Actor();
    const gateway = new Pf1CheckGateway(makeGame({ actors: [actor] }));

    await expect(gateway.rollCasterLevel(byActor, 'cleric', quiet)).resolves.toMatchObject({
      kind: 'caster-level',
      id: 'cleric',
      name: 'Cleric Spellcasting'
    });
    expect(actor.rollCasterLevel).toHaveBeenCalledWith({ skipDialog: true, chatMessage: false });
    await gateway.rollConcentration(byActor, 'cleric', quiet);
    expect(actor.rollProfileConcentration).toHaveBeenCalled();
    expect(actor.rollCL).not.toHaveBeenCalled();
    await expect(gateway.rollCasterLevel(byActor, 'primary', quiet)).rejects.toThrow(
      'Spellcasting profile not found: primary. Profiles on Valeros: cleric'
    );
  });

  it('passes use options top-level with areaTemplate off', async () => {
    const sword = makeItem({ actions: { contents: [{ id: 'act1', name: 'Attack' }] }, system: { actions: {} } });
    const actor = makeV12Actor({ items: [sword] });

    await new Pf1ItemUseGateway(makeGame({ actors: [actor] })).useItem(byActor, 'Longsword', {
      ...useDefaults,
      actionId: 'act1',
      rollMode: 'selfroll',
      toggles: { powerAttack: true }
    });

    expect(sword.use).toHaveBeenCalledWith({
      skipDialog: true,
      chatMessage: false,
      powerAttack: true,
      areaTemplate: false,
      actionId: 'act1',
      messageMode: 'self'
    });
  });

  it('turns the { error, code } requirement answer into an error', async () => {
    const wand = makeItem({ name: 'Wand', actions: { contents: [{ id: 'z', name: 'Zap' }] } });
    wand.use.mockResolvedValue({ error: 8, code: 8 });
    const actor = makeV12Actor({ items: [wand] });

    await expect(new Pf1ItemUseGateway(makeGame({ actors: [actor] })).useItem(byActor, 'Wand', useDefaults)).rejects.toThrow(
      'Item cannot be used: the spell is not prepared'
    );
  });

  it('does not match skill or spellcasting items by name', async () => {
    const items = [
      makeItem({ id: 'c1', name: 'Cleric', type: 'class' }),
      makeItem({ id: 'p1', name: 'Cleric', type: 'spellcasting' })
    ];
    const actor = makeV12Actor({ items });

    await new Pf1ItemUseGateway(makeGame({ actors: [actor] })).useItem(byActor, 'Cleric', useDefaults);
    expect(items[0]?.use).toHaveBeenCalled();
  });

  it('summarizes movement, skill items, spellcasting profiles and record-keyed actions', async () => {
    const items = [
      makeItem({ id: 'w1', name: 'Mace', type: 'weapon', actions: { contents: [{ id: 'a1', name: 'Attack' }] } }),
      makeItem({ id: 'l1', name: 'Rope', type: 'loot', actions: { contents: [] } }),
      makeItem({ id: 's1', name: 'Bless', type: 'spell', system: { level: 1, profile: 'cleric', preparation: { value: 1, max: 2 } } })
    ];
    const actor = makeV12Actor({ items });

    const summary = await new Pf1SummaryGateway(makeGame({ actors: [actor] }), makeRegistry()).getSummary(byActor);

    expect(summary.speed).toEqual({ land: 30, swim: 15 });
    expect(summary.skills).toContainEqual({ id: 'crf.alchemy', name: 'Craft (Alchemy)', mod: 5, rank: 2, classSkill: true, trainedOnly: false });
    expect(summary.spellbooks).toEqual([
      { id: 'cleric', name: 'Cleric Spellcasting', class: 'cleric', casterLevel: 3, concentration: 5 }
    ]);
    expect(summary.spells).toEqual([{ id: 's1', name: 'Bless', level: 1, spellbook: 'cleric', prepared: 1, preparedMax: 2 }]);
    expect(summary.usableItems).toEqual([{ id: 'w1', name: 'Mace', type: 'weapon', actions: [{ id: 'a1', name: 'Attack' }] }]);
  });
});
