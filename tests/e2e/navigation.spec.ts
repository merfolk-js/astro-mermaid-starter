import { expect, test } from '@playwright/test';

// Below Tailwind's `lg` breakpoint (1024px) the site nav folds behind a menu button and
// "On this page" moves into a bar that sticks to the top of the screen.
test.use({ viewport: { width: 390, height: 844 } });

test('the menu button opens and closes the site nav', async ({ page }) => {
  await page.goto('/docs/getting-started/');
  const nav = page.getByRole('navigation', { name: 'Site' });
  const menu = page.getByRole('button', { name: 'Menu' });

  await expect(nav).toBeHidden();
  await expect(menu).toHaveAttribute('aria-expanded', 'false');

  await menu.click();
  await expect(nav).toBeVisible();
  await expect(menu).toHaveAttribute('aria-expanded', 'true');
  await expect(nav.getByRole('link', { name: 'Examples' })).toBeVisible();

  await page.keyboard.press('Escape');
  await expect(nav).toBeHidden();
  await expect(menu).toBeFocused();
});

test('"On this page" links jump to their headings', async ({ page }) => {
  await page.goto('/docs/getting-started/');
  const bar = page.locator('details[data-toc-bar]');
  await bar.locator('summary').click();

  const toc = page.getByRole('navigation', { name: 'On this page' });
  const link = toc.getByRole('link').last();
  const hash = await link.getAttribute('href');
  expect(hash).toMatch(/^#./);
  const text = (await link.textContent()) ?? '';

  await link.click();
  await expect(page).toHaveURL(new RegExp(`${hash}$`));
  const heading = page.locator(`[id="${hash?.slice(1)}"]`);
  await expect(heading).toBeInViewport();

  // Following a link closes the panel, and the bar names the section it led to.
  await expect(toc).toBeHidden();
  await expect(bar.locator('[data-toc-current]')).toHaveText(text);
});

test('the "On this page" bar stays in view and does not cover the heading it jumps to', async ({
  page,
}) => {
  await page.goto('/docs/getting-started/');
  const bar = page.locator('details[data-toc-bar]');
  await bar.locator('summary').click();
  const link = page.getByRole('navigation', { name: 'On this page' }).getByRole('link').nth(1);
  const hash = await link.getAttribute('href');
  await link.click();

  const heading = page.locator(`[id="${hash?.slice(1)}"]`);
  await expect(heading).toBeInViewport();
  await expect(bar).toBeInViewport();
  const barBox = (await bar.boundingBox())!;
  const headingBox = (await heading.boundingBox())!;
  expect(barBox.y).toBe(0);
  expect(headingBox.y).toBeGreaterThanOrEqual(barBox.y + barBox.height);

  // The bar's background reaches the edges of the screen without widening the page.
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
    ),
  ).toBe(true);
});

test('links to other sites tell a screen reader that they open in a new tab', async ({ page }) => {
  await page.goto('/docs/markdown/');
  const link = (name: string) => page.getByRole('link', { name, exact: true });
  await expect(link('link to another site (opens in a new tab)')).toBeVisible();
  await expect(link('GitHub Source (opens in a new tab)')).toBeVisible();
  await expect(link('link to another page')).toBeVisible();
});
