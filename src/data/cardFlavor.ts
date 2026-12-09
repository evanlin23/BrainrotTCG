/**
 * Card flavor text, fetched on demand. The production bundle's set data leaves it out (#1365,
 * scripts/set-text-split.ts) so it isn't downloaded before the first screen; only a card's close-up
 * shows it. Nothing here touches packs, proofs or saves: those read the registry, which keeps every
 * field they need.
 */
type Flavors = Readonly<Record<string, string>>;

let pending: Promise<Flavors> | null = null;
let loaded: Flavors | null = null;

/** Every card's flavor by collection key, once it has loaded (null before, or after a failed load). */
export const loadedCardFlavors = (): Flavors | null => loaded;

/** Fetches every card's flavor text, one request shared by all callers. A failed request is forgotten, so the next call asks again. */
export const loadCardFlavors = (): Promise<Flavors> =>
  (pending ??= import('virtual:card-flavor').then(
    (module) => (loaded = module.default),
    (error: unknown) => {
      pending = null;
      throw error;
    },
  ));
