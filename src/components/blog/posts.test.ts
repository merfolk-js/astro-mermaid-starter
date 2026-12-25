import { describe, expect, it } from 'vitest';
import {
  byPubDate,
  checkCover,
  checkPostId,
  formatDate,
  isListed,
  isoDate,
  normaliseTags,
  postCount,
  seriesPlace,
  tagCounts,
  tagPath,
  tagSlug,
  tagTitle,
} from './posts';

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

describe('tagSlug', () => {
  it('lower-cases a tag and joins its words with hyphens', () => {
    expect(tagSlug('Getting Started')).toBe('getting-started');
    expect(tagSlug(' RSS ')).toBe('rss');
  });

  it('drops punctuation, also at the ends', () => {
    expect(tagSlug('C++')).toBe('c');
    expect(tagSlug('.NET / Node.js')).toBe('net-node-js');
  });

  it('keeps letters outside ASCII', () => {
    expect(tagSlug('Café crème')).toBe('café-crème');
  });

  it('reads an accent written as a separate mark as part of its letter', () => {
    expect(tagSlug('Cafe\u0301 cre\u0300me')).toBe('café-crème');
  });

  it('keeps marks that have no combined form, so they do not split a word', () => {
    expect(tagSlug('हिन्दी')).toBe('हिन्दी');
  });

  it('has nothing for marks without a letter', () => {
    expect(tagSlug('\u26a0\ufe0f')).toBe('');
  });
});

describe('normaliseTags', () => {
  it('trims and lower-cases tags, and drops repeats', () => {
    expect(normaliseTags([' RSS ', 'rss', 'Writing Tips'])).toEqual(['rss', 'writing tips']);
  });

  it('takes the two ways of writing an accent as one tag', () => {
    expect(normaliseTags(['café', 'cafe\u0301'])).toEqual(['café']);
  });
});

describe('tagPath', () => {
  it("gives a tag's first page no number, and later pages theirs", () => {
    expect(tagPath('Writing tips')).toBe('blog/tags/writing-tips/');
    expect(tagPath('rss', 1)).toBe('blog/tags/rss/');
    expect(tagPath('rss', 3)).toBe('blog/tags/rss/3/');
  });
});

describe('tagTitle', () => {
  it('quotes the tag as the blog keeps it', () => {
    expect(tagTitle('writing tips')).toBe('Posts tagged "writing tips"');
  });
});

describe('postCount', () => {
  it.each([
    [0, '0 posts'],
    [1, '1 post'],
    [2, '2 posts'],
  ])('writes %i as "%s"', (count, text) => {
    expect(postCount(count)).toBe(text);
  });
});

describe('tagCounts', () => {
  const tagged = (id: string, ...tags: string[]) => ({ id, data: { tags } });

  it('counts posts per tag, most used first, then by name', () => {
    const posts = [tagged('a', 'writing', 'rss'), tagged('b', 'writing', 'blog')];
    expect(tagCounts(posts)).toEqual([
      { tag: 'writing', slug: 'writing', count: 2 },
      { tag: 'blog', slug: 'blog', count: 1 },
      { tag: 'rss', slug: 'rss', count: 1 },
    ]);
  });

  it('refuses two tags that share a slug, naming both posts', () => {
    const posts = [tagged('first', 'c'), tagged('second', 'c++')];
    expect(() => tagCounts(posts)).toThrow(/"c" \(in first\).*"c\+\+" \(in second\)/);
  });

  it('refuses a tag with no letter or digit, naming the post', () => {
    expect(() => tagCounts([tagged('odd', '++')])).toThrow(/odd.*"\+\+"/);
  });
});

describe('seriesPlace', () => {
  const part = (id: string, number: number, name = 'Guide') => ({
    id,
    data: { title: id.toUpperCase(), series: { name, part: number } },
  });
  // Out of order, with gaps in the numbers and posts that are not in the series.
  const posts = [
    part('c', 30),
    { id: 'loose', data: { title: 'Loose' } },
    part('a', 10),
    part('other', 10, 'Other'),
    part('b', 20),
  ];
  const a = { number: 1, id: 'a', title: 'A' };
  const b = { number: 2, id: 'b', title: 'B' };
  const c = { number: 3, id: 'c', title: 'C' };

  it('gives the first part only a next one', () => {
    expect(seriesPlace('a', posts)).toStrictEqual({ name: 'Guide', number: 1, total: 3, next: b });
  });

  it('gives a middle part both neighbours, numbered from 1', () => {
    expect(seriesPlace('b', posts)).toStrictEqual({
      name: 'Guide',
      number: 2,
      total: 3,
      previous: a,
      next: c,
    });
  });

  it('gives the last part only a previous one', () => {
    expect(seriesPlace('c', posts)).toStrictEqual({
      name: 'Guide',
      number: 3,
      total: 3,
      previous: b,
    });
  });

  it('gives nothing for a post outside a series', () => {
    expect(seriesPlace('loose', posts)).toBeUndefined();
    expect(seriesPlace('missing', posts)).toBeUndefined();
  });

  it('gives nothing for the only built part of a series', () => {
    expect(seriesPlace('other', posts)).toBeUndefined();
  });

  it('refuses two posts with one part number, naming both', () => {
    const clash = [part('first', 2), part('second', 2)];
    expect(() => seriesPlace('first', clash)).toThrow(/first.*second/);
    expect(() => seriesPlace('second', clash)).toThrow(/first.*second/);
  });
});

describe('checkPostId', () => {
  it.each(['2', 'tags', 'tags/x', 'rss.xml'])('refuses %s, which the blog uses itself', (id) => {
    expect(() => {
      checkPostId(id);
    }).toThrow(`"${id}"`);
  });

  it.each(['2026-recap', 'tagging'])('passes %s', (id) => {
    expect(() => {
      checkPostId(id);
    }).not.toThrow();
  });
});

describe('checkCover', () => {
  it('refuses a raster cover narrower than 1200 pixels, naming the post and width', () => {
    expect(() => {
      checkCover('small', { format: 'png', width: 1199 });
    }).toThrow(/small.*1199/);
  });

  it('passes a cover 1200 pixels wide', () => {
    expect(() => {
      checkCover('wide', { format: 'jpg', width: 1200 });
    }).not.toThrow();
  });

  it('passes an SVG of any width', () => {
    expect(() => {
      checkCover('vector', { format: 'svg', width: 100 });
    }).not.toThrow();
  });
});
