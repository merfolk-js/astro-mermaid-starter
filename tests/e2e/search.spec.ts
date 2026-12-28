import AxeBuilder from '@axe-core/playwright';
import { expect, type Locator, type Page, test } from '@playwright/test';
import { collectErrors } from './helpers';

// Search against the real index, which `pnpm build` makes after the site. What a result says is
// covered by src/lib/search-results.test.ts.

const dialogOn = (page: Page) => page.getByRole('dialog', { name: 'Search' });
// A combobox where there's a mouse, and a search box on a touch screen.
const inputOn = (page: Page) =>
  dialogOn(page)
    .getByRole('combobox', { name: 'Search' })
    .or(dialogOn(page).getByRole('searchbox', { name: 'Search' }));
const statusOn = (page: Page) => dialogOn(page).getByRole('status');
const hitLinksOn = (page: Page) => dialogOn(page).locator('.search-title a');
const buttonOn = (page: Page) => page.getByRole('button', { name: 'Search', exact: true });
const optionsOn = (page: Page) => dialogOn(page).getByRole('option');
const litOn = (page: Page) => dialogOn(page).locator('[role="option"][aria-selected="true"]');

/** That one option is highlighted, and that the box, which has focus, points to it. */
async function expectLit(page: Page, index: number) {
  const option = optionsOn(page).nth(index);
  await expect(option).toHaveAttribute('aria-selected', 'true');
  await expect(litOn(page)).toHaveCount(1);
  await expect(inputOn(page)).toBeFocused();
  await expect(inputOn(page)).toHaveAttribute(
    'aria-activedescendant',
    (await option.getAttribute('id'))!,
  );
}

/** Searches for a word on more pages than are shown at once: six results, then "Show more". */
async function searchForMany(page: Page) {
  await searchFor(page, 'diagram');
  await expect(optionsOn(page)).toHaveCount(7);
}

async function searchFor(page: Page, query: string, path = '/') {
  await page.goto(path);
  await buttonOn(page).click();
  await expect(inputOn(page)).toBeFocused();
  await inputOn(page).fill(query);
}

/** Where the first result of a search leads. */
async function topResult(page: Page, query: string) {
  await searchFor(page, query);
  await expect(statusOn(page)).toHaveText(/results?\.?$/);
  await expect(hitLinksOn(page).first().locator('mark').first()).toContainText(query, {
    ignoreCase: true,
  });
  return (await hitLinksOn(page).first().getAttribute('href'))!;
}

/** Makes search slow to answer, as on a poor connection. */
const slowDown = (page: Page) =>
  page.route('**/pagefind/{index,fragment}/**', async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 500));
    await route.continue();
  });

