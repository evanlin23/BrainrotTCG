import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { resolveConfig, type Plugin } from 'vite';
import { describe, expect, it } from 'vitest';
import engineVectors from '../spec/vectors.json';
import pythonVectors from '../spec/vectors-python.json';
import { ALL_SET_VERSIONS, getCardDefinition } from '../src/content/sets/index.ts';
import { checkProfile, decodeProof, fromHex, generatePack, pullId, setKey, validateSet, verifyProfile, verifyProof, type PulledCard, type ProofRule, type SetDefinition } from '../src/engine/index.ts';
import { checkSetText, decodeJsEscapes, MIN_CHECKED_CAPTION } from './check-site.ts';
import { BUILD_ONLY_CARD_FIELDS, CARD_FLAVOR_MODULE, cardFlavors, SET_FILE, setFilesIn, setTextSplit, stripBuildOnlyText } from './set-text-split.ts';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const SETS_DIR = path.join(ROOT, 'src', 'content', 'sets');
const setFiles = setFilesIn(SETS_DIR);

/** The registry as the production bundle has it: every set file after the build's transform. */
const productionSets = setFiles.map((file) => validateSet(JSON.parse(stripBuildOnlyText(readFileSync(file, 'utf8'))) as SetDefinition));
const productionByKey = new Map(productionSets.map((set) => [setKey(set), set]));
const productionLookup = (id: string, version: number) => productionByKey.get(`${id}@${version}`);
const fullLookup = (id: string, version: number) => ALL_SET_VERSIONS.find((set) => set.id === id && set.version === version);

const hooks = (plugin: Plugin) => plugin as unknown as {
  configResolved: (config: { command: 'build' | 'serve'; root: string }) => void;
  transform: (code: string, id: string) => string | null;
  resolveId: (id: string) => string | null;
  buildEnd: (error?: Error) => void;
};
const pluginFor = (command: 'build' | 'serve') => {
  const plugin = hooks(setTextSplit());
  plugin.configResolved({ command, root: ROOT });
  return plugin;
};

describe('card text in the browser bundle (#1365)', () => {
  it('drops each card\'s art, caption and flavor and keeps every other key, in order', () => {
    const input = { id: 'x', name: 'X', version: 2, cards: [{ id: 'a', name: 'A', art: 'a brief', rarity: 'COMMON', caption: 'c', flavor: 'f', year: 2020 }, { id: 'b', name: 'B', rarity: 'RARE' }] };
    const out = JSON.parse(stripBuildOnlyText(JSON.stringify(input)));
    expect(out).toEqual({ ...input, cards: [{ id: 'a', name: 'A', rarity: 'COMMON', year: 2020 }, { id: 'b', name: 'B', rarity: 'RARE' }] });
    expect(Object.keys(out)).toEqual(Object.keys(input));
    expect(Object.keys(out.cards[0])).toEqual(['id', 'name', 'rarity', 'year']);
    expect(BUILD_ONLY_CARD_FIELDS).toEqual(['art', 'caption', 'flavor']);
  });

  it('refuses a set file without cards instead of passing it through', () => {
    expect(() => stripBuildOnlyText('{"id":"x"}')).toThrow(/no cards array/);
  });

  it.each(setFiles.map((file) => [path.relative(SETS_DIR, file), file]))('%s keeps all its data except the build-only card text', (_name, file) => {
    const original = JSON.parse(readFileSync(file, 'utf8')) as { cards: Record<string, unknown>[] };
    const out = JSON.parse(stripBuildOnlyText(readFileSync(file, 'utf8'))) as typeof original;
    expect(out.cards.some((card) => BUILD_ONLY_CARD_FIELDS.some((field) => field in card))).toBe(false);
    expect(out).toEqual({ ...original, cards: original.cards.map(({ art: _art, caption: _caption, flavor: _flavor, ...card }) => card) });
  });

  it('finds the set files the registry imports, on any platform', () => {
    expect(setFiles.length).toBe(ALL_SET_VERSIONS.length);
    for (const file of setFiles) {
      expect(SET_FILE.test(file)).toBe(true);
      expect(SET_FILE.test(file.replaceAll('/', '\\'))).toBe(true);
    }
    expect(SET_FILE.test('/repo/src/content/sets/index.ts')).toBe(false);
    expect(SET_FILE.test('/repo/package.json')).toBe(false);
    expect(SET_FILE.test('/repo/src/content/sets/genesis/cards.json')).toBe(false);
  });

  it('is in the resolved production build, where it strips set files; the dev server and Vitest keep them whole', async () => {
    const json = JSON.stringify({ cards: [{ id: 'a', art: 'brief', caption: 'c', flavor: 'f' }] });
    const configFile = path.join(ROOT, 'vite.config.ts');
    const built = (await resolveConfig({ configFile, logLevel: 'silent' }, 'build', 'production')).plugins.find((p) => p.name === 'set-text-split');
    expect(built, 'vite.config.ts registers setTextSplit() for builds').toBeDefined();
    expect(hooks(built!).transform(json, '/repo/src/content/sets/x/set.json?import')).toBe('{"cards":[{"id":"a"}]}');
    expect(hooks(built!).transform(json, '/repo/package.json')).toBeNull();
    const served = (await resolveConfig({ configFile, logLevel: 'silent' }, 'serve', 'development')).plugins.find((p) => p.name === 'set-text-split');
    expect(hooks(served!).transform(json, '/repo/src/content/sets/x/set.json')).toBeNull();
    expect(hooks(served!).resolveId(CARD_FLAVOR_MODULE)).toBe('virtual-card-flavor');
  });

  it('fails a build whose plugin never matched a set file, and not a dev server', () => {
    expect(() => pluginFor('build').buildEnd()).toThrow(/no set file was transformed/);
    expect(() => pluginFor('build').buildEnd(new Error('other'))).not.toThrow();
    expect(() => pluginFor('serve').buildEnd()).not.toThrow();
  });
});

