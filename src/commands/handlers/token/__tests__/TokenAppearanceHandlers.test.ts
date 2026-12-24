import { createCreateTokenHandler } from '../CreateTokenHandler';
import { createGetActorTokensHandler } from '../GetActorTokensHandler';
import { createGetPrototypeTokenHandler } from '../GetPrototypeTokenHandler';
import { createGetTokenHandler } from '../GetTokenHandler';
import { createGetTokenImagesHandler } from '../GetTokenImagesHandler';
import { createUpdatePrototypeTokenHandler } from '../UpdatePrototypeTokenHandler';
import { createUpdateTokenHandler } from '../UpdateTokenHandler';
import type { FoundryPrototypeActor, FoundryTokenDocument, FoundryTokenSource, TokenAppearanceGame } from '../tokenTypes';

function source(overrides: Partial<FoundryTokenSource> = {}): FoundryTokenSource {
  return {
    name: 'Goblin',
    displayName: 0,
    actorLink: false,
    width: 1,
    height: 1,
    depth: 1,
    texture: { src: 'goblin.webp', anchorX: 0.5, anchorY: 0.5, fit: 'contain', scaleX: 1, scaleY: 1, tint: '#ffffff', alphaThreshold: 0.75 },
    lockRotation: false,
    rotation: 0,
    alpha: 1,
    disposition: -1,
    displayBars: 0,
    bar1: { attribute: 'attributes.hp' },
    bar2: { attribute: null },
    light: {
      negative: false,
      priority: 0,
      alpha: 0.5,
      angle: 360,
      bright: 0,
      color: null,
      coloration: 1,
      dim: 0,
      attenuation: 0.5,
      luminosity: 0.5,
      saturation: 0,
      contrast: 0,
      shadows: 0,
      animation: { type: null, speed: 5, intensity: 5, reverse: false },
      darkness: { min: 0, max: 1 }
    },
    sight: { enabled: true, range: 60, angle: 360, visionMode: 'darkvision', color: null, attenuation: 0, brightness: 0, saturation: -1, contrast: 0 },
    detectionModes: { basicSight: { enabled: true, range: 60 } },
    occludable: { radius: 0 },
    ring: { enabled: false, colors: { ring: null, background: null }, effects: 1, subject: { scale: 1, texture: null } },
    turnMarker: { mode: 1, animation: null, src: null, disposition: false },
    movementAction: null,
    shape: 4,
    locked: false,
    sort: 0,
    ...overrides
  };
}

function tokenDocument(id: string): FoundryTokenDocument {
  const doc: FoundryTokenDocument = {
    id,
    name: 'Goblin',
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
    actorLink: false,
    actor: null,
    _source: source(),
    update: jest.fn(),
    delete: jest.fn()
  };
  (doc.update as jest.Mock).mockImplementation((data: Record<string, unknown>) => {
    Object.assign(doc, data);
    return Promise.resolve(doc);
  });
  return doc;
}

type PrototypeSource = FoundryPrototypeActor['_source']['prototypeToken'];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * The merge of `Actor#getTokenDocument` (checked against 14.371): its data
 * goes over the prototype key by key, and a key given as `undefined` wipes
 * the prototype's value.
 */
function mergedLikeCore(prototype: Record<string, unknown>, data: Record<string, unknown>): Record<string, unknown> {
  const merged = { ...prototype };
  for (const [key, value] of Object.entries(data)) {
    const current = merged[key];
    merged[key] = isRecord(current) && isRecord(value) ? mergedLikeCore(current, value) : value;
  }
  return merged;
}

type UnsavedLikeCore = Record<string, unknown> & { name: string; updateSource: jest.Mock };

interface Setup {
  deps: { gameProvider: { getGame(): TokenAppearanceGame }; globals: () => object; generation: () => number };
  token: FoundryTokenDocument;
  create: jest.Mock<Promise<FoundryTokenDocument[]>, [string, unknown[]]>;
  actor: FoundryPrototypeActor & { getTokenDocument: jest.Mock; clone: jest.Mock };
}

