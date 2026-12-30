import { expect, test } from '@playwright/test';

test('overview renders real data without console errors or horizontal overflow', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Vision Zero Monitor' })).toBeVisible();
  await expect(page.locator('.kpi').first()).toContainText(/\d/);
  await expect(page.getByRole('figure').first()).toBeVisible();
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
  expect(errors).toEqual([]);
});

test('navigation to countries and a country detail works', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'Countries', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Country comparison' })).toBeVisible();
  await page.getByRole('link', { name: 'Netherlands' }).click();
  await expect(page.getByRole('heading', { name: 'Netherlands', level: 2, exact: true })).toBeVisible();
  await expect(page.getByText(/road deaths per million inhabitants, against .* for the EU as a whole/)).toBeVisible();
  await expect(page.getByRole('region', { name: 'Who dies on the roads in the Netherlands' }).getByRole('table')).toHaveCount(2);
  await expect(page.getByRole('region', { name: 'Commitments covering the Netherlands' }).getByRole('link').first()).toBeVisible();
  await expect(page.getByRole('region', { name: 'Upcoming EU transposition deadlines' }).getByRole('listitem').first()).toBeVisible();
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
});

// Live data: check only what does not depend on Eurostat's figures for one country.
test('a country outside the EU has figures but no EU ranking, commitments or deadlines', async ({ page }) => {
  await page.goto('/#/countries');
  const overflow = () => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  await expect(page.getByRole('rowheader', { name: 'Not EU Member States' })).toBeVisible();
  expect(await overflow()).toBeLessThanOrEqual(0);
  await page.getByRole('link', { name: 'Norway' }).click();
  await expect(page.getByRole('heading', { name: 'Norway', level: 2, exact: true })).toBeVisible();
  await expect(page.getByText('Norway is not an EU Member State.')).toBeVisible();
  await expect(page.getByRole('figure', { name: 'Road deaths, Norway' })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Data availability and sources' })).toBeVisible();
  await expect(page.getByRole('region', { name: /^Commitments covering|^Upcoming EU transposition deadlines/ })).toHaveCount(0);
  await expect(page.getByText(/of the \d+ Member States|50% reduction/)).toHaveCount(0);
  expect(await overflow()).toBeLessThanOrEqual(0);
});

test('chart builder plots a comparison and exports a PNG', async ({ page }) => {
  await page.goto('/#/charts?geo=EU27_2020,NL&measure=rate&layout=combined');
  const fig = page.getByRole('figure', { name: /2 geographies compared/ });
  await expect(fig.locator('svg.recharts-surface')).toBeVisible();
  await expect(fig.locator('.recharts-line')).toHaveCount(2);
  const [download] = await Promise.all([page.waitForEvent('download'), fig.getByRole('button', { name: /^PNG/ }).click()]);
  expect(download.suggestedFilename()).toMatch(/\.png$/);
  await page.getByRole('checkbox', { name: 'Belgium' }).check();
  const fig3 = page.getByRole('figure', { name: /3 geographies compared/ });
  await expect(fig3.locator('.recharts-line')).toHaveCount(3);
  await expect(page).toHaveURL(/geo=EU27_2020,BE,NL/);
});

test('road users page shows both breakdowns for a country', async ({ page }) => {
  await page.goto('/#/road-users?geo=NL');
  await expect(page.getByRole('heading', { name: 'By road user' })).toBeVisible();
  const vehicle = page.getByRole('region', { name: 'By mode of transport' });
  await expect(vehicle.getByRole('rowheader', { name: /Cyclists/ })).toBeVisible();
  await expect(vehicle.locator('.recharts-bar-rectangle')).toHaveCount(8);
  for (const name of ['By age group', 'By sex', 'By type of road']) {
    await expect(page.getByRole('heading', { name })).toBeVisible();
  }
  const age = page.getByRole('region', { name: 'By age group' });
  await expect(age.locator('.recharts-bar-rectangle')).toHaveCount(7);
  await age.getByText(/^Show how this changed over time/).click();
  await expect(age.locator('.recharts-line-curve').first()).toBeVisible();
  await expect(page.getByRole('region', { name: 'By type of road' }).getByRole('rowheader', { name: /Motorways/ })).toBeVisible();
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
});

test('legislation page lists acts with links to EUR-Lex and filters them', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/#/legislation');
  await expect(page.getByRole('heading', { name: 'EU road safety legislation' })).toBeVisible();
  const register = page.getByRole('region', { name: 'Register of legal acts' });
  await expect(register.getByRole('article').first()).toBeVisible();
  await register.getByLabel('Search').fill('2015/413');
  const act = register.getByRole('article', { name: /Directive \(EU\) 2015\/413/ });
  await expect(act).toBeVisible();
  await expect(act.getByRole('link').first()).toHaveAttribute('href', /eur-lex\.europa\.eu.*CELEX:32015L0413/);
  await act.getByText('Lifecycle and related acts').click();
  await expect(act.getByRole('link', { name: /^COM\(2014\) 476 on EUR-Lex/ })).toBeVisible();
  await expect(act.getByRole('list', { name: 'Timeline of Directive (EU) 2015/413' })).toBeVisible();
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
  expect(errors).toEqual([]);
});

