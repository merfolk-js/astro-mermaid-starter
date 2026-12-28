import { describe, expect, it } from 'vitest';
import {
  describeHit,
  hitHtml,
  missingTerms,
  PAGE_TEXT_ID,
  type SearchDocument,
  searchTerms,
  type Segment,
} from './search-results';

/** Segments as text, with [brackets] round what matched. */
const show = (segments: Segment[]) =>
  segments.map(({ text, match }) => (match ? `[${text}]` : text)).join('');

interface Page {
  title: string;
  description?: string;
  intro?: string;
  sections?: [heading: string, text: string][];
}

/** A document as Pagefind returns it, with every word that `found` accepts counted as a match. */
function page(
  { title, description = 'About it.', intro = '', sections = [] }: Page,
  found: RegExp,
): SearchDocument {
  const words: string[] = [];
  const add = (text: string) => words.push(...text.split(/\s+/).filter(Boolean));
  const anchors: SearchDocument['anchors'] = [];
  add(title);
  anchors.push({ element: 'div', id: PAGE_TEXT_ID, text: '', location: words.length });
  add(intro);
  for (const [heading, text] of sections) {
    const id = heading.toLowerCase().replaceAll(' ', '-');
    anchors.push({ element: 'h2', id, text: heading, location: words.length });
    add(`${heading}.`);
    add(text);
  }
  return {
    url: '/docs/page/',
    content: words.join(' '),
    meta: { title, description },
    anchors,
    weighted_locations: words.flatMap((word, location) =>
      found.test(word) ? [{ location, balanced_score: 1 }] : [],
    ),
  };
}

describe('searchTerms', () => {
  it('lowers the case, drops punctuation and repeats', () => {
    expect(searchTerms('“Mermaid” mermaid  Lint!')).toEqual(['mermaid', 'lint']);
  });
});

describe('describeHit', () => {
  it('shows only the title when the title has a match', () => {
    const doc = page({ title: 'Code blocks', description: 'Blocks of code.' }, /blocks/i);
    const hit = describeHit(doc, 'blocks');
    expect(show(hit.title)).toBe('Code [blocks]');
    expect(hit.text).toEqual([]);
    expect(hit.url).toBe('/docs/page/');
    expect(hitHtml(hit)).not.toContain('search-text');
  });

  it('marks a whole word that matches in another form, without its punctuation', () => {
    const doc = page({ title: 'Lint a “diagram”, twice' }, /diagram/i);
    expect(show(describeHit(doc, 'diagrams').title)).toBe('Lint a “[diagram]”, twice');
  });

  it('marks only the part of a word that was searched for', () => {
    const doc = page({ title: 'Using @mermaid-lint/cli' }, /lint/i);
    expect(show(describeHit(doc, 'lint').title)).toBe('Using @mermaid-[lint]/cli');
  });

  it('quotes the description when it has the match and the title does not', () => {
    const doc = page(
      { title: 'Callouts', description: 'Five kinds, each with its own colour.' },
      /colour/i,
    );
    const hit = describeHit(doc, 'colour');
    expect(show(hit.title)).toBe('Callouts');
    expect(show(hit.text)).toBe('… each with its own [colour].');
    expect(hit.url).toBe('/docs/page/');
  });

  it('quotes the section that matched, and opens the page there', () => {
    const doc = page(
      {
        title: 'Markdown',
        intro: 'Plain text.',
        sections: [
          ['Lists', 'Ordered and unordered.'],
          ['Tables', 'A wide one scrolls sideways in its own box.'],
        ],
      },
      /sideways/i,
    );
    const hit = describeHit(doc, 'sideways');
    expect(show(hit.text)).toBe('A wide one scrolls [sideways] in its own box.');
    expect(hit.url).toBe('/docs/page/#tables');
  });

  it("opens at a section whose heading has the words the page's title does not", () => {
    const doc = page(
      { title: 'Markdown', sections: [['Tables', 'Rows and columns.']] },
      /markdown|tables/i,
    );
    const hit = describeHit(doc, 'markdown tables');
    expect(hit.url).toBe('/docs/page/#tables');
    expect(show(hit.text)).toBe('[Tables]');
  });

  it('starts a passage at its sentence when the match is near the start', () => {
    const doc = page(
      { title: 'Guide', intro: 'First things first. Then lint the diagram before it ships.' },
      /lint/i,
    );
    expect(show(describeHit(doc, 'lint').text)).toBe('Then [lint] the diagram before it ships.');
  });
});

describe('missingTerms', () => {
  it('names the words that no result has', () => {
    const doc = page({ title: 'Lights out', intro: 'About lights.' }, /lights/i);
    expect(missingTerms('lightbx', [doc])).toEqual(['lightbx']);
    expect(missingTerms('lights', [doc])).toEqual([]);
  });

  it('accepts another form of a word', () => {
    const doc = page({ title: 'Deploy it', intro: 'How to deploy.' }, /deploy/i);
    expect(missingTerms('deploying', [doc])).toEqual([]);
  });
});

describe('hitHtml', () => {
  const doc = page({ title: 'A <b> & "c"', description: 'Has <script> in it.' }, /script/i);
  const html = hitHtml(describeHit(doc, 'script'), 'hit-0');

  it('escapes what the page says', () => {
    expect(html).toContain('A &lt;b&gt; &amp; &quot;c&quot;');
    expect(html).toContain('&lt;<mark>script</mark>&gt;');
    expect(html).not.toContain('<script>');
  });

  it("describes the link by the result's text", () => {
    expect(html).toContain('<a href="/docs/page/" aria-describedby="hit-0-text">');
    expect(html).toContain('<p class="search-text" id="hit-0-text">');
  });

  it('can write a result as an option of a list, whose link is the option', () => {
    const hit = {
      url: '/docs/page/',
      title: [{ text: 'A', match: false }],
      text: [{ text: 'B', match: false }],
    };
    expect(hitHtml(hit, 'hit-0', true)).toBe(`
<li class="search-hit" role="none">
  <h3 class="search-title" role="none"><a href="/docs/page/" id="hit-0" role="option" aria-selected="false" tabindex="-1" aria-describedby="hit-0-text">A</a></h3>
  <p class="search-text" role="none" id="hit-0-text">B</p>
</li>`);
    // Without it, a plain list item and link.
    expect(hitHtml(hit, 'hit-0')).toBe(`
<li class="search-hit">
  <h3 class="search-title"><a href="/docs/page/" aria-describedby="hit-0-text">A</a></h3>
  <p class="search-text" id="hit-0-text">B</p>
</li>`);
  });
});
