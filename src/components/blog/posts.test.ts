import { describe, expect, it } from 'vitest';
import { byPubDate, formatDate, isListed, isoDate } from './posts';

const post = (id: string, pubDate: string, draft = false) => ({
  id,
  data: { pubDate: new Date(pubDate), draft },
});

describe('byPubDate', () => {
  it('puts the newest post first', () => {
    const posts = [post('old', '2026-01-05'), post('new', '2026-03-01'), post('mid', '2026-02-10')];
    expect(posts.sort(byPubDate).map(({ id }) => id)).toEqual(['new', 'mid', 'old']);
  });

  it('orders posts of one day by id', () => {
    const posts = [post('b', '2026-01-05'), post('a', '2026-01-05')];
    expect(posts.sort(byPubDate).map(({ id }) => id)).toEqual(['a', 'b']);
  });
});

describe('isListed', () => {
  it('leaves a draft out of a production build', () => {
    expect(isListed(post('draft', '2026-01-05', true), true)).toBe(false);
  });

  it('shows a draft outside a production build', () => {
    expect(isListed(post('draft', '2026-01-05', true), false)).toBe(true);
  });

  it('always lists a published post', () => {
    expect(isListed(post('live', '2026-01-05'), true)).toBe(true);
    expect(isListed(post('live', '2026-01-05'), false)).toBe(true);
  });
});

describe('dates', () => {
  // Frontmatter's `2026-11-03` is midnight UTC, which is still November 2 in the Americas.
  const date = new Date('2026-11-03');

  it('writes a date in UTC, whatever the machine is set to', () => {
    expect(formatDate(date)).toBe('November 3, 2026');
    expect(formatDate(new Date('2026-11-03T23:59:59Z'))).toBe('November 3, 2026');
  });

  it('gives <time> the same day', () => {
    expect(isoDate(date)).toBe('2026-11-03');
  });
});
