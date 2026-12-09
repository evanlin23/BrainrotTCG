import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import type { Plugin } from 'vite';

import { SET_FILE, stripBuildOnlyText } from './set-text-fields.ts';

export { BUILD_ONLY_CARD_FIELDS, SET_FILE, stripBuildOnlyText } from './set-text-fields.ts';

/** The module src/data/cardFlavor.ts imports on demand: one chunk holding every card's flavor text. */
export const CARD_FLAVOR_MODULE = 'virtual:card-flavor';
// Not the usual `\0` prefix: the chunk is named after this id, and a leading `_` (what `\0` becomes)
// marks a file some static hosts skip. The plugin runs first (enforce: 'pre'), so its load answers.
const RESOLVED_FLAVOR_MODULE = 'virtual-card-flavor';

interface SetFileCards {
  id: string;
  version: number;
  cards: { id: string; flavor?: string }[];
}

/**
 * Flavor text by collection key (`set/card`), as the registry resolves a card (getCardDefinition):
 * from the newest version of its set that has it. Cards without flavor have no entry.
 */
export const cardFlavors = (sets: readonly SetFileCards[]): Record<string, string> => {
  const flavors: Record<string, string> = {};
  const seen = new Set<string>();
  for (const set of [...sets].sort((a, b) => b.version - a.version)) {
    for (const card of set.cards) {
      const key = `${set.id}/${card.id}`;
      if (seen.has(key)) continue;
      seen.add(key);
      if (card.flavor) flavors[key] = card.flavor;
    }
  }
  return flavors;
};

/** Every set file under `setsDir` (`<set>/set.json` and `<set>/set.v<N>.json`). */
export const setFilesIn = (setsDir: string): string[] =>
  readdirSync(setsDir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .flatMap((entry) => readdirSync(path.join(setsDir, entry.name)).filter((name) => /^set(\.v\d+)?\.json$/.test(name)).map((name) => path.join(setsDir, entry.name, name)))
    .sort();

/**
 * Splits card text out of the set data the browser loads up front (#1365). In the production build
 * every set file loses BUILD_ONLY_CARD_FIELDS. In every mode (build, dev server, Vitest) it serves
 * CARD_FLAVOR_MODULE from the set files on disk, so the close-up reads flavor the same way everywhere.
 */
export const setTextSplit = (): Plugin => {
  let build = false;
  let setsDir = '';
  let stripped = 0;
  return {
    name: 'set-text-split',
    enforce: 'pre',
    configResolved(config) {
      build = config.command === 'build';
      setsDir = path.join(config.root, 'src', 'content', 'sets');
    },
    resolveId: (id) => (id === CARD_FLAVOR_MODULE ? RESOLVED_FLAVOR_MODULE : null),
    load(id) {
      if (id !== RESOLVED_FLAVOR_MODULE) return null;
      const files = setFilesIn(setsDir);
      for (const file of files) this.addWatchFile(file);
      return `export default ${JSON.stringify(cardFlavors(files.map((file) => JSON.parse(readFileSync(file, 'utf8')) as SetFileCards)))};`;
    },
    transform(code, id) {
      if (!build || !SET_FILE.test(id.replace(/[?#].*$/, ''))) return null;
      stripped += 1;
      return stripBuildOnlyText(code);
    },
    buildEnd(error) {
      if (build && !error && stripped === 0) throw new Error('set-text-split: no set file was transformed; update SET_FILE in scripts/set-text-split.ts');
    },
  };
};
