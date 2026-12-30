import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { openEverything } from './ready';

// Automated WCAG 2.2 A/AA scan of every page, in light and dark mode. It catches missing names,
// contrast and ARIA errors; it does not replace testing with a screen reader and the keyboard.
const PAGES = [
  ['overview', '/'],
  ['countries', '/#/countries'],
  ['country', '/#/countries/NL'],
  ['country outside the EU', '/#/countries/NO'],
  ['road users', '/#/road-users?geo=NL'],
  ['chart builder', '/#/charts?geo=EU27_2020,NL&measure=rate'],
  ['data explorer', '/#/explorer'],
  ['legislation', '/#/legislation'],
  ['commitments', '/#/commitments'],
  ['methodology', '/#/methodology'],
  ['sources', '/#/sources'],
  ['open data', '/#/data'],
  ['about', '/#/about'],
  ['page not found', '/#/no-such-page'],
] as const;

for (const scheme of ['light', 'dark'] as const) {
  test.describe(`${scheme} mode`, () => {
    test.use({ colorScheme: scheme });
    for (const [name, url] of PAGES) {
      test(`${name} has no detectable WCAG A/AA violations`, async ({ page }) => {
        await page.goto(url);
        await openEverything(page);
        const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
        const summary = results.violations.map((v) => `${v.id} (${v.impact}): ${v.nodes.length}× e.g. ${v.nodes[0]?.target.join(' ')}`);
        expect(summary, summary.join('\n')).toEqual([]);
      });
    }
  });
}

// WCAG 1.4.10: at 320 px (1280 px at 400 % zoom) only tables and code may scroll sideways, in their own area.
test('no page scrolls sideways on a 320 px wide screen', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  for (const [name, url] of PAGES) {
    await page.goto('about:blank'); // a full load: otherwise the previous page is still there for a moment
    await page.goto(url);
    await openEverything(page);
    const extra = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(extra, `${name} is ${extra} px too wide`).toBeLessThanOrEqual(0);
  }
});

// A chart is a tab stop with role “application”, which axe does not check for a name or description.
for (const url of ['/', '/#/countries/NL', '/#/road-users?geo=NL', '/#/charts?geo=EU27_2020,NL&measure=rate', '/#/commitments']) {
  test(`charts on ${url} say what they are and announce values with the arrow keys`, async ({ page }) => {
    await page.goto(url);
    await openEverything(page);
    const charts = page.locator('.recharts-wrapper:has(> svg[role="application"])');
    await expect(charts.first()).toBeVisible();
    for (const chart of await charts.all()) {
      const svg = chart.locator('> svg');
      await expect(svg).toHaveAccessibleName(/\S/);
      // Browsers use <desc> as the description; Playwright's own description matcher does not read it.
      await expect(svg.locator('> desc')).toHaveText(/arrow key/);
      await svg.focus();
      const value = chart.getByRole('status');
      await expect(value).toHaveText(/\d/);
      const first = await value.innerText();
      const isBarChart = await chart.locator('.recharts-bar').count() > 0;
      await page.keyboard.press(isBarChart ? 'ArrowLeft' : 'ArrowRight');
      await expect(value).not.toHaveText(first, { useInnerText: true });
    }
  });
}

// Found by a structural review of what screen readers announce (#16).
test('each page has its own title, and chart and heading names read correctly', async ({ page }) => {
  const titles = new Set<string>();
  for (const [, url] of PAGES) {
    await page.goto(url);
    await expect(page.locator('main h2').first()).toBeVisible();
    // The previous page's title is still there for a moment.
    await expect.poll(async () => titles.has(await page.title()), `${url} has a title of its own`).toBe(false);
    titles.add(await page.title());
  }
  expect(titles.size).toBe(PAGES.length);
  await page.goto('/#/countries/NL');
  await expect(page).toHaveTitle('Netherlands · Vision Zero Monitor');
  await page.goto('/#/road-users?geo=NL');
  await expect(page.getByRole('figure', { name: /^Road deaths by road user: Netherlands ?: \d{4} · / })).toBeVisible();
  await page.goto('/#/legislation');
  const heading = page.getByRole('heading', { level: 3 }).first();
  await expect(heading).toHaveAccessibleName(/^\S.* official text on EUR-Lex \(external\)$/);
  expect((await heading.textContent())?.match(/\d{4}\/\d+/g)?.length).toBe(1); // the citation is not repeated
});
