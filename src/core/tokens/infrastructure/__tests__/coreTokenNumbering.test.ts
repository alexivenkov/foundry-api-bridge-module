import { coreTokenNumbering } from '../coreTokenNumbering';

describe('coreTokenNumbering', () => {
  it.each([
    [11, undefined, true],
    [12, 331, true],
    [13, 351, true],
    [14, 356, true],
    [14, 357, false],
    [14, 371, false],
    [15, 300, false]
  ])('generation %d build %s counts on the canvas: %s', (generation, build, byCanvasScene) => {
    expect(coreTokenNumbering(generation, { game: { release: { build } } }).byCanvasScene).toBe(byCanvasScene);
  });

  it('reads a core it cannot identify as the newest', () => {
    expect(coreTokenNumbering(0, { game: { release: { build: 100 } } }).byCanvasScene).toBe(false);
    expect(coreTokenNumbering(14, {}).byCanvasScene).toBe(false);
  });

  it('names the scene on the canvas, null when it shows none', () => {
    expect(coreTokenNumbering(13, { canvas: { scene: { id: 'keep' } } }).canvasSceneId).toBe('keep');
    expect(coreTokenNumbering(13, { canvas: { scene: null } }).canvasSceneId).toBeNull();
    expect(coreTokenNumbering(13, {}).canvasSceneId).toBeNull();
  });
});
