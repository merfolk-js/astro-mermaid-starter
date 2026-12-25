import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { expect, type Page } from '@playwright/test';

/** A `mermaid` fence that is not inside a longer fence, or the component, draws a diagram. */
const drawsDiagram = (file: URL) =>
  /^```mermaid|<MermaidDiagram/m.test(
    readFileSync(file, 'utf8').replace(/^(````+)[^\n]*\n.*?\n\1$/gms, ''),
  );

/** The pages of a content collection that have a diagram. None for a collection that was removed. */
function diagramPages(collection: string, route: string): string[] {
  const dir = new URL(`../../src/content/${collection}/`, import.meta.url);
  if (!existsSync(dir)) return [];
  return (
    readdirSync(dir)
      .filter((file) => /\.mdx?$/.test(file) && drawsDiagram(new URL(file, dir)))
      // A draft is not in the build.
      .filter((file) => !/^draft: true$/m.test(readFileSync(new URL(file, dir), 'utf8')))
      .map((file) => `/${route}/${file.replace(/\.mdx?$/, '')}/`)
  );
}

/** Every docs page and blog post with a diagram, plus the home and About pages. */
export const DIAGRAM_PAGES = [
  '/',
  '/about/',
  ...diagramPages('docs', 'docs'),
  ...diagramPages('blog', 'blog'),
];

/** Collects console errors and uncaught exceptions, so a test can assert there were none. */
export function collectErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  page.on('pageerror', (error) => errors.push(error.message));
  return errors;
}

/** Waits until every `pre.mermaid` on the page holds a rendered `<svg>`. */
export async function expectDiagramsRendered(page: Page): Promise<void> {
  const diagrams = page.locator('pre.mermaid');
  const count = await diagrams.count();
  expect(count, 'page has diagrams').toBeGreaterThan(0);
  for (let i = 0; i < count; i++) {
    await expect(diagrams.nth(i).locator(':scope > svg')).toBeVisible();
  }
}