function setup(prototype: Partial<PrototypeSource> = {}): Setup {
  const token = tokenDocument('t1');
  const placed = new Map<string, FoundryTokenDocument>([['t1', token]]);
  const create: Setup['create'] = jest.fn<Promise<FoundryTokenDocument[]>, [string, unknown[]]>(() => {
    const created = tokenDocument('t2');
    placed.set(created.id, created);
    return Promise.resolve([created]);
  });
  const prototypeToken: PrototypeSource = { ...source(), randomImg: true, appendNumber: true, prependAdjective: false, ...prototype };
  const unsavedLikeCore = (data: Record<string, unknown>): Promise<UnsavedLikeCore> => {
    const merged = mergedLikeCore({ ...prototypeToken }, data);
    const unsaved: UnsavedLikeCore = { ...merged, name: String(merged['name']), updateSource: jest.fn() };
    unsaved.updateSource.mockImplementation((changes: Record<string, unknown>) => Object.assign(unsaved, changes));
    return Promise.resolve(unsaved);
  };
  const actor: Setup['actor'] = {
    id: 'a1',
    _source: { prototypeToken },
    update: jest.fn().mockResolvedValue(undefined),
    getTokenImages: jest.fn().mockResolvedValue(['goblin-1.webp']),
    getTokenDocument: jest.fn(unsavedLikeCore),
    clone: jest.fn((): FoundryPrototypeActor => ({ ...actor, getTokenDocument: jest.fn(unsavedLikeCore) }))
  };
  const scene = {
    id: 'keep',
    name: 'Keep',
    active: true,
    tokens: { get: (id: string) => placed.get(id), contents: [token] },
    createEmbeddedDocuments: create
  };
  const game = {
    scenes: { get: (id: string) => (id === 'keep' ? scene : undefined), active: scene, contents: [scene] },
    actors: { get: (id: string) => (id === 'a1' ? { ...actor, name: 'Goblin' } : undefined) }
  } as unknown as TokenAppearanceGame;
  const globals = (): object => ({
    CONFIG: { Canvas: { visionModes: { basic: { vision: { defaults: {} } }, darkvision: { vision: { defaults: { saturation: -1, attenuation: 0 } } } } } }
  });
  return { deps: { gameProvider: { getGame: () => game }, globals, generation: () => 14 }, token, create, actor };
}

