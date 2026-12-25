import { expect, type Page, test } from '@playwright/test';

// The icon is one drawing (src/components/ThemeToggle.astro) whose disc is smaller as the sun than
// as the moon.
const SUN = '6px';
const MOON = '9px';
const THEMES = [
  { theme: 'light', next: 'dark', own: SUN, other: MOON, colour: '--theme-accent' },
  { theme: 'dark', next: 'light', own: MOON, other: SUN, colour: '--logo-amber' },
] as const;

const PAGE = '/docs/markdown/';

function toggle(page: Page) {
  const button = page.getByRole('switch', { name: 'Dark Theme' });
  return { button, icon: button.locator('svg'), disc: button.locator('.disc') };
}

/** What a colour variable is in the theme that is on, as computed styles write it. */
function colour(page: Page, name: string): Promise<string> {
  return page.evaluate((name) => {
    const probe = document.body.appendChild(document.createElement('i'));
    probe.style.color = `var(${name})`;
    const { color } = getComputedStyle(probe);
    probe.remove();
    return color;
  }, name);
}

for (const { theme, next, own, other, colour: preview } of THEMES) {
  test(`the theme toggle shows the other theme's icon under the mouse, ${theme} theme`, async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme: theme });
    await page.goto(PAGE);
    const { button, icon, disc } = toggle(page);
    await expect(disc).toHaveCSS('r', own);
    await expect(icon).toHaveCSS('color', await colour(page, '--theme-body'));

    await button.hover();
    await expect(disc).toHaveCSS('r', other);
    await expect(icon).toHaveCSS('color', await colour(page, preview));

    // A click makes that icon the new theme's own, so it goes grey and stays, however the mouse
    // moves on the button, until the mouse has left and come back.
    await button.click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', next);
    const box = (await button.boundingBox())!;
    await page.mouse.move(box.x + box.width / 2 + 3, box.y + box.height / 2, { steps: 3 });
    await expect(icon).toHaveCSS('color', await colour(page, '--theme-body'));
    await expect(disc).toHaveCSS('r', other);

    await page.mouse.move(0, 0);
    await button.hover();
    await expect(disc).toHaveCSS('r', own);
  });
}

test.describe('with a touch screen', () => {
  test.use({ hasTouch: true });

  test('a tap on the theme toggle switches the theme and leaves its icon grey', async ({
    page,
  }) => {
    await page.goto(PAGE);
    const { button, icon, disc } = toggle(page);
    await button.tap();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await expect(disc).toHaveCSS('r', MOON);
    await expect(icon).toHaveCSS('color', await colour(page, '--theme-body'));
  });
});

test('with reduced motion the theme toggle changes its icon at once', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(PAGE);
  const { button, disc } = toggle(page);
  await button.hover();
  await expect(disc).toHaveCSS('transition-property', 'none');
  await expect(disc).toHaveCSS('r', MOON);
});
