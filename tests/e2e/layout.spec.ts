import { expect, type Page, test } from '@playwright/test';

const PAGE = '/docs/getting-started/';

/** The left and right edges of the page's text and of "On this page", and the screen's width. */
function edges(page: Page) {
  return page.evaluate(() => {
    const box = (selector: string) => document.querySelector(selector)!.getBoundingClientRect();
    const [article, aside] = [box('main article'), box('main aside')];
    return {
      article: { left: article.left, right: article.right },
      aside: { left: aside.left, right: aside.right },
      width: document.documentElement.clientWidth,
      scrolls: document.documentElement.scrollWidth > document.documentElement.clientWidth,
    };
  });
}

for (const width of [1280, 1440, 1920]) {
  test(`the text is centred, with "On this page" in the margin, at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto(PAGE);
    const { article, aside, width: screen, scrolls } = await edges(page);

    expect(article.left).toBeCloseTo(screen - article.right, 0);
    expect(aside.left).toBeGreaterThan(article.right);
    expect(aside.right).toBeLessThanOrEqual(screen);
    expect(scrolls).toBe(false);
  });
}

test('the text sits beside "On this page" where there is no room to centre it', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1100, height: 800 });
  await page.goto(PAGE);
  const { article, aside, scrolls } = await edges(page);
  const header = await page.evaluate(() => {
    const { left, right } = document.querySelector('header')!.getBoundingClientRect();
    return { left, right };
  });

  expect(article.left).toBeCloseTo(header.left, 0);
  expect(aside.right).toBeCloseTo(header.right, 0);
  expect(aside.left).toBeGreaterThan(article.right);
  expect(scrolls).toBe(false);
});

// The logo is set in the system's rounded or default font, so its width differs by system. The
// second pass sets it in a wide one, as a system without a rounded font may.
const LOGO_FONTS = [
  { name: "the system's font", css: '' },
  {
    name: 'a wide font',
    css: '.site-logo { font-family: Verdana, "DejaVu Sans", sans-serif !important; }',
  },
];

for (const width of [320, 360, 390]) {
  for (const font of LOGO_FONTS) {
    test(`the header's logo and buttons share one row at ${width}px, in ${font.name}`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 700 });
      await page.goto(PAGE);
      if (font.css) await page.addStyleTag({ content: font.css });
      const tops = await page.evaluate(() =>
        [...document.querySelectorAll<HTMLElement>('header site-menu > :not(nav)')]
          .filter((part) => part.offsetWidth > 0)
          .map((part) => {
            const { top, height } = part.getBoundingClientRect();
            return Math.round(top + height / 2);
          }),
      );

      // The logo, search, the menu button and the theme toggle.
      expect(tops).toHaveLength(4);
      expect(Math.max(...tops) - Math.min(...tops)).toBeLessThanOrEqual(2);
    });
  }
}

test('no footer link wraps at 320px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await page.goto(PAGE);
  const wrapped = await page.evaluate(() =>
    [...document.querySelectorAll('footer nav a')]
      .filter((link) => link.getClientRects().length > 1)
      .map((link) => link.textContent),
  );
  expect(wrapped).toEqual([]);
});
