// No Node imports: the app's own tests use this too (src/test/productionSetData.integration.test.ts).

/**
 * The set files the browser bundle imports (src/content/sets/index.ts): set.json and the frozen
 * set.v<N>.json copies of released versions.
 */
export const SET_FILE = /[\\/]src[\\/]content[\\/]sets[\\/][^\\/]+[\\/]set(?:\.v\d+)?\.json$/;

/**
 * Card fields the production bundle's set data leaves out (#1365), none of which proofs, packs or
 * saves need (spec/PULL_SPEC.md section 3 lists what verification reads):
 * - `art`: the brief for the SVG art and Gemini prompts. Nothing in the browser reads it.
 * - `caption`: printed on the card picture by the card build. Nothing in the browser reads it.
 * - `flavor`: shown only in a card's close-up, which loads it on demand from CARD_FLAVOR_MODULE
 *   (scripts/set-text-split.ts).
 * Together they are about two thirds of every set's bytes. The card builds, previews, static API, set
 * locks and the verifier read the files on disk, which are never changed.
 */
export const BUILD_ONLY_CARD_FIELDS = ['art', 'caption', 'flavor'] as const;

/** A set file's JSON without BUILD_ONLY_CARD_FIELDS, every other key kept in order. */
export const stripBuildOnlyText = (json: string): string => {
  const set = JSON.parse(json) as { cards?: Record<string, unknown>[] };
  if (!Array.isArray(set.cards)) throw new Error('set-text-split: a set file has no cards array');
  const keep = ([key]: [string, unknown]) => !(BUILD_ONLY_CARD_FIELDS as readonly string[]).includes(key);
  return JSON.stringify({ ...set, cards: set.cards.map((card) => Object.fromEntries(Object.entries(card).filter(keep))) });
};
