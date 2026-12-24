import AxeBuilder from '@axe-core/playwright';
import { expect, type Page, test } from '@playwright/test';
import { collectErrors } from './helpers';

// Search against the real index, which `pnpm build` makes after the site. What a result says is
// covered by src/lib/search-results.test.ts.

const dialogOn = (page: Page) => page.getByRole('dialog', { name: 'Search' });
const inputOn = (page: Page) => dialogOn(page).getByRole('searchbox', { name: 'Search' });
const statusOn = (page: Page) => dialogOn(page).getByRole('status');
const hitLinksOn = (page: Page) => dialogOn(page).locator('.search-title a');
const buttonOn = (page: Page) => page.getByRole('button', { name: 'Search', exact: true });

async function searchFor(page: Page, query: string, path = '/') {
  await page.goto(path);
  await buttonOn(page).click();
  await expect(inputOn(page)).toBeFocused();
  await inputOn(page).fill(query);
}

test('finds a page, marks the match and opens the page', async ({ page }) => {
  const errors = collectErrors(page);
  await searchFor(page, 'callouts');
  await expect(statusOn(page)).toHaveText(/^\d+ results?$/);
  const title = dialogOn(page).getByRole('link', { name: 'Callouts', exact: true });
  await expect(title.locator('mark')).toHaveText('Callouts');
  expect(errors).toEqual([]);
  await title.click();
  await expect(page).toHaveURL(/\/docs\/callouts\/$/);
});

test('opens a result at the section that matched', async ({ page }) => {
  await searchFor(page, 'markdown footnotes');
  await expect(hitLinksOn(page).first()).toHaveAttribute('href', /\/docs\/markdown\/#footnotes$/);
  await inputOn(page).press('Enter');
  await expect(page).toHaveURL(/\/docs\/markdown\/#footnotes$/);
  await expect(page.locator('#footnotes')).toBeInViewport();
});

test('downloads nothing for search until it might be used', async ({ page }) => {
  const requests: string[] = [];
  page.on('request', (request) => requests.push(new URL(request.url()).pathname));
  await page.goto('/', { waitUntil: 'networkidle' });
  expect(requests.filter((path) => path.startsWith('/pagefind/'))).toEqual([]);
});

test('lists the pages before a search, and when one finds nothing', async ({ page }) => {
  await page.goto('/');
  await buttonOn(page).click();
  const pages = dialogOn(page).getByRole('navigation', { name: 'Pages' });
  await expect(pages.getByRole('link', { name: 'Getting started' })).toBeVisible();

  await inputOn(page).fill('callouts');
  await expect(hitLinksOn(page).first()).toBeVisible();
  await expect(pages).toBeHidden();

  await inputOn(page).fill('zzzzqqqq');
  await expect(statusOn(page)).toHaveText(/^No results for “zzzzqqqq”/);
  await expect(pages).toBeVisible();
});

for (const key of ['Meta+k', 'Control+k']) {
  test(`${key} opens and closes it, and Escape closes it`, async ({ page }) => {
    await page.goto('/docs/getting-started/');
    await page.keyboard.press(key);
    await expect(dialogOn(page)).toBeVisible();
    await expect(inputOn(page)).toBeFocused();
    await page.keyboard.press(key);
    await expect(dialogOn(page)).toBeHidden();

    await page.keyboard.press(key);
    await expect(dialogOn(page)).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(dialogOn(page)).toBeHidden();
  });
}

test('Escape gives focus back to the button that opened it', async ({ page }) => {
  await page.goto('/');
  await buttonOn(page).click();
  await expect(inputOn(page)).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(dialogOn(page)).toBeHidden();
  await expect(buttonOn(page)).toBeFocused();
});

test('arrow keys move through the results and back to the input', async ({ page }) => {
  await searchFor(page, 'diagram');
  await expect(hitLinksOn(page).first()).toBeVisible();
  await page.keyboard.press('ArrowDown');
  await expect(hitLinksOn(page).first()).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await expect(hitLinksOn(page).nth(1)).toBeFocused();
  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('ArrowUp');
  await expect(inputOn(page)).toBeFocused();
});

for (const [platform, key] of [
  ['MacIntel', '⌘K'],
  ['Win32', 'Ctrl K'],
] as const) {
  test(`shows its shortcut where there's a mouse and room, on ${platform}`, async ({ page }) => {
    await page.addInitScript((value) => {
      Object.defineProperty(navigator, 'platform', { get: () => value });
    }, platform);
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/');
    await expect(buttonOn(page).locator('.search-open-key')).toHaveText(key);
    await expect(buttonOn(page).locator('.search-open-key')).toBeVisible();
  });
}

test('is only an icon on a phone, and fills the screen when open', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await page.goto('/');
  await expect(buttonOn(page).locator('.search-open-key')).toBeHidden();
  await buttonOn(page).click();
  const box = (await dialogOn(page).boundingBox())!;
  expect(box.width).toBe(375);
  expect(box.height).toBe(800);
  // The page behind never scrolls sideways.
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
    ),
  ).toBe(true);
});

for (const colorScheme of ['light', 'dark'] as const) {
  test(`axe finds no violations in the open dialog, ${colorScheme} theme`, async ({ page }) => {
    await page.emulateMedia({ colorScheme });
    await searchFor(page, 'diagram');
    await expect(hitLinksOn(page).first()).toBeVisible();
    const { violations } = await new AxeBuilder({ page }).include('#search-dialog').analyze();
    expect(violations.map(({ id, help }) => `${id}: ${help}`)).toEqual([]);
  });
}
