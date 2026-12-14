/**
 * H5 Games Ads (Ad Placement API) on web: the ad-break calls pushed onto the
 * adsbygoogle queue, and the reuse of the library tag already present in the
 * /play <head>. Runs with a hand-made window/document under Platform 'web'.
 */
type Cmd = Record<string, unknown> & {
  beforeAd?: () => void;
  adBreakDone?: (info?: { breakStatus?: string }) => void;
};

jest.mock('react-native', () => ({ Platform: { OS: 'web' } }));
jest.mock('../sfx', () => ({ isSfxEnabled: () => false }));

const appended: unknown[] = [];
let existingTag: unknown = null;

function setupDom() {
  appended.length = 0;
  const g = globalThis as unknown as { window: unknown; document: unknown };
  g.window = globalThis;
  g.document = {
    createElement: () => ({ setAttribute: jest.fn() }),
    head: { appendChild: (el: unknown) => appended.push(el) },
    querySelector: () => existingTag,
  };
  (globalThis as unknown as { adsbygoogle?: Cmd[] }).adsbygoogle = [];
}

function queue(): Cmd[] {
  return (globalThis as unknown as { adsbygoogle: Cmd[] }).adsbygoogle;
}

function load(): typeof import('../adsWeb') {
  let mod!: typeof import('../adsWeb');
  jest.isolateModules(() => {
    mod = require('../adsWeb');
  });
  return mod;
}

afterEach(() => {
  existingTag = null;
  delete (globalThis as unknown as { document?: unknown }).document;
});

describe('web ad breaks', () => {
  it('reuses the adsbygoogle tag already in the page instead of loading it twice', () => {
    setupDom();
    existingTag = {};
    load().initWebAds();
    expect(appended).toHaveLength(0);
    expect(queue()[0]).toEqual({ preloadAdBreaks: 'on', sound: 'off' });
  });

  it('injects the library when the page has none', () => {
    setupDom();
    load().initWebAds();
    expect(appended).toHaveLength(1);
  });

  it("uses type 'next' between games and resolves true once an ad was shown", async () => {
    setupDom();
    const p = load().showWebInterstitial('next');
    const cmd = queue().find((c) => c.type);
    expect(cmd).toMatchObject({ type: 'next', name: 'next_game' });
    cmd!.beforeAd!();
    cmd!.adBreakDone!({ breakStatus: 'viewed' });
    await expect(p).resolves.toBe(true);
  });

  it("defaults to 'browse' and resolves false when no ad was available", async () => {
    setupDom();
    const p = load().showWebInterstitial();
    const cmd = queue().find((c) => c.type);
    expect(cmd).toMatchObject({ type: 'browse', name: 'game_over' });
    cmd!.adBreakDone!({ breakStatus: 'frequencyCapped' });
    await expect(p).resolves.toBe(false);
  });
});