test('finds a page, marks the match and opens the page', async ({ page }) => {
  const errors = collectErrors(page);
  await searchFor(page, 'callouts');
  await expect(statusOn(page)).toHaveText(/^\d+ results?$/);
  const title = dialogOn(page).getByRole('option', { name: 'Callouts', exact: true });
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

test('moves a highlight with the arrow keys, and focus stays in the box', async ({ page }) => {
  await searchForMany(page);
  await expect(optionsOn(page).nth(6)).toHaveAccessibleName(/^Show \d+ more results?$/);
  await expectLit(page, 0);
  for (const [key, index] of [
    ['ArrowDown', 1],
    ['ArrowUp', 0],
    ['ArrowUp', 6],
    ['ArrowDown', 0],
  ] as const) {
    await page.keyboard.press(key);
    await expectLit(page, index);
  }
});

test('an arrow key from elsewhere in the dialog goes back to the box', async ({ page }) => {
  await searchForMany(page);
  await page.keyboard.press('Tab');
  await expect(dialogOn(page).getByRole('button', { name: 'Esc to close' })).toBeFocused();
  await expect(litOn(page)).toHaveCount(1);
  await page.keyboard.press('ArrowDown');
  await expectLit(page, 1);
});

test('tells screen readers which result Enter opens', async ({ page }) => {
  await searchForMany(page);
  await expect(dialogOn(page).getByRole('listbox', { name: 'Results' })).toBeVisible();
  await expect(inputOn(page)).toHaveAttribute('aria-expanded', 'true');
  await expect(inputOn(page)).toHaveAccessibleDescription(/^\d+ results$/);
  await expectLit(page, 0);
  for (const query of ['zzzzqqqq', '']) {
    await inputOn(page).fill(query);
    await expect(optionsOn(page)).toHaveCount(0);
    await expect(inputOn(page)).toHaveAttribute('aria-expanded', 'false');
    await expect(inputOn(page)).not.toHaveAttribute('aria-activedescendant');
    await expect(dialogOn(page).getByRole('listbox')).toHaveCount(0);
  }
});

test('Enter opens the highlighted result', async ({ page }) => {
  await searchForMany(page);
  const href = (await optionsOn(page).nth(1).getAttribute('href'))!;
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(href);
  await expect(dialogOn(page)).toBeHidden();
});

test('typing goes on after moving, and highlights the first result again', async ({ page }) => {
  await searchForMany(page);
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.type(' mermaid');
  await expect(inputOn(page)).toHaveValue('diagram mermaid');
  await expectLit(page, 0);
});

test("Enter after an edit opens the new search's first result", async ({ page }) => {
  const href = await topResult(page, 'sequence');
  await slowDown(page);
  await searchFor(page, 'callouts');
  await expect(optionsOn(page).nth(1)).toBeVisible();
  await page.keyboard.press('ArrowDown');
  await inputOn(page).fill('sequence');
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(href);
});

test('Enter on "Show more" adds results and highlights the first new one', async ({ page }) => {
  await searchForMany(page);
  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('Enter');
  await expect.poll(() => hitLinksOn(page).count()).toBeGreaterThan(6);
  await expectLit(page, 6);
});

test('a click on "Show more" highlights the first new result', async ({ page }) => {
  await searchForMany(page);
  await optionsOn(page).nth(6).click();
  await expect.poll(() => hitLinksOn(page).count()).toBeGreaterThan(6);
  await expectLit(page, 6);
});

test('a mouse moves the same highlight', async ({ page }) => {
  await searchForMany(page);
  await optionsOn(page).nth(2).hover();
  await expectLit(page, 2);
  await page.keyboard.press('ArrowDown');
  await expectLit(page, 3);
});

test('a pointer at rest leaves the highlight where the keys put it', async ({ page }) => {
  await searchForMany(page);
  const option = optionsOn(page).nth(2);
  const box = (await option.boundingBox())!;
  await page.keyboard.press('Escape');
  await expect(dialogOn(page)).toBeHidden();

  // The mouse comes to rest where a result will be, and search is opened from the keyboard.
  const resting = page.evaluate(
    () =>
      new Promise<{ screenX: number; screenY: number }>((resolve) =>
        document.addEventListener(
          'pointermove',
          ({ screenX, screenY }) => resolve({ screenX, screenY }),
          { once: true },
        ),
      ),
  );
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  const at = await resting;
  await page.keyboard.press('ControlOrMeta+k');
  await expectLit(page, 0);
  for (let press = 0; press < 3; press++) await page.keyboard.press('ArrowDown');
  await expectLit(page, 3);
  // What WebKit sends when the list scrolls under the pointer: a move to where it already was.
  await option.dispatchEvent('pointermove', { pointerType: 'mouse', ...at });
  await expectLit(page, 3);
  // A tap on a laptop's touchscreen isn't the mouse moving, and doesn't say where the mouse is.
  const tap = { pointerType: 'touch', ...at, screenX: at.screenX + 100 };
  await option.dispatchEvent('pointermove', tap);
  await option.dispatchEvent('pointermove', { pointerType: 'mouse', ...at });
  await expectLit(page, 3);
  await option.dispatchEvent('pointermove', {
    pointerType: 'mouse',
    ...at,
    screenX: at.screenX + 1,
  });
  await expectLit(page, 2);
});

test('opening search again highlights the first result', async ({ page }) => {
  await searchForMany(page);
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Escape');
  await expect(dialogOn(page)).toBeHidden();
  await page.keyboard.press('ControlOrMeta+k');
  await expectLit(page, 0);
});

test('Enter with Alt, Ctrl or ⌘ held opens nothing', async ({ page }) => {
  await searchForMany(page);
  for (const key of ['Alt+Enter', 'Control+Enter', 'Meta+Enter']) {
    await page.keyboard.press(key);
  }
  await page.waitForTimeout(500);
  await expect(dialogOn(page)).toBeVisible();
  await expect(page).toHaveURL(/localhost:\d+\/$/);
});

test('pressing between two results keeps focus in the box', async ({ page }) => {
  await searchForMany(page);
  const hits = dialogOn(page).locator('.search-hit');
  const first = (await hits.nth(0).boundingBox())!;
  const second = (await hits.nth(1).boundingBox())!;
  await page.mouse.click(first.x + first.width / 2, (first.y + first.height + second.y) / 2);
  await expect(inputOn(page)).toBeFocused();
  await expect(dialogOn(page)).toBeVisible();
});

test('pressing the line of keys keeps focus in the box, so typing goes on', async ({ page }) => {
  await searchForMany(page);
  await dialogOn(page).getByText('to move').click();
  await page.keyboard.type('s');
  await expect(inputOn(page)).toHaveValue('diagrams');

  // And the blank part, between the hints and Esc.
  const line = (await dialogOn(page).locator('.search-keys').boundingBox())!;
  await page.mouse.click(line.x + line.width / 2, line.y + line.height / 2);
  await expect(inputOn(page)).toBeFocused();
  await expect(dialogOn(page)).toBeVisible();
});

test('a space and Enter at once still loads more, and keeps them', async ({ page }) => {
  await searchForMany(page);
  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('Space');
  await page.keyboard.press('Enter');
  // Past the pause in typing, after which the text with the space is searched for.
  await page.waitForTimeout(500);
  expect(await hitLinksOn(page).count()).toBeGreaterThan(6);
  await expectLit(page, 6);
});

test('going back to the text on show drops the slower search for another', async ({ page }) => {
  await searchFor(page, 'callouts');
  const first = hitLinksOn(page).first();
  await expect(first.locator('mark').first()).toContainText(/callouts/i);
  await slowDown(page);
  await inputOn(page).fill('sequence');
  await page.waitForTimeout(200); // the pause, so that it's being searched for
  await inputOn(page).fill('callouts');
  await page.waitForTimeout(1500);
  await expect(first.locator('mark').first()).toContainText(/callouts/i);
});

test('going back to text that found nothing leaves no "Searching…"', async ({ page }) => {
  await searchFor(page, 'zzzzqqqq');
  await expect(statusOn(page)).toHaveText(/^No results for “zzzzqqqq”/);
  await slowDown(page);
  await inputOn(page).fill('lightbox');
  await expect(statusOn(page)).toHaveText('Searching…');
  await inputOn(page).fill('zzzzqqqq');
  await expect(statusOn(page)).toHaveText(/^No results for “zzzzqqqq”/);
});

test('the highlight stays in view', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 500 });
  await searchForMany(page);
  await expect(optionsOn(page).nth(6)).not.toBeInViewport();
  // The mouse rests on a result while others scroll past under it.
  await optionsOn(page).nth(2).hover();
  for (let press = 0; press <= 7; press++) {
    const index = (2 + press) % 7;
    await expectLit(page, index);
    await expect(optionsOn(page).nth(index)).toBeInViewport({ ratio: 1 });
    await page.keyboard.press('ArrowDown');
  }
});

