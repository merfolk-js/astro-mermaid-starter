import AxeBuilder from '@axe-core/playwright';
import { expect, type Page, test } from '@playwright/test';
import { expectDiagramsRendered } from './helpers';

// axe checks one page per layout in both colour schemes: contrast, names, landmarks and the like.
// The theme follows the system until the toggle saves a choice, and each test starts with no saved
// choice, so emulating the colour scheme picks the theme.
const SCHEMES = ['light', 'dark'] as const;

const PAGES = [
  { path: '/', diagrams: true },
  { path: '/about/', diagrams: true },
  { path: '/docs/getting-started/', diagrams: true },
  { path: '/examples/', diagrams: false },
  { path: '/docs/markdown/', diagrams: false },
  { path: '/docs/callouts/', diagrams: false },
  { path: '/docs/code-blocks/', diagrams: false },
  { path: '/docs/colours-and-type/', diagrams: false },
  { path: '/blog/', diagrams: false },
  { path: '/blog/diagrams-in-posts/', diagrams: true },
  { path: '/blog/2/', diagrams: false },
  { path: '/blog/tags/', diagrams: false },
  { path: '/blog/tags/writing/', diagrams: false },
  // The first part of a series, with its series nav.
  { path: '/blog/a-series-in-two-parts/', diagrams: false },
  { path: '/no-such-page/', diagrams: false },
];

// Known failures that come from dependencies and are to be fixed there. Each one skips a single
// rule on the elements its selector matches; the rule still runs everywhere else, and every other
// rule still runs on those elements (diagram labels are still checked for contrast, for example).
const KNOWN_ISSUES = [
  {
    // Mermaid gives each diagram's <svg> role="img" but no accessible name. A name needs adding
    // where the SVG is made: in astro-mermaid-kit (from its caption) or in Mermaid.
    rule: 'svg-img-alt',
    selector: 'pre.mermaid > svg',
  },
];

/** Opens a page in a colour scheme and waits until its theme, fonts and diagrams are done. */
async function openPage(
  page: Page,
  path: string,
  colorScheme: (typeof SCHEMES)[number],
  diagrams: boolean,
): Promise<void> {
  await page.emulateMedia({ colorScheme });
  await page.goto(path);
  await expect(page.locator('html')).toHaveAttribute('data-theme', colorScheme);
  if (diagrams) await expectDiagramsRendered(page);
  await page.evaluate(() => document.fonts.ready);
  // Expressive Code's script makes a code block that scrolls sideways focusable, once the page is
  // idle. Wait for it, or axe reports the block as a scroll region the keyboard can't reach.
  await page.waitForFunction(() =>
    [...document.querySelectorAll<HTMLElement>('.expressive-code pre')].every(
      (pre) => pre.scrollWidth <= pre.clientWidth || pre.tabIndex === 0,
    ),
  );
}

/** Whether the element axe reported at `target` is one a known issue covers for `rule`. */
async function isKnownIssue(page: Page, rule: string, target: string): Promise<boolean> {
  const selectors = KNOWN_ISSUES.filter((issue) => issue.rule === rule).map((i) => i.selector);
  if (selectors.length === 0) return false;
  return page.evaluate(
    ({ target, selectors }) => {
      const element = document.querySelector(target);
      return !!element && selectors.some((selector) => element.matches(selector));
    },
    { target, selectors },
  );
}

for (const colorScheme of SCHEMES) {
  for (const { path, diagrams } of PAGES) {
    test(`axe finds no accessibility violations on ${path}, ${colorScheme} theme`, async ({
      page,
    }) => {
      await openPage(page, path, colorScheme, diagrams);
      const { violations } = await new AxeBuilder({ page }).analyze();
      const summary: string[] = [];
      for (const v of violations) {
        const targets: string[] = [];
        for (const node of v.nodes) {
          const target = node.target.join(' ');
          if (!(await isKnownIssue(page, v.id, target))) targets.push(target);
        }
        if (targets.length > 0) summary.push(`${v.id}: ${v.help} (${targets.join(', ')})`);
      }
      expect(summary).toEqual([]);
    });
  }
}
