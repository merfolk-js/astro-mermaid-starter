import { readdirSync, readFileSync } from 'node:fs';
import { expect, type Page } from '@playwright/test';

const DOCS_DIR = new URL('../../src/content/docs/', import.meta.url);
/** A `mermaid` fence that is not inside a longer fence, or the component, draws a diagram. */
const drawsDiagram = (file: string) =>
  /^```mermaid|<MermaidDiagram/m.test(
    readFileSync(new URL(file, DOCS_DIR), 'utf8').replace(/^(````+)[^\n]*\n.*?\n\1$/gms, ''),
  );

/** Every docs page with a diagram, from the content collection, plus the home and About pages. */
export const DIAGRAM_PAGES = [
  '/',
  '/about/',
  ...readdirSync(DOCS_DIR)
    .filter((file) => /\.mdx?$/.test(file) && drawsDiagram(file))
    .map((file) => `/docs/${file.replace(/\.mdx?$/, '')}/`),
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
