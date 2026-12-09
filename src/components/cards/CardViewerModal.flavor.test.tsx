// @vitest-environment jsdom
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getSetCards } from '../../data/cards';
import { ALL_SET_VERSIONS, DEFAULT_SET_ID } from '../../content/sets';

// The flavor text is fetched on demand (#1365): each test decides when, and whether, it arrives.
const flavorData = vi.hoisted(() => ({ loaded: null as Record<string, string> | null, load: (): Promise<Record<string, string>> => Promise.reject(new Error('unset')) }));
vi.mock('../../data/cardFlavor', () => ({
  loadedCardFlavors: () => flavorData.loaded,
  loadCardFlavors: () => flavorData.load(),
}));
const { default: CardViewerModal } = await import('./CardViewerModal');

const deferred = () => {
  let resolve!: (value: Record<string, string>) => void;
  let reject!: (error: Error) => void;
  const promise = new Promise<Record<string, string>>((res, rej) => { resolve = res; reject = rej; });
  return { promise, resolve, reject };
};

describe('CardViewerModal flavor text, loaded on demand (#1365)', () => {
  let root: Root;
  let container: HTMLElement;
  const card = getSetCards(DEFAULT_SET_ID)[0];
  const FLAVOR = { [card.key]: 'A line of flavor for the close-up.' };
  const flavor = () => document.querySelector('.card-viewer-flavor:not(.card-viewer-flavor-pending)')?.textContent;
  const pending = () => document.querySelector('.card-viewer-flavor-pending');
  const open = () => act(() => root.render(<CardViewerModal card={card} onClose={() => {}} />));
  const close = () => act(() => root.render(<></>));

  beforeEach(() => {
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
    vi.stubGlobal('ResizeObserver', class { observe() {} unobserve() {} disconnect() {} });
    vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
    flavorData.loaded = null;
    container = document.body.appendChild(document.createElement('div'));
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => root.unmount());
    container.remove();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('holds a line while the text loads, then shows it; the card and its details never wait', async () => {
    const request = deferred();
    flavorData.load = vi.fn(() => request.promise);
    open();
    expect(pending()?.getAttribute('aria-hidden')).toBe('true');
    // Hidden stand-in text as long as real flavor, so it wraps to the same lines (CardViewer.css).
    const lengths = ALL_SET_VERSIONS.flatMap((set) => set.cards.map((c) => c.flavor?.length ?? 0)).filter(Boolean);
    expect(pending()!.textContent!.length).toBeGreaterThanOrEqual(Math.min(...lengths));
    expect(pending()!.textContent!.length).toBeLessThanOrEqual(Math.max(...lengths));
    expect(flavor()).toBeUndefined();
    expect(document.querySelector('.card-viewer-card img')?.getAttribute('alt')).toBe(card.name);
    expect(document.querySelector('.card-viewer-identity')).not.toBeNull();
    await act(async () => request.resolve(FLAVOR));
    expect(flavor()).toBe(FLAVOR[card.key]);
    expect(pending()).toBeNull();
    expect(flavorData.load).toHaveBeenCalledTimes(1);
  });

  it('shows text that has already loaded at once, without asking again', () => {
    flavorData.loaded = FLAVOR;
    flavorData.load = vi.fn(() => Promise.resolve(FLAVOR));
    open();
    expect(flavor()).toBe(FLAVOR[card.key]);
    expect(pending()).toBeNull();
    expect(flavorData.load).not.toHaveBeenCalled();
  });

  it('shows no line for a card without flavor text', async () => {
    flavorData.load = () => Promise.resolve({});
    open();
    await act(async () => {});
    expect(flavor()).toBeUndefined();
    expect(pending()).toBeNull();
  });

  it("keeps the flavor a stored card the registry doesn't know brings with it, loaded or not", async () => {
    const stored = { ...card, key: 'gone-set/gone-card', flavor: 'Kept from an older save.' };
    const request = deferred();
    flavorData.load = vi.fn(() => request.promise);
    act(() => root.render(<CardViewerModal card={stored} onClose={() => {}} />));
    expect(flavor()).toBe(stored.flavor);
    expect(pending()).toBeNull();
    await act(async () => request.resolve(FLAVOR));
    expect(flavor()).toBe(stored.flavor);
  });

  it('leaves the text out if it fails to load, and the next close-up asks again', async () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
    const failing = deferred();
    flavorData.load = vi.fn(() => failing.promise);
    open();
    await act(async () => failing.reject(new Error('chunk failed')));
    expect(pending()).toBeNull();
    expect(flavor()).toBeUndefined();
    expect(document.querySelector('.card-viewer-identity')).not.toBeNull();
    expect(consoleError).toHaveBeenCalledWith('Card flavor text failed to load', expect.any(Error));

    close();
    flavorData.load = vi.fn(() => Promise.resolve(FLAVOR));
    open();
    await act(async () => {});
    expect(flavorData.load).toHaveBeenCalledTimes(1);
    expect(flavor()).toBe(FLAVOR[card.key]);
  });
});