test('⌘-click opens a result in a new tab', async ({ page, context }) => {
  await searchForMany(page);
  const href = (await optionsOn(page).nth(1).getAttribute('href'))!;
  const [tab] = await Promise.all([
    context.waitForEvent('page'),
    optionsOn(page)
      .nth(1)
      .click({ modifiers: ['ControlOrMeta'] }),
  ]);
  await expect(tab).toHaveURL(href);
  await expect(dialogOn(page)).toBeVisible();
  await expect(inputOn(page)).toBeFocused();
});

test('one result at most looks highlighted', async ({ page }) => {
  await searchForMany(page);
  const hits = dialogOn(page).locator('.search-hit');
  const background = (locator: Locator) =>
    locator.evaluate((element) => getComputedStyle(element).backgroundColor);
  const plain = await background(hits.nth(1));
  expect(await background(hits.nth(0))).not.toBe(plain);

  // The mouse rests on a result while the keys move on.
  await optionsOn(page).nth(2).hover();
  await page.keyboard.press('ArrowDown');
  await expectLit(page, 3);
  expect(await background(hits.nth(3))).not.toBe(plain);
  expect(await background(hits.nth(2))).toBe(plain);
  // Only the tint marks it. Titles keep the heading color.
  const color = await optionsOn(page)
    .nth(1)
    .evaluate((element) => getComputedStyle(element).color);
  await expect(optionsOn(page).nth(2)).toHaveCSS('color', color);
  await expect(optionsOn(page).nth(3)).toHaveCSS('color', color);

  const more = optionsOn(page).nth(6);
  await more.hover();
  await expectLit(page, 6);
  await page.keyboard.press('ArrowUp');
  await expect(more).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  await expect(more).toHaveCSS('color', color);
});