test('links work while the page is still loading', async ({ page }) => {
  // The figures arrive only when the test says so.
  let release = () => {};
  const wait = new Promise<void>((resolve) => { release = resolve; });
  await page.route('**/data/observations.json', async (route) => { await wait; await route.continue(); });
  await page.goto('/');
  await expect(page.getByText('Loading official statistics')).toBeVisible();
  const footer = page.getByRole('contentinfo');
  await expect(footer, 'a visible footer would jump when the figures arrive').not.toBeInViewport();
  const nav = page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Countries', exact: true });
  const before = await nav.boundingBox();
  release();
  await expect(page.locator('.kpi').first()).toBeVisible();
  expect((await nav.boundingBox())!.y, 'the menu stays in place').toBe(before!.y);
});

test('a link clicked the moment it appears opens its page', async ({ page }) => {
  await page.addInitScript(() => {
    new MutationObserver((_, observer) => {
      const link = document.querySelector<HTMLElement>('footer a[href="#/about"]');
      if (link) { observer.disconnect(); link.click(); }
    }).observe(document, { childList: true, subtree: true });
  });
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'About Vision Zero Monitor' })).toBeVisible();
});

test('about page explains who is behind the site and how to report errors', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.kpi').first()).toBeVisible(); // the footer moves down when the figures arrive
  await page.getByRole('link', { name: 'About this project' }).click();
  await expect(page.getByRole('heading', { name: 'About Vision Zero Monitor' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'open an issue on GitHub' })).toBeVisible();
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
});

test('commitments page quotes official documents and draws targets against official data', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/');
  await page.getByRole('link', { name: 'Policy', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Policy commitments' })).toBeVisible();
  const card = page.getByRole('article', { name: /Halve road deaths and serious injuries between 2020 and 2030/ });
  await expect(card.locator('.target-summary').first()).toContainText(/Baseline.*Target.*Latest/);
  const quote = card.locator('blockquote').first();
  await expect(quote).toBeHidden();
  await card.getByText(/^Quote, source and explanation/).focus();
  await page.keyboard.press('Enter');
  await expect(quote).toBeVisible();
  await expect(card.getByRole('link', { name: 'SWD(2019) 283 final' })).toHaveAttribute('href', /op\.europa\.eu/);
  await expect(page.locator('figure .recharts-line')).toHaveCount(4);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
  expect(errors).toEqual([]);
});

test('the page describes the dataset and serves its schemas and CSV files', async ({ page, request }) => {
  await page.goto('/#/data');
  const ld = JSON.parse((await page.locator('script[type="application/ld+json"]').textContent()) ?? '');
  expect(ld['@type']).toBe('Dataset');
  expect(ld.license).toContain('creativecommons.org');
  const schema = await request.get('/schemas/observations.schema.json');
  expect((await schema.json()).$id).toMatch(/\/schemas\/observations\.schema\.json$/);
  const csv = await request.get('/data/csv/observations.csv');
  expect(await csv.text()).toMatch(/^geo,geo_name,indicator,/);
  await page.locator('summary', { hasText: 'Columns of preliminary.csv' }).click();
  await expect(page.getByRole('table', { name: 'Columns of preliminary.csv' })).toBeVisible();
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
});

test('the menu shows all five sections without opening anything, also on a narrow phone', async ({ page, isMobile }) => {
  if (isMobile) await page.setViewportSize({ width: 320, height: 640 });
  await page.goto('/#/sources');
  const nav = page.getByRole('navigation', { name: 'Main' });
  for (const name of ['Overview', 'Countries', 'Road users', 'Policy', 'Data']) await expect(nav.getByRole('link', { name })).toBeVisible();
  await page.getByRole('navigation', { name: 'Data pages' }).getByRole('link', { name: 'Methodology' }).click();
  await expect(page.getByRole('heading', { name: 'Methodology', level: 2 })).toBeVisible();
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
});
