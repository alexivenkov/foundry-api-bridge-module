import { adversarySystem, byActor, makeAction, makeActor, makeGame, makeItem, makeScene } from '@/systems/daggerheart/shared/__tests__/daggerheartTestFixtures';
import { DaggerheartSummaryGateway } from '@/systems/daggerheart/summary/infrastructure';

describe('DaggerheartSummaryGateway', () => {
  it('summarizes a character', async () => {
    const actor = makeActor({
      statuses: ['vulnerable'],
      items: [
        makeItem(),
        makeItem({ id: 'card1', name: 'Rune Ward', type: 'domainCard', system: { actionsList: [makeAction({ id: 'c1', name: 'Ward', type: 'effect' })], inVault: false } }),
        makeItem({ id: 'rope', name: 'Rope', type: 'loot', actions: [] })
      ]
    });
    await expect(new DaggerheartSummaryGateway(makeGame({ actors: [actor] })).getSummary(byActor)).resolves.toEqual({
      actorId: 'a1',
      name: 'Marlowe',
      type: 'character',
      level: 2,
      tier: 2,
      traits: { agility: 2, strength: 1, finesse: 1, instinct: 0, presence: 0, knowledge: -1 },
      evasion: 10,
      proficiency: 1,
      difficulty: null,
      adversaryType: null,
      damageThresholds: { major: 7, severe: 14 },
      resources: {
        hitPoints: { value: 1, max: 6 },
        stress: { value: 2, max: 6 },
        hope: { value: 3, max: 6 },
        armor: { value: 0, max: 3 }
      },
      experiences: [
        { id: 'exp1', name: 'Sailor', value: 2 },
        { id: 'exp2', name: 'Street Rat', value: 1 }
      ],
      conditions: ['vulnerable'],
      attack: null,
      items: [
        { id: 'i1', name: 'Longsword', type: 'weapon', equipped: true, actions: [{ id: 'act1', name: 'Attack', type: 'attack' }] },
        { id: 'card1', name: 'Rune Ward', type: 'domainCard', inVault: false, actions: [{ id: 'c1', name: 'Ward', type: 'effect' }] }
      ]
    });
  });

  it('summarizes an adversary token', async () => {
    const actor = makeActor({ id: 'adv', type: 'adversary', name: 'Skeleton', system: adversarySystem() });
    const game = makeGame({ scenes: [makeScene('s1', [{ id: 't1', actor }])] });
    const summary = await new DaggerheartSummaryGateway(game).getSummary({ actorId: undefined, tokenId: 't1', sceneId: undefined });
    expect(summary).toMatchObject({
      actorId: 'adv',
      tokenId: 't1',
      type: 'adversary',
      level: null,
      tier: 1,
      traits: {},
      evasion: null,
      difficulty: 13,
      adversaryType: 'standard',
      resources: { hitPoints: { value: 0, max: 5 }, stress: { value: 0, max: 3 } },
      attack: { id: 'adv-attack', name: 'Claws', type: 'attack' },
      items: []
    });
  });

  it('answers nulls for an actor without a sheet of numbers', async () => {
    const actor = makeActor({ type: 'environment', name: 'Cliffside', system: {} });
    await expect(new DaggerheartSummaryGateway(makeGame({ actors: [actor] })).getSummary(byActor)).resolves.toMatchObject({
      level: null,
      tier: null,
      damageThresholds: null,
      resources: {},
      experiences: [],
      attack: null
    });
  });
});