describe('flavor text on demand (virtual:card-flavor)', () => {
  it("serves every card's flavor as the registry resolves the card, and nothing else", async () => {
    // Vitest serves the module through the same plugin the build uses.
    // By its constant: this tsconfig doesn't see src/vite-env.d.ts, where the app declares the module.
    const { default: served } = (await import(/* @vite-ignore */ CARD_FLAVOR_MODULE)) as { default: Record<string, string> };
    const expected: Record<string, string> = {};
    for (const set of ALL_SET_VERSIONS) {
      for (const card of set.cards) {
        const flavor = getCardDefinition(set.id, card.id)?.flavor;
        if (flavor) expected[`${set.id}/${card.id}`] = flavor;
      }
    }
    expect(Object.keys(expected).length).toBeGreaterThan(100);
    expect(served).toEqual(expected);
  });

  it('takes a card from the newest version of its set that has it', () => {
    expect(cardFlavors([
      { id: 's', version: 1, cards: [{ id: 'a', flavor: 'old a' }, { id: 'gone', flavor: 'kept' }, { id: 'b', flavor: 'old b' }] },
      { id: 's', version: 2, cards: [{ id: 'a', flavor: 'new a' }, { id: 'b' }] },
    ])).toEqual({ 's/a': 'new a', 's/gone': 'kept' });
  });
});

/** A card as the vectors list it (spec/engine tests): sets with modifiers add finish and misprint. */
const asVector = ({ cardId, rarity, isHolo, finish, misprint }: PulledCard) =>
  finish === undefined ? { cardId, rarity, isHolo } : { cardId, rarity, isHolo, finish, misprint };

describe.each([
  ['spec/vectors.json', engineVectors],
  ['spec/vectors-python.json', pythonVectors],
])('proofs against the production set data: %s', (_file, vectors) => {
  it('every pack vector re-derives from the stripped sets', () => {
    for (const p of vectors.packs) {
      const [id, version] = p.set.split('@');
      expect(generatePack(productionLookup(id, Number(version))!, fromHex(p.seed)).map(asVector)).toEqual(p.cards);
    }
  });

  it('every valid proof verifies to the same pull, and every invalid one fails the same rule', async () => {
    for (const v of vectors.valid) {
      const pull = await verifyProof(v.proof, productionLookup);
      expect(pull.fingerprint, v.note).toBe(v.fingerprint);
      expect(pullId(decodeProof(v.proof))).toBe(pullId(pull.proof));
      expect(pull.cards.map(asVector)).toEqual(v.cards);
      expect([pull.score.points, pull.score.hand.name, pull.score.hand.multiplier, pull.score.score]).toEqual([v.points, v.hand, v.multiplier, v.score]);
    }
    for (const v of vectors.invalid) {
      const error = await verifyProof(v.proof, productionLookup).then(() => null, (e: { rule?: ProofRule }) => e);
      expect(error?.rule, v.note).toBe(v.rule);
    }
  });

  it('every profile re-opens to the same packs', async () => {
    const { profiles = [], invalidProfiles = [] } = vectors as { profiles?: { profile: string; tickets: string[]; packs: { score: number }[] }[]; invalidProfiles?: { rule: ProofRule; profile: string }[] };
    for (const v of profiles) {
      const { checked, packs } = await verifyProfile(v.profile, productionLookup);
      expect(checked.tickets.map((s) => `${s.id}@${s.version}`)).toEqual(v.tickets);
      expect(packs.map((p) => p.score.score)).toEqual(v.packs.map((p) => p.score));
    }
    for (const v of invalidProfiles) {
      let rule: ProofRule | 'accepted' = 'accepted';
      try {
        if (v.rule === 'claims') await verifyProfile(v.profile, productionLookup);
        else checkProfile(v.profile, productionLookup);
      } catch (error) {
        rule = (error as { rule: ProofRule }).rule;
      }
      expect(rule).toBe(v.rule);
    }
  });
});