describe('token appearance handlers', () => {
  it('creates a bare token with appearance fields when the prototype is declined, and returns the appearance on request', async () => {
    const { deps, create, actor } = setup();

    const result = await createCreateTokenHandler(deps)({
      actorId: 'a1',
      x: 100,
      y: 200,
      depth: 2,
      light: { dim: 30, color: '#f80' },
      fromPrototype: false,
      includeAppearance: true
    });

    expect(actor.getTokenDocument).not.toHaveBeenCalled();
    expect(create).toHaveBeenCalledWith('Token', [{ actorId: 'a1', x: 100, y: 200, depth: 2, light: { dim: 30, color: '#ff8800' } }]);
    expect(result.id).toBe('t2');
    expect(result.appearance).toMatchObject({ depth: 1, sight: { visionMode: 'darkvision' }, detectionModes: [{ id: 'basicSight', range: 60 }] });
  });

  it('creates a token from the prototype on request', async () => {
    const { deps, actor, create } = setup();

    await createCreateTokenHandler(deps)({ actorId: 'a1', x: 10, y: 20, fromPrototype: true });

    expect(actor.getTokenDocument).toHaveBeenCalledWith({ actorId: 'a1', x: 10, y: 20 }, expect.objectContaining({ parent: expect.anything() as unknown }));
    expect(create).toHaveBeenCalledTimes(1);
    await expect(createCreateTokenHandler(deps)({ actorId: 'ghost', x: 10, y: 20, fromPrototype: true })).rejects.toThrow(
      'Actor not found: ghost'
    );
  });

  describe('create-token without fromPrototype', () => {
    const OGRE: Partial<PrototypeSource> = {
      name: 'Ogre',
      width: 2,
      height: 2,
      disposition: 1,
      displayName: 50,
      texture: { ...source().texture, src: 'ogre.webp', scaleX: -1, tint: '#00ff00' },
      light: { ...source().light, dim: 40, bright: 20 }
    };

    it('starts from the prototype of the actor, handing the core nothing but the actor and the position', async () => {
      const { deps, actor, create } = setup(OGRE);

      await createCreateTokenHandler(deps)({ actorId: 'a1', x: 1000, y: 1000 });

      expect(actor.getTokenDocument.mock.calls[0]?.[0]).toStrictEqual({ actorId: 'a1', x: 1000, y: 1000 });
      expect(create.mock.calls[0]?.[1][0]).toMatchObject({
        actorId: 'a1',
        x: 1000,
        y: 1000,
        name: 'Ogre',
        texture: { src: 'ogre.webp', scaleX: -1, scaleY: 1, tint: '#00ff00' },
        disposition: 1,
        displayName: 50,
        width: 2,
        height: 2,
        actorLink: false,
        sight: { enabled: true, range: 60, visionMode: 'darkvision' },
        light: { dim: 40, bright: 20 }
      });
    });

    it('puts the params of the request, and only those, over the prototype', async () => {
      const { deps, actor, create } = setup(OGRE);

      await createCreateTokenHandler(deps)({ actorId: 'a1', x: 0, y: 0, hidden: true, elevation: 10, rotation: 45, scale: 1.5, actorLink: true });

      expect(actor.getTokenDocument.mock.calls[0]?.[0]).toStrictEqual({
        actorId: 'a1',
        x: 0,
        y: 0,
        hidden: true,
        elevation: 10,
        rotation: 45,
        actorLink: true,
        texture: { scaleX: -1.5, scaleY: 1.5 }
      });
      expect(create.mock.calls[0]?.[1][0]).toMatchObject({
        hidden: true,
        elevation: 10,
        rotation: 45,
        actorLink: true,
        name: 'Ogre',
        texture: { src: 'ogre.webp', scaleX: -1.5, scaleY: 1.5, tint: '#00ff00' },
        disposition: 1,
        width: 2,
        light: { dim: 40 }
      });
    });

    it('unlinks the token of a linked prototype on request, keeping its name and image', async () => {
      const { deps, create } = setup({ ...OGRE, actorLink: true });

      await createCreateTokenHandler(deps)({ actorId: 'a1', x: 0, y: 0, actorLink: false });

      expect(create.mock.calls[0]?.[1][0]).toMatchObject({ actorLink: false, name: 'Ogre', texture: { src: 'ogre.webp' } });
    });

    it('numbers the token by its own scene where the core would count the scene on the canvas', async () => {
      const { deps, actor, create } = setup(OGRE);
      const handler = createCreateTokenHandler({ ...deps, numbering: () => ({ byCanvasScene: true, canvasSceneId: null }) });

      await handler({ actorId: 'a1', x: 0, y: 0 });

      expect(actor.getTokenDocument).not.toHaveBeenCalled();
      expect(actor.clone).toHaveBeenCalledWith({ prototypeToken: { appendNumber: false } }, { keepId: true });
      expect(create.mock.calls[0]?.[1][0]).toMatchObject({ name: 'Ogre (1)', texture: { src: 'ogre.webp' }, disposition: 1 });
    });

    it('creates the bare token it always did for an actor the world does not have', async () => {
      const { deps, actor, create } = setup(OGRE);

      await createCreateTokenHandler(deps)({ actorId: 'ghost', x: 5, y: 6, hidden: true });

      expect(actor.getTokenDocument).not.toHaveBeenCalled();
      expect(create).toHaveBeenCalledWith('Token', [{ actorId: 'ghost', x: 5, y: 6, hidden: true }]);
    });
  });

  it('applies the vision mode defaults on update when asked to', async () => {
    const { deps, token } = setup();

    await createUpdateTokenHandler(deps)({ tokenId: 't1', sight: { visionMode: 'darkvision', applyModeDefaults: true, range: 30 } });

    expect(token.update).toHaveBeenCalledWith({ sight: { saturation: -1, attenuation: 0, visionMode: 'darkvision', range: 30 } });
  });

  it('rejects a field the running generation does not store', async () => {
    const { deps } = setup();
    await expect(createUpdateTokenHandler(deps)({ tokenId: 't1', texture: { offsetX: 3 } })).rejects.toThrow(
      'Token texture offset and rotation are not available in Foundry 14 or newer'
    );
  });

  it('rejects an invalid value and reports a missing token', async () => {
    const { deps } = setup();
    await expect(createUpdateTokenHandler(deps)({ tokenId: 't1', alpha: 2 })).rejects.toThrow('alpha');
    await expect(createUpdateTokenHandler(deps)({ tokenId: 'ghost', hidden: true })).rejects.toThrow('Token not found: ghost');
  });

  it('adds the appearance to get-token only on request', async () => {
    const { deps } = setup();
    const handler = createGetTokenHandler(deps);

    expect(await handler({ tokenId: 't1' })).not.toHaveProperty('appearance');
    expect((await handler({ tokenId: 't1', includeAppearance: true })).appearance).toMatchObject({ shape: 'rectangle-1', locked: false, sort: 0 });
  });

  it('reads and updates the prototype token', async () => {
    const { deps, actor } = setup();

    expect(await createGetPrototypeTokenHandler(deps)({ actorId: 'a1' })).toMatchObject({
      actorId: 'a1',
      name: 'Goblin',
      randomImg: true,
      appendNumber: true,
      sight: { visionMode: 'darkvision' }
    });
    await createUpdatePrototypeTokenHandler(deps)({ actorId: 'a1', name: 'Gob', disposition: 'neutral' });
    expect(actor.update).toHaveBeenCalledWith({ prototypeToken: { name: 'Gob', disposition: 0 } });
    await expect(createGetPrototypeTokenHandler(deps)({ actorId: 'ghost' })).rejects.toThrow('Actor not found: ghost');
  });

  it('lists the tokens of an actor and its wildcard images', async () => {
    const { deps } = setup();

    expect(await createGetActorTokensHandler(deps)({ actorId: 'a1' })).toEqual({
      actorId: 'a1',
      tokens: [
        { sceneId: 'keep', sceneName: 'Keep', sceneActive: true, tokenId: 't1', name: 'Goblin', x: 100, y: 200, elevation: 0, hidden: false, actorLink: false }
      ]
    });
    expect(await createGetTokenImagesHandler(deps)({ actorId: 'a1' })).toEqual({ actorId: 'a1', randomImg: true, images: ['goblin-1.webp'] });
    await expect(createGetTokenImagesHandler(deps)({ actorId: '' })).rejects.toThrow('actorId');
  });
});
