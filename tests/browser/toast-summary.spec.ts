import { test, expect, type Page } from '@playwright/test';
import { monitor, recordShownToasts } from './support';

/**
 * Toasts and the pack summary's result (#1384): on a phone, the grouped-achievements toast and then the
 * level-up used to hang under the top bar, over the "N Brainrot Score" heading once a big pull's score wrapped
 * onto two lines and the centred headline rose. They now sit beside the X. While either is up, the toast must overlap
 * none of the heading, the combo line or the Rankings line (with its Submit), and still sit clear of the X (#614).
 * The fixture key's nonce 22 is a big pull whose Rankings line wraps to three lines; its score is swapped for the
 * issue's 40,000,760 (a score that wraps), the one thing mining a real pull of that size would add here.
 * Phone emulation (touch, Chromium), not a physical phone.
 */

// The first two are the issue's phones, where the score wraps; 320x568 is the narrowest (the toast is 228px wide there)
// and 568x320 a short phone on its side (the toast sits at the top of a summary that scrolls).
const PHONES = [
  { width: 393, height: 727, wraps: true },
  { width: 405, height: 720, wraps: true },
  { width: 320, height: 568, wraps: true },
  { width: 568, height: 320, wraps: false },
];

test.skip(({ isMobile }) => !isMobile, 'phone widths only');

async function toSummaryWithToast(page: Page, baseURL: string) {
  const origin = new URL(baseURL).origin;
  await page.addInitScript((origin) => {
    if (window.location.origin !== origin || localStorage.getItem('brainrot-player-v1')) return;
    localStorage.setItem('brainrot-player-v1', JSON.stringify({ secretKey: '01'.repeat(32), name: 'Browser smoke fixture', nextNonce: 22, createdAt: 1 }));
  }, origin);
  // Each toast is held by the page from the moment it shows, so a stall between steps can't let it leave on its own timer.
  await recordShownToasts(page, { hold: true });
  const errors = await monitor(page, baseURL);
  await page.goto('./');
  await expect(page.locator('.app-logo')).toBeVisible();
  await page.getByRole('button', { name: /^Open pack/ }).focus();
  await page.keyboard.press('Space');
  await expect(page.locator('.card-reveal-area')).toBeVisible({ timeout: 15000 });
  await page.locator('button.reveal-skip').click({ timeout: 15000 });
  await expect(page.locator('.summary-card')).toHaveCount(5, { timeout: 30000 });
  await expect(page.locator('.toast')).toBeVisible({ timeout: 15000 });
  return errors;
}

/** What the toast overlaps among the result's lines and the X, measured while it is up. */
const overlaps = (page: Page) => page.evaluate(() => {
  const toast = document.querySelector('.toast')!.getBoundingClientRect();
  const hits = (selector: string) => Array.from(document.querySelectorAll(selector)).filter((el) => {
    const box = el.getBoundingClientRect();
    return box.width > 0 && box.height > 0 && toast.left < box.right && toast.right > box.left && toast.top < box.bottom && toast.bottom > box.top;
  }).length;
  return {
    heading: hits('.pack-headline-heading'),
    combo: hits('.pack-headline-combo'),
    rankings: hits('.summary-hof, .summary-hof *'),
    close: hits('.pack-close'),
    top: toast.top,
    bottom: toast.bottom,
    // What the player reads: the kicker and the title keep a usable width (an ellipsis is fine, a sliver is not).
    text: ['.toast-kicker', '.toast-title'].map((selector) => {
      const el = document.querySelector(`.toast ${selector}`);
      return el ? { selector, width: el.clientWidth, chars: (el.textContent ?? '').length } : null;
    }).filter((t) => t !== null),
    inWindow: toast.left >= 0 && toast.right <= window.innerWidth,
  };
});

for (const viewport of PHONES) {
  test(`no toast covers the summary's score, combo or Rankings line at ${viewport.width}x${viewport.height}`, async ({ page, baseURL }) => {
    test.setTimeout(120000);
    await page.setViewportSize(viewport);
    const errors = await toSummaryWithToast(page, baseURL!);

    // The grouped achievements come first, then the level-up; a held toast stays until it is sent away.
    for (const [index, kicker] of [/achievements? unlocked/i, /^Level up$/].entries()) {
      await expect(page.locator('.toast-kicker').filter({ hasText: kicker })).toBeVisible({ timeout: 30000 });
      await expect(page.locator('.summary-hof')).toBeVisible();
      // A wrapped score, as in the issue (the heading's figure is plain text once the count-up has ended).
      await expect(page.locator('.pack-headline-count')).toHaveCount(0, { timeout: 15000 });
      await page.locator('.pack-headline-heading > .tabular').evaluate((figure) => { figure.textContent = '40,000,760'; });
      await expect(page.locator('.pack-headline-heading')).toHaveText('40,000,760 Brainrot Score');
      if (viewport.wraps) expect((await page.locator('.pack-headline-heading').boundingBox())!.height).toBeGreaterThan(50);
      const seen = await overlaps(page);
      expect(seen).toMatchObject({ heading: 0, combo: 0, rankings: 0, close: 0, inWindow: true });
      expect(seen.bottom).toBeGreaterThan(seen.top);
      expect(seen.text.length).toBeGreaterThan(0);
      for (const part of seen.text) {
        expect(part.chars).toBeGreaterThan(0);
        expect(part.width).toBeGreaterThanOrEqual(60);
      }
      if (index === 0) await page.locator('.toast-dismiss').tap();
    }
    expect(errors).toEqual([]);
  });
}
