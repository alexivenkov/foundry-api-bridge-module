import { SceneNotFoundError } from '../../../shared';
import {
  FoundryPrototypeTokens,
  type FoundryPrototypeActor,
  type FoundryPrototypeGame,
  type FoundryPrototypeScene
} from '../FoundryPrototypeTokens';
import type { CoreTokenNumbering } from '../coreTokenNumbering';
import type { FoundryPrototypeTokenSource } from '../foundryTokenAppearanceTypes';
import type { FoundryTokenDocument } from '../foundryTokenTypes';
import { appearanceWriteOptions } from '../writeOptions';
import { prototypeSource } from './tokenAppearanceSources';

function createdToken(): FoundryTokenDocument {
  return {
    id: 'new',
    name: 'Goblin (2)',
    x: 100,
    y: 200,
    width: 1,
    height: 1,
    elevation: 0,
    rotation: 0,
    hidden: false,
    texture: { src: 'goblin.webp' },
    disposition: -1,
    actorId: 'a1',
    actor: null,
    update: jest.fn(),
    delete: jest.fn()
  };
}

interface Unsaved {
  name: string;
  updateSource: jest.Mock;
}

type TestActor = FoundryPrototypeActor & {
  getTokenDocument: jest.Mock;
  clone: jest.Mock;
  unsaved: Unsaved;
  /** The copy `clone` hands out, and the unsaved token built from it. */
  copy: { getTokenDocument: jest.Mock; unsaved: Unsaved };
};

interface SetupOptions {
  numbering?: CoreTokenNumbering;
  prototype?: Partial<FoundryPrototypeTokenSource>;
}

function setup(
  generation = 13,
  options: SetupOptions = {}
): {
  store: FoundryPrototypeTokens;
  actor: TestActor;
  keep: FoundryPrototypeScene;
} {
  const unsaved: Unsaved = { name: 'Goblin (9)', updateSource: jest.fn() };
  const copyUnsaved: Unsaved = { name: 'Goblin', updateSource: jest.fn() };
  const copy = { getTokenDocument: jest.fn().mockResolvedValue(copyUnsaved), unsaved: copyUnsaved };
  const prototypeToken = prototypeSource({ texture: { ...prototypeSource().texture, scaleX: -1 }, ...options.prototype });
  const actor: TestActor = {
    id: 'a1',
    _source: { prototypeToken },
    update: jest.fn((data: Record<string, unknown>) => {
      Object.assign(prototypeToken, data['prototypeToken']);
      return Promise.resolve(undefined);
    }),
    getTokenImages: jest.fn().mockResolvedValue(['goblin-1.webp', 'goblin-2.webp']),
    getTokenDocument: jest.fn().mockResolvedValue(unsaved),
    clone: jest.fn().mockReturnValue(copy),
    unsaved,
    copy
  };
  const keep: FoundryPrototypeScene = {
    id: 'keep',
    name: 'Keep',
    active: true,
    tokens: {
      contents: [
        { id: 't1', name: 'Goblin', x: 0, y: 0, elevation: 0, hidden: false, actorId: 'a1', actorLink: false },
        { id: 't2', name: 'Orc', x: 0, y: 0, elevation: 0, hidden: false, actorId: 'a2' }
      ]
    },
    createEmbeddedDocuments: jest.fn().mockResolvedValue([createdToken()])
  };
  const crypt: FoundryPrototypeScene = {
    id: 'crypt',
    name: 'Crypt',
    tokens: { contents: [{ id: 't3', name: 'Goblin', x: 50, y: 60, elevation: 5, hidden: true, actorId: 'a1', actorLink: true }] },
    createEmbeddedDocuments: jest.fn()
  };
  const game: FoundryPrototypeGame = {
    actors: { get: (id) => (id === 'a1' ? actor : undefined) },
    scenes: { get: (id) => [keep, crypt].find((scene) => scene.id === id), active: keep, contents: [keep, crypt] }
  };
  const numbering = options.numbering;
  const store = new FoundryPrototypeTokens(
    { getGame: () => game },
    () => appearanceWriteOptions(generation, {}),
    numbering !== undefined ? (): CoreTokenNumbering => numbering : undefined
  );
  return { store, actor, keep };
}

