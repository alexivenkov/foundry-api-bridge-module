import { Pf1CheckGateway } from '@/systems/pf1/checks/infrastructure/Pf1CheckGateway';
import { Pf1ItemUseGateway } from '@/systems/pf1/item-use/infrastructure/Pf1ItemUseGateway';
import { Pf1SummaryGateway } from '@/systems/pf1/summary/infrastructure/Pf1SummaryGateway';
import type { Pf1CheckOptions } from '@/systems/pf1/shared/domain';
import type { UseItemOptions } from '@/systems/pf1/item-use/domain';
import {
  byActor,
  d20RollData,
  installPf1V12Globals,
  makeGame,
  makeItem,
  makeRegistry,
  makeV12Actor,
  v12RollResult
} from './pf1TestFixtures';

type Globals = Record<string, unknown>;

const quiet: Pf1CheckOptions = { bonus: undefined, dc: undefined, takeX: undefined, rollMode: undefined, showInChat: false };
const useDefaults: UseItemOptions = { actionId: undefined, cost: undefined, rollMode: undefined, showInChat: false, toggles: {} };

describe('pf1 12 worlds', () => {
  beforeEach(() => {
    (globalThis as Globals)['game'] = { system: { id: 'pf1', version: '12.0' } };
    installPf1V12Globals();
  });
  afterEach(() => {
    delete (globalThis as Globals)['game'];
    delete (globalThis as Globals)['pf1'];
  });

  it('detects pf1 12 by pf1.const.messageMode even when the version string still says 11.x', async () => {
    (globalThis as Globals)['game'] = { system: { id: 'pf1', version: '11.99' } };
    const actor = makeV12Actor();
    await new Pf1CheckGateway(makeGame({ actors: [actor] })).rollSave(byActor, 'will', { ...quiet, rollMode: 'gmroll' });
    expect(actor.rollSavingThrow).toHaveBeenCalledWith('will', { skipDialog: true, chatMessage: false, messageMode: 'gm' });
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

  it('resolves skills from skill items by pf1 12 id, by legacy id or by name', async () => {
    const actor = makeV12Actor();
    const gateway = new Pf1CheckGateway(makeGame({ actors: [actor] }));

    await expect(gateway.rollSkill(byActor, 'craft (alchemy)', { ...quiet, rollMode: 'gmroll' })).resolves.toMatchObject({
      id: 'craft.alchemy',
      name: 'Craft (Alchemy)'
    });
    expect(actor.rollSkill).toHaveBeenCalledWith('craft.alchemy', { skipDialog: true, chatMessage: false, messageMode: 'gm' });
    await expect(gateway.rollSkill(byActor, 'perception', quiet)).resolves.toMatchObject({ id: 'perception' });
    await expect(gateway.rollSkill(byActor, 'per', quiet)).resolves.toMatchObject({ id: 'perception', name: 'Perception' });
    await expect(gateway.rollSkill(byActor, 'crf.alchemy', quiet)).resolves.toMatchObject({ id: 'craft.alchemy' });
    expect(actor.rollSkill).toHaveBeenLastCalledWith('craft.alchemy', { skipDialog: true, chatMessage: false });
    await expect(gateway.rollSkill(byActor, 'Swim', quiet)).rejects.toThrow('Skill not found: Swim');
    await expect(gateway.rollSkill(byActor, 'a.b.c', quiet)).rejects.toThrow('Skill not found: a.b.c');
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
    await expect(gateway.rollCasterLevel(byActor, 'wizard', quiet)).rejects.toThrow(
      'Spellcasting profile not found: wizard. Profiles on Valeros: cleric'
    );
  });

  it('falls back from the default primary book to an actor\'s only profile', async () => {
    const actor = makeV12Actor();
    const gateway = new Pf1CheckGateway(makeGame({ actors: [actor] }));

    await expect(gateway.rollCasterLevel(byActor, 'primary', quiet)).resolves.toMatchObject({ id: 'cleric' });
    const profiles = actor.system.spells ?? {};
    const cleric = profiles['cleric'];
    if (cleric) profiles['wizard'] = { ...cleric, parent: { name: 'Wizard' } };
    await expect(gateway.rollCasterLevel(byActor, 'primary', quiet)).rejects.toThrow(
      'Spellcasting profile not found: primary. Profiles on Valeros: cleric, wizard'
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
      targetSpacing: 0,
      actionId: 'act1',
      messageMode: 'self'
    });
  });

  it('refuses an item without actions before the system throws', async () => {
    const rope = makeItem({ name: 'Rope', type: 'loot', actions: { contents: [] } });
    const actor = makeV12Actor({ items: [rope] });

    await expect(new Pf1ItemUseGateway(makeGame({ actors: [actor] })).useItem(byActor, 'Rope', useDefaults)).rejects.toThrow(
      'Rope has no actions to use'
    );
    expect(rope.use).not.toHaveBeenCalled();
  });

  it('does not read the deprecated shared.scriptData', async () => {
    const sword = makeItem({ actions: { contents: [{ id: 'act1', name: 'Attack' }] } });
    const shared = { chatAttacks: [] };
    Object.defineProperty(shared, 'scriptData', {
      get: () => {
        throw new Error('deprecated getter read');
      }
    });
    sword.use.mockResolvedValue({ shared });
    const actor = makeV12Actor({ items: [sword] });

    await expect(new Pf1ItemUseGateway(makeGame({ actors: [actor] })).useItem(byActor, 'i1', useDefaults)).resolves.toMatchObject({
      attacks: []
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
      makeItem({ id: 's1', name: 'Bless', type: 'spell', system: { level: 1, profile: 'cleric', spellbook: 'deprecated-getter', preparation: { value: 1, max: 2 } } })
    ];
    const actor = makeV12Actor({ items });

    const summary = await new Pf1SummaryGateway(makeGame({ actors: [actor] }), makeRegistry()).getSummary(byActor);

    expect(summary.speed).toEqual({ land: 30, swim: 15 });
    expect(summary.skills).toContainEqual({ id: 'craft.alchemy', name: 'Craft (Alchemy)', mod: 5, rank: 2, classSkill: true, trainedOnly: false });
    expect(summary.spellbooks).toEqual([
      { id: 'cleric', name: 'Cleric Spellcasting', class: 'cleric', casterLevel: 3, concentration: 5 }
    ]);
    expect(summary.spells).toEqual([{ id: 's1', name: 'Bless', level: 1, spellbook: 'cleric', prepared: 1, preparedMax: 2 }]);
    expect(summary.usableItems).toEqual([{ id: 'w1', name: 'Mace', type: 'weapon', actions: [{ id: 'a1', name: 'Attack' }] }]);
  });
});
