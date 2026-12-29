import { expect, type Page } from '@playwright/test';

/**
 * Wait until the whole page is there and open every “Show details” block. Some charts are loaded after the
 * rest of the page and bring their own blocks, so this repeats until nothing is loading or closed.
 */
export async function openEverything(page: Page) {
  await expect(page.locator('main h2').first()).toBeVisible();
  await page.waitForLoadState('networkidle');
  let before = -1;
  await expect(async () => {
    const [loading, blocks] = await page.evaluate(() => {
      const all = document.querySelectorAll('details');
      all.forEach((d) => { d.open = true; });
      return [document.querySelectorAll('main .spinner').length, all.length];
    });
    const settled = loading === 0 && blocks === before;
    before = blocks!;
    expect(settled).toBe(true);
  }).toPass({ intervals: [150], timeout: 15_000 });
}
