import type { UseActionRequest } from '@/systems/daggerheart/actions/domain';
import { DaggerheartActionGateway } from '@/systems/daggerheart/actions/infrastructure';
import { adversarySystem, byActor, dualityContext, makeAction, makeActor, makeGame, makeItem } from '@/systems/daggerheart/shared/__tests__/daggerheartTestFixtures';

function request(overrides: Partial<UseActionRequest> = {}): UseActionRequest {
  return {
    item: 'Longsword',
    action: undefined,
    attack: false,
    advantage: undefined,
    rollDamage: false,
    applyResources: true,
    showInChat: false,
    ...overrides
  };
}

describe('DaggerheartActionGateway', () => {
  it('uses an item\'s only action with every dialog skipped', async () => {
    const action = makeAction({
      use: jest.fn().mockResolvedValue(
        dualityContext(9, 3, 2, {
          targets: [
            { id: 't2', name: 'Skeleton', difficulty: 13, hitResult: { success: true } },
            { id: 't3', name: 'Rogue', evasion: 16, hit: false }
          ],
          message: { id: 'm1' }
        })
      )
    });
    const actor = makeActor({ items: [makeItem({ actions: [action] })] });
    const outcome = await new DaggerheartActionGateway(makeGame({ actors: [actor] })).useAction(byActor, request());

    expect(action.use).toHaveBeenCalledWith(
      { shiftKey: true, altKey: false, ctrlKey: false },
      { skips: { createMessage: true, resources: false } }
    );
    expect(outcome).toEqual({
      actorId: 'a1',
      item: { id: 'i1', name: 'Longsword', type: 'weapon' },
      action: { id: 'act1', name: 'Attack', type: 'attack' },
      roll: expect.objectContaining({ kind: 'duality', total: 14, result: 'hope' }),
      targets: [
        { tokenId: 't2', name: 'Skeleton', difficulty: 13, hit: true },
        { tokenId: 't3', name: 'Rogue', difficulty: 16, hit: false }
      ],
      messageId: 'm1'
    });
  });

  it('maps advantage to the system\'s modifier keys and passes the switches', async () => {
    const action = makeAction();
    const actor = makeActor({ items: [makeItem({ id: 'w1', actions: [action] })] });
    const gateway = new DaggerheartActionGateway(makeGame({ actors: [actor] }));
    await gateway.useAction(byActor, request({ item: 'w1', advantage: 'advantage', applyResources: false, showInChat: true }));
    expect(action.use).toHaveBeenLastCalledWith(
      { shiftKey: true, altKey: true, ctrlKey: false },
      { skips: { createMessage: false, resources: true } }
    );
    await gateway.useAction(byActor, request({ advantage: 'disadvantage' }));
    expect(action.use).toHaveBeenLastCalledWith({ shiftKey: true, altKey: false, ctrlKey: true }, expect.anything());
  });

  it('forces the damage step when asked and reads the rolled damage', async () => {
    const context = dualityContext(7, 4, 1);
    const execute = jest.fn(() => {
      context.damage = { main: { total: 11, formula: '1d10 + 3', options: { damageTypes: ['physical'] } } };
      return Promise.resolve(undefined);
    });
    const action = makeAction({
      use: jest.fn().mockResolvedValue(context),
      workflow: { get: (step: string) => (step === 'damage' ? { execute } : undefined) }
    });
    const actor = makeActor({ items: [makeItem({ actions: [action] })] });
    const gateway = new DaggerheartActionGateway(makeGame({ actors: [actor] }));

    const withDamage = await gateway.useAction(byActor, request({ rollDamage: true }));
    expect(execute).toHaveBeenCalledWith(context, null, true);
    expect(withDamage.damage).toEqual({ total: 11, formula: '1d10 + 3', types: ['physical'] });

    await gateway.useAction(byActor, request({ rollDamage: true }));
    expect(execute).toHaveBeenCalledTimes(1);
  });

  it('does not roll damage unless asked', async () => {
    const execute = jest.fn();
    const action = makeAction({ workflow: { get: () => ({ execute }) } });
    const actor = makeActor({ items: [makeItem({ actions: [action] })] });
    const outcome = await new DaggerheartActionGateway(makeGame({ actors: [actor] })).useAction(byActor, request());
    expect(execute).not.toHaveBeenCalled();
    expect(outcome.damage).toBeUndefined();
  });

  it('uses the actor\'s own attack', async () => {
    const system = adversarySystem();
    const actor = makeActor({ type: 'adversary', name: 'Skeleton', system });
    const outcome = await new DaggerheartActionGateway(makeGame({ actors: [actor] })).useAction(
      byActor,
      request({ item: undefined, attack: true })
    );
    expect(system.attack?.use).toHaveBeenCalled();
    expect(outcome.item).toBeUndefined();
    expect(outcome).toMatchObject({ action: { id: 'adv-attack', name: 'Claws' }, roll: { kind: 'd20', d20: 15, total: 18 } });
  });

  it('picks one of several actions by id or name and asks when none is named', async () => {
    const strike = makeAction({ id: 'a-strike', name: 'Strike' });
    const sweep = makeAction({ id: 'a-sweep', name: 'Sweep' });
    const actor = makeActor({ items: [makeItem({ actions: [strike, sweep] })] });
    const gateway = new DaggerheartActionGateway(makeGame({ actors: [actor] }));

    await gateway.useAction(byActor, request({ action: 'a-sweep' }));
    expect(sweep.use).toHaveBeenCalledTimes(1);
    await gateway.useAction(byActor, request({ action: 'strike' }));
    expect(strike.use).toHaveBeenCalledTimes(1);

    await expect(gateway.useAction(byActor, request())).rejects.toThrow(
      'Longsword has several actions, pass action: Strike (a-strike), Sweep (a-sweep)'
    );
    await expect(gateway.useAction(byActor, request({ action: 'Parry' }))).rejects.toThrow(
      'Action not found on Longsword: Parry. Its actions: Strike (a-strike), Sweep (a-sweep)'
    );
  });

  it('explains a missing item, an item without actions and an actor without an attack', async () => {
    const actor = makeActor({ items: [makeItem({ id: 'rope', name: 'Rope', type: 'loot', actions: [] })] });
    const gateway = new DaggerheartActionGateway(makeGame({ actors: [actor] }));
    await expect(gateway.useAction(byActor, request({ item: 'Bow' }))).rejects.toThrow('Item not found: Bow');
    await expect(gateway.useAction(byActor, request({ item: 'rope' }))).rejects.toThrow(
      'Item has no usable actions on Marlowe: Rope'
    );
    await expect(gateway.useAction(byActor, request({ item: undefined, attack: true }))).rejects.toThrow(
      'Marlowe (character) has no attack of its own'
    );
  });

  it('reports an action the system refused, and an action without a roll', async () => {
    const refused = makeAction({ use: jest.fn().mockResolvedValue(undefined) });
    const actor = makeActor({ items: [makeItem({ actions: [refused] })] });
    await expect(new DaggerheartActionGateway(makeGame({ actors: [actor] })).useAction(byActor, request())).rejects.toThrow(
      /^The system did not run the action/
    );

    const effect = makeAction({ id: 'fx', name: 'Rally', type: 'effect', use: jest.fn().mockResolvedValue({ targets: [] }) });
    const bard = makeActor({ items: [makeItem({ actions: [effect] })] });
    const outcome = await new DaggerheartActionGateway(makeGame({ actors: [bard] })).useAction(byActor, request());
    expect(outcome.roll).toBeUndefined();
    expect(outcome.action).toEqual({ id: 'fx', name: 'Rally', type: 'effect' });
  });
});
