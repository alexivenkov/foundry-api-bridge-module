import { adversarySystem, byActor, d20Context, dualityContext, makeActor, makeGame } from '@/systems/daggerheart/shared/__tests__/daggerheartTestFixtures';
import { DaggerheartRollGateway } from '@/systems/daggerheart/rolls/infrastructure';
import type { DaggerheartCheckRequest } from '@/systems/daggerheart/rolls/domain';

function request(overrides: Partial<DaggerheartCheckRequest> = {}): DaggerheartCheckRequest {
  return {
    trait: 'agility',
    experiences: [],
    options: { difficulty: undefined, advantage: undefined, applyResources: true, showInChat: false },
    ...overrides
  };
}

describe('DaggerheartRollGateway', () => {
  it('rolls a trait without a dialog or a chat message', async () => {
    const actor = makeActor();
    const outcome = await new DaggerheartRollGateway(makeGame({ actors: [actor] })).rollAction(byActor, request());

    expect(actor.rollTrait).toHaveBeenCalledWith('agility', {
      event: { shiftKey: true },
      roll: { type: 'trait', trait: 'agility' },
      actionType: 'action',
      experiences: [],
      skips: { createMessage: true, resources: false }
    });
    expect(outcome).toMatchObject({
      actorId: 'a1',
      actionType: 'action',
      trait: 'agility',
      kind: 'duality',
      total: 15,
      result: 'hope',
      experiences: []
    });
  });

  it('passes difficulty, advantage, experiences and the chat and resource switches', async () => {
    const actor = makeActor();
    actor.rollTrait.mockResolvedValue(
      dualityContext(4, 9, 2, { roll: { difficulty: 14, success: true, modifiers: [] }, message: { id: 'm7' } })
    );
    const outcome = await new DaggerheartRollGateway(makeGame({ actors: [actor] })).rollAction(
      byActor,
      request({
        experiences: ['exp1', 'street rat'],
        options: { difficulty: 14, advantage: 'disadvantage', applyResources: false, showInChat: true }
      })
    );

    expect(actor.rollTrait).toHaveBeenCalledWith(
      'agility',
      expect.objectContaining({
        roll: { type: 'trait', trait: 'agility', difficulty: 14, advantage: -1 },
        experiences: ['exp1', 'exp2'],
        skips: { createMessage: false, resources: true }
      })
    );
    expect(outcome).toMatchObject({
      result: 'fear',
      difficulty: 14,
      isSuccess: true,
      messageId: 'm7',
      experiences: [
        { id: 'exp1', name: 'Sailor', value: 2 },
        { id: 'exp2', name: 'Street Rat', value: 1 }
      ]
    });
  });

  it('rolls a reaction for a character with its trait', async () => {
    const actor = makeActor();
    const outcome = await new DaggerheartRollGateway(makeGame({ actors: [actor] })).rollReaction(byActor, request());
    expect(actor.rollTrait).toHaveBeenCalledWith('agility', expect.objectContaining({ actionType: 'reaction' }));
    expect(outcome.actionType).toBe('reaction');
  });

  it('rolls an adversary reaction as a d20 through diceRoll', async () => {
    const actor = makeActor({ type: 'adversary', name: 'Skeleton', system: adversarySystem() });
    actor.diceRoll.mockResolvedValue(d20Context(17, 0));
    const outcome = await new DaggerheartRollGateway(makeGame({ actors: [actor] })).rollReaction(
      byActor,
      request({ trait: undefined, options: { difficulty: 12, advantage: 'advantage', applyResources: true, showInChat: false } })
    );

    expect(actor.diceRoll).toHaveBeenCalledWith({
      event: { shiftKey: true },
      title: 'Reaction Roll',
      roll: { type: 'trait', difficulty: 12, advantage: 1 },
      actionType: 'reaction',
      experiences: [],
      skips: { createMessage: true, resources: false }
    });
    expect(actor.rollTrait).not.toHaveBeenCalled();
    expect(outcome).toMatchObject({ kind: 'd20', d20: 17, total: 17, advantage: 'advantage' });
    expect(outcome.trait).toBeUndefined();
  });

  it('refuses a trait for a non-character and a missing one for a character', async () => {
    const adversary = makeActor({ type: 'adversary', name: 'Skeleton', system: adversarySystem() });
    await expect(new DaggerheartRollGateway(makeGame({ actors: [adversary] })).rollAction(byActor, request())).rejects.toThrow(
      'Only characters roll traits; Skeleton is a adversary: omit trait'
    );
    await expect(
      new DaggerheartRollGateway(makeGame()).rollReaction(byActor, request({ trait: undefined }))
    ).rejects.toThrow('trait is required to roll for a character: Marlowe');
  });

  it('lists the experiences when one is unknown', async () => {
    const actor = makeActor();
    await expect(
      new DaggerheartRollGateway(makeGame({ actors: [actor] })).rollAction(byActor, request({ experiences: ['Noble'] }))
    ).rejects.toThrow('Experience not found: Noble. Experiences of Marlowe: Sailor, Street Rat');
    expect(actor.rollTrait).not.toHaveBeenCalled();
  });

  it('reports a cancelled roll', async () => {
    const actor = makeActor();
    actor.rollTrait.mockResolvedValue(undefined);
    await expect(new DaggerheartRollGateway(makeGame({ actors: [actor] })).rollAction(byActor, request())).rejects.toThrow(
      /^Roll was cancelled/
    );
  });
});
