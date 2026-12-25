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

test('the line down a series joins every stop, and ends at the last', async ({ page }) => {
  // A middle part of the long series: plain rows, this post's row and the taller "Next" row.
  await page.goto('/blog/state-diagrams-what-can-happen-next/');
  const rows = await page.locator('.series-part').evaluateAll((parts) =>
    parts.map((part) => {
      const { top, bottom } = part.getBoundingClientRect();
      const stop = part.querySelector('.series-stop')!.getBoundingClientRect();
      const piece = (pseudo: string) => {
        const style = getComputedStyle(part, pseudo);
        if (style.content === 'none') return undefined;
        const from = top + Number.parseFloat(style.top);
        return { from, to: from + Number.parseFloat(style.height) };
      };
      return {
        top,
        bottom,
        stop: stop.top + stop.height / 2,
        above: piece('::before'),
        below: piece('::after'),
      };
    }),
  );
  expect(rows.length).toBe(5);
  expect(rows[0]!.above).toBeUndefined();
  expect(rows.at(-1)!.below).toBeUndefined();
  for (const [i, row] of rows.entries()) {
    const before = rows[i - 1];
    if (!before) continue;
    // From the stop above to this row's stop, with no gap and nothing past either stop.
    expect(before.below!.from).toBeCloseTo(before.stop, 0);
    expect(before.below!.to).toBeGreaterThanOrEqual(row.above!.from);
    expect(row.above!.from).toBeGreaterThan(before.stop);
    expect(row.above!.to).toBeCloseTo(row.stop, 0);
  }
});
