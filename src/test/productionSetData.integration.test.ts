// @vitest-environment jsdom
// @vitest-environment-options {"url":"https://mounted.invalid/BrainrotTCG/"}
import { afterAll, afterEach, beforeAll, expect, it, vi } from 'vitest';
import { stripBuildOnlyText } from '../../scripts/set-text-fields';
import { mountedApp } from './mountedApp';
import { STORAGE_KEYS } from '../constants/config';
import { DEFAULT_SET_ID, getCardDefinition, getLatestSet, getSet } from '../content/sets';
import { encodeProof, publicKeyFromSecret, signProof, verifyProof, type SetDefinition } from '../engine';
import { CURRENT_DATA_VERSION, DATA_VERSION_KEY } from '../utils/migrations';

/**
 * The mounted app on the set data the production bundle ships (#1365): every set file as the build's
 * transform leaves it, without card art briefs, captions or flavor (scripts/set-text-split.ts). Shared
 * pulls from sets other than the default, the Cards page with an archived era, and a card's close-up
 * (which loads its flavor on demand) all work from it.
 */
const setFiles = import.meta.glob<string>(['../content/sets/*/set.json', '../content/sets/*/set.v*.json'], { query: '?raw', import: 'default', eager: true });
beforeAll(() => {
  expect(Object.keys(setFiles).length).toBeGreaterThan(10);
  for (const [file, json] of Object.entries(setFiles)) vi.doMock(file, () => ({ default: JSON.parse(stripBuildOnlyText(json)) }));
});
afterAll(() => {
  for (const file of Object.keys(setFiles)) vi.doUnmock(file);
});

let app: Awaited<ReturnType<typeof mountedApp>> | undefined;
// dispose fails the test on any console error the app logged.
afterEach(async () => {
  await app?.dispose();
  app = undefined;
});

const QUIET = { [STORAGE_KEYS.SETTINGS]: JSON.stringify({ effectsVolume: 0, particlesEnabled: false, pauseBigPulls: false }) };
const text = () => document.body.textContent ?? '';
const go = (hash: string) => app!.interact(() => { location.hash = hash; });

/** The registry the mounted app imported (mountedApp resets modules, so this is the mocked one). */
const appRegistry = async () => import('../content/sets');

const sharer = new Uint8Array(32).fill(3);
const proofFor = (set: Pick<SetDefinition, 'id' | 'version'>, nonce: number) =>
  encodeProof(signProof({ setId: set.id, setVersion: set.version, publicKey: publicKeyFromSecret(sharer), nonce, name: 'Production Data' }, sharer));

// Not the default set: the archived Genesis, and a version a newer one replaced.
it.each([['genesis', 1], ['web-ancients', 1]] as const)('verifies a cold-loaded share link for %s@%i and shows its cards', async (id, version) => {
  expect(id).not.toBe(DEFAULT_SET_ID);
  const proof = proofFor({ id, version }, 7);
  // What the full set files make of it (Node's registry keeps every field).
  const expected = await verifyProof(proof, getSet);
  app = await mountedApp(QUIET);
  const { ALL_SET_VERSIONS } = await appRegistry();
  expect(ALL_SET_VERSIONS.flatMap((s) => s.cards).some((card) => 'flavor' in card || 'caption' in card || 'art' in card), 'the app runs on the stripped sets').toBe(false);
  history.replaceState(null, '', `/BrainrotTCG/#/pull/${proof}`);
  await app.mount();
  await app.until('the pull verifies', () => {
    expect(text()).toContain('This pull checks out');
    expect(text()).toContain('Production Data');
  });
  const labels = [...document.querySelectorAll('.pack-viewer-cards [aria-label]')].map((el) => el.getAttribute('aria-label'));
  for (const card of expected.cards) {
    const name = getCardDefinition(id, card.cardId)!.name;
    expect(labels.some((label) => label?.startsWith(name)), `${name} in ${JSON.stringify(labels)}`).toBe(true);
  }
});

it("shows an archived era's owned counts on Cards, and a card's flavor in its close-up, without touching the save", async () => {
  const genesis = getSet('genesis', 1)!;
  const archived = genesis.cards[0];
  const flavored = getLatestSet('web-ancients')!.cards.find((c) => c.flavor)!;
  const entry = (setId: string, id: string, normalCount: number, holoCount: number) =>
    [`${setId}/${id}`, { card: { id, key: `${setId}/${id}` }, normalCount, holoCount }] as const;
  const collection = JSON.stringify(Object.fromEntries([entry('genesis', archived.id, 2, 1), entry('web-ancients', flavored.id, 1, 0)]));
  app = await mountedApp({ ...QUIET, [STORAGE_KEYS.COLLECTION]: collection, [DATA_VERSION_KEY]: String(CURRENT_DATA_VERSION) });
  await app.mount();
  await go('#/cards');
  await app.until('Cards is up', () => expect(document.querySelector('main.page h1')?.textContent).toBe('Cards'));
  const section = (name: string) => [...document.querySelectorAll<HTMLElement>('.collection-set')].find((el) => el.textContent?.includes(name))!;
  const tile = (setName: string, cardName: string) => section(setName).querySelector<HTMLButtonElement>(`button[aria-label^="${cardName},"]`);
  for (const name of [genesis.name, 'Web Ancients']) {
    if (!tile(name, name === genesis.name ? archived.name : flavored.name)) await app.interact(() => section(name).querySelector<HTMLButtonElement>('.collection-set-toggle')!.click());
  }
  expect(section(genesis.name).textContent).toContain('Archived');
  expect(tile(genesis.name, archived.name)!.getAttribute('aria-label')).toContain('3 owned');
  expect(tile('Web Ancients', flavored.name)!.getAttribute('aria-label')).toContain('1 owned');
  await app.interact(() => tile('Web Ancients', flavored.name)!.click());
  await app.until('the close-up shows the flavor it loaded', () => expect(document.querySelector('.card-viewer-flavor')?.textContent).toBe(flavored.flavor));
  expect(localStorage.getItem(STORAGE_KEYS.COLLECTION)).toBe(collection);
});
