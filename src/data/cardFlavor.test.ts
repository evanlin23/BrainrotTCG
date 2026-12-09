import { afterEach, describe, expect, it, vi } from 'vitest';
import { ALL_SET_VERSIONS, getCardDefinition } from '../content/sets';

afterEach(() => {
  vi.doUnmock('virtual:card-flavor');
  vi.resetModules();
});

describe('loadCardFlavors (#1365)', () => {
  it("loads every card's flavor once, shared by all callers, and keeps it", async () => {
    const { loadCardFlavors, loadedCardFlavors } = await import('./cardFlavor');
    expect(loadedCardFlavors()).toBeNull();
    const first = loadCardFlavors();
    expect(loadCardFlavors()).toBe(first);
    const flavors = await first;
    expect(loadedCardFlavors()).toBe(flavors);
    const set = ALL_SET_VERSIONS.find((s) => s.cards.some((card) => card.flavor))!;
    const card = set.cards.find((c) => c.flavor)!;
    expect(flavors[`${set.id}/${card.id}`]).toBe(getCardDefinition(set.id, card.id)?.flavor);
  });

  it('forgets a failed load, so the next call asks again', async () => {
    let fail = true;
    vi.doMock('virtual:card-flavor', () => {
      if (fail) throw new Error('chunk failed');
      return { default: { 'a/b': 'text' } };
    });
    const { loadCardFlavors, loadedCardFlavors } = await import('./cardFlavor');
    await expect(loadCardFlavors()).rejects.toThrow();
    expect(loadedCardFlavors()).toBeNull();
    fail = false;
    await expect(loadCardFlavors()).resolves.toEqual({ 'a/b': 'text' });
    expect(loadedCardFlavors()).toEqual({ 'a/b': 'text' });
  });
});