describe('FoundryPrototypeTokens', () => {
  it('reads the prototype from the stored actor data', () => {
    expect(setup().store.findPrototype('a1')).toMatchObject({ actorId: 'a1', name: 'Goblin', randomImg: false });
    expect(setup().store.findPrototype('ghost')).toBeNull();
  });

  it('reads no prototype from a game that holds no actors', () => {
    const store = new FoundryPrototypeTokens({ getGame: () => ({ scenes: { get: () => undefined, active: null, contents: [] } }) });

    expect(store.findPrototype('a1')).toBeNull();
  });

  it('updates the prototype through the actor with the core codes', async () => {
    const { store, actor } = setup();

    const updated = await store.updatePrototype('a1', {
      name: 'Gob',
      randomImg: true,
      disposition: 'friendly',
      nameDisplay: 'always',
      texture: { src: 'goblin-*.webp' },
      sight: { enabled: true, range: 30 }
    });

    expect(actor.update).toHaveBeenCalledWith({
      prototypeToken: {
        name: 'Gob',
        randomImg: true,
        disposition: 1,
        displayName: 50,
        texture: { src: 'goblin-*.webp' },
        sight: { enabled: true, range: 30 }
      }
    });
    expect(updated).toMatchObject({ name: 'Gob', randomImg: true, disposition: 'friendly', nameDisplay: 'always' });
  });

  it('lists the wildcard images', async () => {
    await expect(setup().store.tokenImages('a1')).resolves.toEqual(['goblin-1.webp', 'goblin-2.webp']);
  });

  it('places a token from the prototype with the draft on top, keeping the prototype mirroring for scale', async () => {
    const { store, actor, keep } = setup();

    const token = await store.createFromPrototype('keep', { actorId: 'a1', x: 100, y: 200, hidden: true, scale: 2 });

    expect(actor.getTokenDocument).toHaveBeenCalledWith(
      { actorId: 'a1', x: 100, y: 200, hidden: true, texture: { scaleX: -2, scaleY: 2 } },
      { parent: keep }
    );
    expect(keep.createEmbeddedDocuments).toHaveBeenCalledWith('Token', [actor.unsaved]);
    expect(token).toMatchObject({ id: 'new', name: 'Goblin (2)' });
  });

  it('replaces the prototype detection modes on the unsaved token instead of merging them', async () => {
    const { store, actor } = setup(13);

    await store.createFromPrototype('keep', { actorId: 'a1', x: 0, y: 0, detectionModes: [{ id: 'seeAll', enabled: true, range: null }] });

    expect(actor.getTokenDocument.mock.calls[0]?.[0]).not.toHaveProperty('detectionModes');
    expect(actor.unsaved.updateSource).toHaveBeenCalledWith({ detectionModes: [{ id: 'seeAll', enabled: true, range: null }] });
  });

  describe('a prototype that appends a number', () => {
    const NUMBERED = { appendNumber: true };
    const BY_CANVAS: CoreTokenNumbering = { byCanvasScene: true, canvasSceneId: null };

    it.each<[string, CoreTokenNumbering]>([
      ['no scene is on the canvas', BY_CANVAS],
      ['another scene is on the canvas', { byCanvasScene: true, canvasSceneId: 'crypt' }]
    ])('is numbered here by the scene of the token when the core counts on the canvas and %s', async (_case, numbering) => {
      const { store, actor, keep } = setup(13, { numbering, prototype: NUMBERED });
      const placed = keep.tokens.contents;
      (placed[0] as { name: string }).name = 'Goblin (1)';
      (placed[1] as { name: string }).name = 'Goblin (2)';

      await store.createFromPrototype('keep', { actorId: 'a1', x: 100, y: 200, hidden: true });

      expect(actor.getTokenDocument).not.toHaveBeenCalled();
      expect(actor.clone).toHaveBeenCalledWith({ prototypeToken: { appendNumber: false } }, { keepId: true });
      expect(actor.copy.getTokenDocument).toHaveBeenCalledWith({ actorId: 'a1', x: 100, y: 200, hidden: true }, { parent: keep });
      expect(actor.copy.unsaved.updateSource).toHaveBeenCalledWith({ name: 'Goblin (2)' });
      expect(keep.createEmbeddedDocuments).toHaveBeenCalledWith('Token', [actor.copy.unsaved]);
    });

    it('keeps the name the draft brings', async () => {
      const { store, actor } = setup(13, { numbering: BY_CANVAS, prototype: NUMBERED });

      await store.createFromPrototype('keep', { actorId: 'a1', x: 0, y: 0, name: 'Boss' });

      expect(actor.copy.getTokenDocument.mock.calls[0]?.[0]).toMatchObject({ name: 'Boss' });
      expect(actor.copy.unsaved.updateSource).not.toHaveBeenCalled();
    });

    it.each<[string, SetupOptions]>([
      ['the core counts on the scene of the token', { numbering: { byCanvasScene: false, canvasSceneId: null }, prototype: NUMBERED }],
      ['the scene on the canvas is the scene of the token', { numbering: { byCanvasScene: true, canvasSceneId: 'keep' }, prototype: NUMBERED }],
      ['the prototype is linked to its actor', { numbering: BY_CANVAS, prototype: { ...NUMBERED, actorLink: true } }],
      ['the prototype appends no number', { numbering: BY_CANVAS, prototype: { appendNumber: false } }]
    ])('is left to the core when %s', async (_case, options) => {
      const { store, actor, keep } = setup(13, options);

      await store.createFromPrototype('keep', { actorId: 'a1', x: 0, y: 0 });

      expect(actor.clone).not.toHaveBeenCalled();
      expect(actor.getTokenDocument).toHaveBeenCalledWith({ actorId: 'a1', x: 0, y: 0 }, { parent: keep });
      expect(actor.unsaved.updateSource).not.toHaveBeenCalled();
    });
  });

  it('fails for a scene that does not exist', async () => {
    await expect(setup().store.createFromPrototype('nowhere', { actorId: 'a1', x: 0, y: 0 })).rejects.toThrow(SceneNotFoundError);
  });

  it('finds every token of an actor on every scene', () => {
    expect(setup().store.listActorTokens('a1')).toEqual([
      { sceneId: 'keep', sceneName: 'Keep', sceneActive: true, tokenId: 't1', name: 'Goblin', x: 0, y: 0, elevation: 0, hidden: false, actorLink: false },
      { sceneId: 'crypt', sceneName: 'Crypt', sceneActive: false, tokenId: 't3', name: 'Goblin', x: 50, y: 60, elevation: 5, hidden: true, actorLink: true }
    ]);
  });
});