it('every set version opens the same packs from its production data as from its files', () => {
  expect(productionSets.length).toBe(ALL_SET_VERSIONS.length);
  for (const set of productionSets) {
    const full = fullLookup(set.id, set.version)!;
    for (let i = 0; i < 200; i++) {
      const seed = new Uint8Array(createHash('sha256').update(`${setKey(set)}/${i}`).digest());
      expect(generatePack(set, seed)).toEqual(generatePack(full, seed));
    }
  }
});

describe('check:site keeps card text where the split puts it', () => {
  const cards = ALL_SET_VERSIONS.flatMap((set) => set.cards);
  const briefs = [...new Set(cards.map((card) => card.art).filter((art): art is string => !!art))];
  const flavors = [...new Set(cards.map((card) => card.flavor).filter((text): text is string => !!text))];
  const flavorChunk = `export default ${JSON.stringify(Object.fromEntries(flavors.map((text, i) => [i, text])))}`;
  /** A string literal as a minifier might write it: single quotes, and every non-ASCII character escaped. */
  const asciiLiteral = (text: string) => `'${[...text].map((ch) => (ch === "'" ? "\\'" : ch === '\\' ? '\\\\' : ch.charCodeAt(0) > 126 ? (ch.codePointAt(0)! > 0xffff ? `\\u{${ch.codePointAt(0)!.toString(16)}}` : `\\u${ch.charCodeAt(0).toString(16).padStart(4, '0')}`) : ch)).join('')}'`;

  it('decodes the escapes a minifier writes', () => {
    expect(decodeJsEscapes(String.raw`"It\u2019s \u{1F431} \x41 \"q\" \'s\' a\\b \n"`)).toBe('"It\u2019s \u{1F431} A "q" \'s\' a\\b \n"');
    expect(decodeJsEscapes(String.raw`\\u0041`)).toBe('\\u0041');
  });

  it('passes a build with flavor only in a later chunk', () => {
    expect(checkSetText(new Map([['assets/index-A.js', 'app'], ['assets/card-flavor-B.js', flavorChunk]]), new Set(['assets/index-A.js']))).toEqual([]);
  });

  it("expects only the newest version's flavor when a later version edits it", () => {
    const base = ALL_SET_VERSIONS[0];
    const withFlavor = (version: number, flavor: string) => ({ ...base, version, cards: [{ ...base.cards[0], flavor }] });
    const sets = [withFlavor(1, 'The old line that version two rewrote'), withFlavor(2, 'The line the newest version prints')];
    const chunk = (flavors: Record<string, string>) => new Map([['assets/index-A.js', 'app'], ['assets/card-flavor-B.js', `export default ${JSON.stringify(flavors)}`]]);
    expect(checkSetText(chunk(cardFlavors(sets)), new Set(['assets/index-A.js']), sets)).toEqual([]);
    expect(checkSetText(chunk({}), new Set(['assets/index-A.js']), sets)).toEqual([
      { path: 'assets/', error: expect.stringMatching(/^1 card flavor text\(s\) missing from the build \("The line the newest/) },
    ]);
  });

  it('finds every art brief however it is quoted or escaped', () => {
    for (const encode of [(t: string) => JSON.stringify(t), asciiLiteral, (t: string) => `\`${t.replaceAll('`', '\\`')}\``]) {
      const scripts = new Map(briefs.map((brief, i) => [`assets/x${i}.js`, `var s=${encode(brief)}`]));
      const flagged = checkSetText(new Map([...scripts, ['assets/card-flavor-B.js', flavorChunk]]), new Set());
      expect(flagged.filter((e) => /art brief/.test(e.error)).map((e) => e.path)).toEqual([...scripts.keys()]);
    }
  });

  it('finds a caption anywhere and flavor text up front, and a build missing the flavor chunk', () => {
    const caption = cards.map((card) => card.caption!).find((text) => text.length >= MIN_CHECKED_CAPTION && !flavors.some((f) => f.includes(text)) && !cards.some((c) => c.name.includes(text)))!;
    const errors = checkSetText(new Map([
      ['assets/index-A.js', `x=${asciiLiteral(flavors[0])}`],
      ['assets/later-C.js', `y=${asciiLiteral(caption)}`],
    ]), new Set(['assets/index-A.js']));
    expect(errors).toEqual([
      { path: 'assets/index-A.js', error: expect.stringMatching(/^Loads card flavor text up front/) },
      { path: 'assets/later-C.js', error: expect.stringMatching(/^Contains a card caption/) },
      { path: 'assets/', error: expect.stringMatching(/card flavor text\(s\) missing from the build/) },
    ]);
  });
});
