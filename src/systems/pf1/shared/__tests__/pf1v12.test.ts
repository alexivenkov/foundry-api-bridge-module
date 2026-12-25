import { Pf1CheckGateway } from '@/systems/pf1/checks/infrastructure/Pf1CheckGateway';
import { Pf1DamageGateway } from '@/systems/pf1/damage/infrastructure/Pf1DamageGateway';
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
      deadlyAim: true,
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

  it('names no critical multiplier when applying damage, so Wounds & Vigor never computes NaN wounds', async () => {
    const actor = makeV12Actor();

    await new Pf1DamageGateway(makeGame({ actors: [actor] })).applyDamage(byActor, {
      value: 5,
      nonlethal: true,
      asWounds: false,
      reduction: undefined,
      ratio: undefined
    });

    expect(actor.applyDamage).toHaveBeenCalledWith(5, { asNonlethal: true, asWounds: false, critMult: 0 });
  });

  describe('use-item', () => {
    const attack = (extra: object = {}): { id: string; name: string } => ({ id: 'act1', name: 'Attack', ...extra });
    const armed = (action: { id: string; name: string }, overrides: object = {}): ReturnType<typeof makeItem> =>
      makeItem({ actions: { contents: [action] }, defaultAction: action, ...overrides });
    const use = (
      item: ReturnType<typeof makeItem>,
      game: { targets?: { combatant: { isDefeated: boolean } | null }[] },
      options: Partial<UseItemOptions> = {}
    ): Promise<unknown> => {
      const actor = makeV12Actor({ items: [item] });
      return new Pf1ItemUseGateway(makeGame({ ...game, actors: [actor] })).useItem(byActor, item.id, { ...useDefaults, ...options });
    };

    it('asks for Deadly Aim along with Power Attack, which pf1 12 applies to melee attacks only', async () => {
      const bow = armed(attack());
      await use(bow, {}, { toggles: { powerAttack: true, flanking: true } });
      expect(bow.use).toHaveBeenLastCalledWith({
        skipDialog: true,
        chatMessage: false,
        powerAttack: true,
        deadlyAim: true,
        flanking: true,
        areaTemplate: false,
        targetSpacing: 0
      });

      await use(bow, {}, { toggles: { powerAttack: false } });
      expect(bow.use).toHaveBeenLastCalledWith(expect.objectContaining({ powerAttack: false, deadlyAim: false }));

      await use(bow, {}, { toggles: { charge: true } });
      expect(bow.use.mock.calls[2]?.[0]).not.toHaveProperty('deadlyAim');
      expect(bow.use.mock.calls[2]?.[0]).not.toHaveProperty('powerAttack');
    });

    describe('an action with a target limit', () => {
      // Distinct tokens each time: the GM's targets are a Set.
      const alive = (): { combatant: { isDefeated: boolean } } => ({ combatant: { isDefeated: false } });
      const loose = (): { combatant: null } => ({ combatant: null });
      const defeated = (): { combatant: { isDefeated: boolean } } => ({ combatant: { isDefeated: true } });

      it('is refused while the GM targets more tokens than it takes, instead of stopping at the system\'s token picker', async () => {
        const ray = armed(attack({ targets: { enabled: true, limit: '2' } }), { name: 'Scorching Ray' });

        await expect(use(ray, { targets: [alive(), loose(), alive()] })).rejects.toThrow(
          'Too many targets for Scorching Ray: the action takes at most 2 and 3 are targeted. Target at most 2 tokens first'
        );
        expect(ray.use).not.toHaveBeenCalled();
      });

      it('runs with as many targets as it takes, not counting the defeated the system drops', async () => {
        const ray = armed(attack({ targets: { enabled: true, limit: '2' } }));

        await use(ray, { targets: [alive(), loose()] });
        await use(ray, { targets: [alive(), loose(), defeated()] });
        await use(ray, {});

        expect(ray.use).toHaveBeenCalledTimes(3);
      });

      it('gets a formula limit from the evaluator the system uses, with the action\'s roll data', async () => {
        const safeRollSync = jest.fn().mockReturnValue({ total: 1 });
        Object.assign((globalThis as Globals)['pf1'] as object, { dice: { RollPF: { safeRollSync } } });
        const getRollData = jest.fn().mockReturnValue({ cl: 4 });
        const missile = armed(attack({ targets: { enabled: true, limit: 'floor(@cl / 4)' }, getRollData }), { name: 'Missile' });

        await expect(use(missile, { targets: [alive(), alive()] })).rejects.toThrow('the action takes at most 1 and 2 are targeted');
        expect(safeRollSync).toHaveBeenCalledWith('floor(@cl / 4)', { cl: 4 });
      });

      it.each([
        ['takes no targets', { enabled: false, limit: '1' }],
        ['has no limit', { enabled: true, limit: '' }],
        ['has a limit of zero', { enabled: true, limit: '0' }],
        ['has a limit the module cannot evaluate', { enabled: true, limit: '@cl' }]
      ])('is not checked when it %s', async (_case, targets) => {
        const item = armed(attack({ targets }));

        await use(item, { targets: [alive(), alive(), alive()] });

        expect(item.use).toHaveBeenCalledTimes(1);
      });

      it('is checked for the action that was asked for', async () => {
        const single = attack({ targets: { enabled: true, limit: '1' } });
        const volley = { id: 'act2', name: 'Volley' };
        const item = makeItem({ actions: { contents: [volley, single] }, defaultAction: volley });
        const actor = makeV12Actor({ items: [item] });
        const gateway = new Pf1ItemUseGateway(makeGame({ actors: [actor], targets: [alive(), alive()] }));

        await gateway.useItem(byActor, 'i1', useDefaults);
        await expect(gateway.useItem(byActor, 'i1', { ...useDefaults, actionId: 'act1' })).rejects.toThrow('Too many targets');
      });
    });

    it('does not find an item inside a container by name, as on pf1 11, but still uses it by id', async () => {
      const potion = armed({ id: 'drink', name: 'Drink' }, { id: 'p1', name: 'Potion', type: 'consumable', inContainer: true });
      const actor = makeV12Actor({ items: [potion] });
      const gateway = new Pf1ItemUseGateway(makeGame({ actors: [actor] }));

      await expect(gateway.useItem(byActor, 'Potion', useDefaults)).rejects.toThrow('Item not found: Potion');
      await gateway.useItem(byActor, 'p1', useDefaults);
      expect(potion.use).toHaveBeenCalledTimes(1);
    });

    it('saves the ammunition as the default of the weapon and keeps the dead option away from the system', async () => {
      const bow = armed(attack({ ammo: { type: 'arrow' } }), { id: 'bow', name: 'Longbow' });
      const arrows = makeItem({ id: 'arrows', name: 'Arrows', type: 'ammo', actions: { contents: [] } });
      const actor = makeV12Actor({ items: [bow, arrows] });

      await new Pf1ItemUseGateway(makeGame({ actors: [actor] })).useItem(byActor, 'bow', { ...useDefaults, toggles: { ammo: 'arrows' } });

      expect(bow.update).toHaveBeenCalledWith({ 'system.ammo.default': 'arrows' });
      expect(bow.use).toHaveBeenCalledWith({ skipDialog: true, chatMessage: false, areaTemplate: false, targetSpacing: 0 });
    });
  });

  it('leaves what sits inside containers out of the summary, as pf1 11 does', async () => {
    const items = [
      makeItem({ id: 'w1', name: 'Mace', type: 'weapon', actions: { contents: [{ id: 'a1', name: 'Attack' }] } }),
      makeItem({ id: 'w2', name: 'Spare Dagger', type: 'weapon', inContainer: true, actions: { contents: [{ id: 'a2', name: 'Attack' }] } }),
      makeItem({ id: 'b1', name: 'Packed Buff', type: 'buff', inContainer: true, system: { active: true, level: 1 }, actions: { contents: [] } })
    ];
    const actor = makeV12Actor({ items });

    const summary = await new Pf1SummaryGateway(makeGame({ actors: [actor] }), makeRegistry()).getSummary(byActor);

    expect(summary.usableItems.map((item) => item.id)).toEqual(['w1']);
    expect(summary.activeBuffs).toEqual([]);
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
