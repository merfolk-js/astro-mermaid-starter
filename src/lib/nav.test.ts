import { afterEach, describe, expect, it, vi } from 'vitest';
import { byDocOrder, navCurrent, neighbours, tocHeadings } from './nav';

describe('tocHeadings', () => {
  it('keeps h2 and h3 in document order', () => {
    expect(
      tocHeadings([
        { depth: 1, slug: 'title', text: 'Title' },
        { depth: 2, slug: 'setup', text: 'Setup' },
        { depth: 3, slug: 'install', text: 'Install' },
        { depth: 4, slug: 'details', text: 'Details' },
        { depth: 2, slug: 'usage', text: 'Usage' },
      ]),
    ).toEqual([
      { depth: 2, slug: 'setup', text: 'Setup' },
      { depth: 3, slug: 'install', text: 'Install' },
      { depth: 2, slug: 'usage', text: 'Usage' },
    ]);
  });

  it('drops headings without an id', () => {
    expect(tocHeadings([{ depth: 2, slug: '', text: 'No id' }])).toEqual([]);
  });

  it('returns an empty list for a page with no sections', () => {
    expect(tocHeadings([])).toEqual([]);
  });

  it('drops the hidden heading above the footnotes', () => {
    expect(
      tocHeadings([
        { depth: 2, slug: 'notes', text: 'Notes' },
        { depth: 2, slug: 'footnote-label', text: 'Footnotes' },
      ]),
    ).toEqual([{ depth: 2, slug: 'notes', text: 'Notes' }]);
  });
});

describe('neighbours', () => {
  const pages = [{ id: 'a' }, { id: 'b' }, { id: 'c' }];

  it('gives the entries either side', () => {
    expect(neighbours(pages, 'b')).toEqual({ previous: { id: 'a' }, next: { id: 'c' } });
  });

  it('has nothing before the first or after the last', () => {
    expect(neighbours(pages, 'a')).toEqual({ previous: undefined, next: { id: 'b' } });
    expect(neighbours(pages, 'c')).toEqual({ previous: { id: 'b' }, next: undefined });
  });

  it('has neither for an entry that is not in the list', () => {
    expect(neighbours(pages, 'z')).toEqual({ previous: undefined, next: undefined });
  });
});

describe('byDocOrder', () => {
  const doc = (id: string, order?: number) => ({ id, data: { order } });

  it('sorts by order, then puts unordered docs last by id', () => {
    const docs = [doc('zeta'), doc('beta', 2), doc('alpha'), doc('gamma', 1)];
    expect(docs.sort(byDocOrder).map(({ id }) => id)).toEqual(['gamma', 'beta', 'alpha', 'zeta']);
  });

  it('breaks a tie in order by id', () => {
    expect([doc('b', 1), doc('a', 1)].sort(byDocOrder).map(({ id }) => id)).toEqual(['a', 'b']);
  });
});

describe('navCurrent', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('marks the link to the current page', () => {
    expect(navCurrent('/about/', '/about/')).toBe('page');
    expect(navCurrent('/about', '/about/')).toBe('page');
    expect(navCurrent('/about/index.html', '/about/')).toBe('page');
    expect(navCurrent('/', '/')).toBe('page');
  });

  it('marks a section link on the pages inside it', () => {
    expect(navCurrent('/docs/getting-started/', '/docs/')).toBe('true');
  });

  it('never treats the home link as a section', () => {
    expect(navCurrent('/about/', '/')).toBeUndefined();
  });

  it('leaves other links unmarked', () => {
    expect(navCurrent('/about/', '/docs/')).toBeUndefined();
    expect(navCurrent('/docs-old/', '/docs/')).toBeUndefined();
  });

  it('works under a subpath base', () => {
    vi.stubEnv('BASE_URL', '/site/');
    expect(navCurrent('/site/', '/site/')).toBe('page');
    expect(navCurrent('/site/about/', '/site/')).toBeUndefined();
    expect(navCurrent('/site/docs/x/', '/site/docs/')).toBe('true');
  });
});
