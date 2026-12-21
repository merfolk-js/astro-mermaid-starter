import { expect, test } from '@playwright/test';

// On a phone the hero's drawing stays, below the buttons, and nothing in the hero (the dotted
// backdrop, the drawing) makes the page scroll sideways.
test.use({ viewport: { width: 375, height: 812 } });

test('the home page hero keeps its drawing on a phone, without sideways scroll', async ({
  page,
}) => {
  await page.goto('/');
  await expect(page.locator('svg.art')).toBeVisible();
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBe(0);
});