for (const colorScheme of ['light', 'dark'] as const) {
  test(`with forced colors, outlines the highlighted result, ${colorScheme}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme, forcedColors: 'active' });
    await searchForMany(page);
    const hits = dialogOn(page).locator('.search-hit');
    await expect(hits.first()).toHaveCSS('outline-style', 'solid');
    await expect(hits.nth(1)).toHaveCSS('outline-style', 'none');
    // It stays whatever has focus, like the tint it stands in for.
    await inputOn(page).blur();
    await expect(hits.first()).toHaveCSS('outline-style', 'solid');
    await inputOn(page).press('ArrowUp');
    await expect(litOn(page)).toHaveCSS('outline-style', 'solid');
    await expect(hits.first()).toHaveCSS('outline-style', 'none');
  });
}

test('says which keys move and open, with results or pages to move through', async ({ page }) => {
  const hints = dialogOn(page).locator('.search-hints');
  const pages = dialogOn(page).getByRole('navigation', { name: 'Pages' });
  await searchFor(page, '');
  await expect(pages).toBeVisible();
  await expect(hints).toBeVisible();
  await inputOn(page).fill('zzzzqqqq');
  await expect(statusOn(page)).toHaveText(/^No results for/);
  await expect(pages).toBeVisible();
  await expect(hints).toBeVisible();
  await inputOn(page).fill('diagram');
  await expect(hints).toBeVisible();
  await expect(hints).toHaveAttribute('aria-hidden', 'true');
  await expect(hints).toHaveText(/^\s*to move\s*to open\s*$/);
  const keys = dialogOn(page).locator('.search-keys kbd');
  await expect(keys).toHaveCount(4);
  const body = await dialogOn(page).evaluate((element) => getComputedStyle(element).color);
  for (const key of await keys.all()) {
    await expect(key).toHaveCSS('border-top-width', '1px');
    await expect(key).toHaveCSS('color', body);
  }
  await expect(hints.locator('svg[aria-hidden="true"]')).toHaveCount(3);
});

/** The close buttons that can be seen, reached and heard, which should be one. */
const closeButtonsOn = (page: Page) => dialogOn(page).getByRole('button', { name: /close/i });

test('has Esc at the end of the line of keys, where it stays', async ({ page }) => {
  await searchFor(page, '');
  const close = closeButtonsOn(page);
  await expect(close).toHaveCount(1);
  await expect(close).toHaveAccessibleName('Esc to close');
  await expect(close).toHaveAttribute('type', 'button');
  expect((await close.boundingBox())!.height).toBeGreaterThanOrEqual(24);
  await expect(close.locator('xpath=ancestor-or-self::*[@aria-hidden]')).toHaveCount(0);

  /** How far it is from the dialog's right and bottom edges. */
  const place = async () => {
    const button = (await close.boundingBox())!;
    const dialog = (await dialogOn(page).boundingBox())!;
    return [
      Math.round(dialog.x + dialog.width - button.x - button.width),
      Math.round(dialog.y + dialog.height - button.y - button.height),
    ];
  };
  const before = await place();
  await inputOn(page).fill('diagram');
  await expect(optionsOn(page)).toHaveCount(7);
  expect(await place()).toEqual(before);
  await inputOn(page).fill('zzzzqqqq');
  await expect(statusOn(page)).toHaveText(/^No results for/);
  expect(await place()).toEqual(before);

  await close.hover();
  await expect(close).not.toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  await close.click();
  await expect(dialogOn(page)).toBeHidden();
  await expect(buttonOn(page)).toBeFocused();
});

test('comes after the results in the Tab order, with a focus ring', async ({ page }) => {
  await searchForMany(page);
  await page.keyboard.press('Tab');
  await expect(closeButtonsOn(page)).toBeFocused();
  await expect(closeButtonsOn(page)).toHaveCSS('outline-style', 'solid');
  await page.keyboard.press('Enter');
  await expect(dialogOn(page)).toBeHidden();
});

for (const [where, viewport, touch] of [
  ['a narrow window', { width: 375, height: 800 }, false],
  ['a short window', { width: 1280, height: 400 }, false],
  ['a touch screen', { width: 1280, height: 800 }, true],
] as const) {
  test.describe(`in ${where}`, () => {
    test.use({ viewport, hasTouch: touch, isMobile: touch });

    test('keeps the close button at the top, with no line of keys', async ({ page }) => {
      await searchFor(page, 'diagram');
      await expect(hitLinksOn(page).first()).toBeVisible();
      await expect(dialogOn(page).locator('.search-keys')).toBeHidden();
      await expect(closeButtonsOn(page)).toHaveCount(1);
      await expect(closeButtonsOn(page)).toHaveAccessibleName(/^Close search/);
      await closeButtonsOn(page).click();
      await expect(dialogOn(page)).toBeHidden();
    });
  });
}

test('spaces the line of hints evenly', async ({ page }) => {
  await searchFor(page, 'diagram');
  const line = dialogOn(page).locator('.search-keys');
  await expect(line.locator('.search-hints')).toBeVisible();
  const measured = await line.evaluate((element) => {
    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
    const round = (pixels: number) => Math.round((pixels / rem) * 16) / 16;
    const keys = [...element.querySelectorAll('.search-hint kbd')].map((key) =>
      key.getBoundingClientRect(),
    );
    // Each hint's words, which follow its keys.
    const words = [...element.querySelectorAll('.search-hint')].map((hint) => {
      const range = document.createRange();
      range.selectNodeContents(hint.lastChild!);
      return range.getBoundingClientRect();
    });
    const [up, down, enter] = keys as [DOMRect, DOMRect, DOMRect];
    const [move, open] = words as [DOMRect, DOMRect];
    const close = element.querySelector('button')!;
    const esc = close.querySelector('kbd')!.getBoundingClientRect();
    const range = document.createRange();
    range.selectNodeContents(close.lastChild!);
    // Past the space that the markup has before the words.
    range.setStart(close.lastChild!, 1);
    const toClose = range.getBoundingClientRect();
    const box = element.getBoundingClientRect();
    const border = parseFloat(getComputedStyle(element).borderTopWidth);
    const middle = (rect: DOMRect) => rect.y + rect.height / 2;
    return {
      betweenKeys: round(down.left - up.right),
      beforeWords: [round(move.left - down.right), round(open.left - enter.right)],
      betweenHints: round(enter.left - move.right),
      above: round(up.top - box.top - border),
      below: round(box.bottom - up.bottom),
      side: round(up.left - box.left),
      heights: new Set(keys.map((key) => key.height)).size,
      oblong: keys.filter((key) => key.width !== key.height).length,
      // How far the middle of each drawn symbol is from the middle of its key.
      symbolsOff: [...element.querySelectorAll('.search-hint kbd')].filter((key) => {
        const lines = [...key.querySelectorAll('polyline')].map((l) => l.getBoundingClientRect());
        const box = key.getBoundingClientRect();
        const off = (start: 'left' | 'top', end: 'right' | 'bottom') =>
          (Math.min(...lines.map((line) => line[start])) +
            Math.max(...lines.map((line) => line[end])) -
            box[start] -
            box[end]) /
          2;
        return !(Math.abs(off('left', 'right')) <= 0.25 && Math.abs(off('top', 'bottom')) <= 0.25);
      }).length,
      offCenter: [...keys, ...words, esc, toClose].filter(
        (rect) => Math.abs(middle(rect) - middle(up)) > 1,
      ).length,
      beforeClose: round(toClose.left - esc.right),
      otherSide: round(box.right - toClose.right),
      escHeight: esc.height === up.height,
      escWide: esc.width >= esc.height,
    };
  });
  expect(measured).toEqual({
    betweenKeys: 0.25,
    beforeWords: [0.5, 0.5],
    betweenHints: 1.25,
    above: 0.75,
    below: 0.75,
    side: 1.5, // the dialog's gutter
    heights: 1,
    oblong: 0,
    symbolsOff: 0,
    offCenter: 0,
    beforeClose: 0.5,
    otherSide: 1.5,
    escHeight: true,
    escWide: true,
  });
});

for (const [when, query] of [
  ['before a search', ''],
  ['after one that finds nothing', 'zzzzqqqq'],
] as const) {
  test(`the arrow keys and Enter open a page ${when}, as the hints say`, async ({ page }) => {
    await searchFor(page, query);
    if (query) await expect(statusOn(page)).toHaveText(/^No results for/);
    await expect(dialogOn(page).locator('.search-hints')).toBeVisible();
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/\/docs\/getting-started\/$/);
  });
}

test('the arrow keys still reach the pages', async ({ page }) => {
  await searchFor(page, '');
  await page.keyboard.press('ArrowDown');
  await expect(dialogOn(page).locator('.search-pages a').first()).toBeFocused();
  await page.keyboard.press('ArrowUp');
  await expect(inputOn(page)).toBeFocused();
});

test.describe('on a touch screen', () => {
  test.use({ viewport: { width: 375, height: 812 }, hasTouch: true, isMobile: true });

  test('results stay a list of links that the arrow keys move through', async ({ page }) => {
    await searchFor(page, 'diagram');
    await expect(hitLinksOn(page).first()).toBeVisible();
    await expect(dialogOn(page).getByRole('searchbox', { name: 'Search' })).toBeFocused();
    await expect(optionsOn(page)).toHaveCount(0);
    await expect(dialogOn(page).getByRole('listbox')).toHaveCount(0);
    await page.keyboard.press('ArrowDown');
    await expect(hitLinksOn(page).first()).toBeFocused();
  });

  test('Enter moves to the first result', async ({ page }) => {
    await searchFor(page, 'diagram');
    await page.keyboard.press('Enter');
    await expect(hitLinksOn(page).first()).toBeFocused();
    await expect(dialogOn(page)).toBeVisible();
  });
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
    await searchForMany(page);
    const check = async () => {
      const { violations } = await new AxeBuilder({ page }).include('#search-dialog').analyze();
      expect(violations.map(({ id, help }) => `${id}: ${help}`)).toEqual([]);
    };
    await check(); // the first result highlighted
    await page.keyboard.press('ArrowUp');
    await check(); // "Show more" highlighted
    await inputOn(page).fill('zzzzqqqq');
    await expect(statusOn(page)).toHaveText(/^No results for/);
    await check();
  });
}
