import { expect, test } from '@playwright/test';

const PAGE = '/docs/markdown/';

test('the back-to-top button shows once the header is out of view, and scrolls to the top', async ({
  page,
}) => {
  await page.goto(PAGE);
  const button = page.getByRole('button', { name: 'Back to top' });
  await expect(button).toBeHidden();

  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await expect(button).toBeVisible();
  // In the corner, clear of the footer's text.
  await expect(button).toBeInViewport({ ratio: 1 });

  await button.click();
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
  await expect(button).toBeHidden();
});

test('the back-to-top button jumps, without the animation, when the reader asked for less motion', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(PAGE);
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));

  await page.getByRole('button', { name: 'Back to top' }).click();
  // No polling: a jump lands at once, where a smooth scroll would still be on its way.
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
});

test('a page that fits the screen never shows the back-to-top button', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 2400 });
  await page.goto('/examples/');
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await expect(page.getByRole('button', { name: 'Back to top' })).toBeHidden();
});
