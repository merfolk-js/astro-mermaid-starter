import { expect, type Page, test } from '@playwright/test';

// A post's whole card is one stretched link, with its tags' links above it. Only a browser can say
// which of the two a click lands on.

/** The first card on the blog's front page that has tags. */
const taggedCard = (page: Page) =>
  page
    .locator('li:has(a[data-title])')
    .filter({ has: page.locator('ul[aria-label="Tags"]') })
    .first();

test('a tag on a card leads to its tag page, not the post', async ({ page }) => {
  await page.goto('/blog/');
  // Playwright refuses the click if the card's link covers the tag.
  await taggedCard(page).locator('ul[aria-label="Tags"] a').first().click();
  await expect(page).toHaveURL(/\/blog\/tags\/[^/]+\/$/);
});

test('the rest of a card leads to its post', async ({ page }) => {
  await page.goto('/blog/');
  const card = taggedCard(page);
  const href = await card.locator('a[data-title]').getAttribute('href');
  // Its corner, away from the title and the tags.
  await card.click({ position: { x: 12, y: 12 } });
  await expect(page).toHaveURL((url) => url.pathname === href);
});
