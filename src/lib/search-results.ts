// What a search result says. Pagefind finds the pages and the positions of the words that matched;
// this turns one of its documents into the parts worth showing, and draws them as HTML for the
// search dialog (src/scripts/search.ts). No DOM here, so it's easy to test.

/** The parts of a Pagefind document that a result is built from. */
export interface SearchDocument {
  url: string;
  /** The page's indexed text. Every position below counts words in it. */
  content: string;
  meta: Record<string, string | undefined>;
  /** Every element with an id, with its position. */
  anchors: { element: string; id: string; text?: string | undefined; location: number }[];
  /** Every word that matched, with how much it counts towards the ranking. */
  weighted_locations: { balanced_score: number; location: number }[];
}

/** A run of text, and whether it's what the reader searched for. */
export interface Segment {
  text: string;
  match: boolean;
}

export interface SearchHit {
  /** The page, or the section of it that matched. */
  url: string;
  title: Segment[];
  /** One line that says why the page matched. Empty when the title shows it, or nothing does. */
  text: Segment[];
}

/** The id of the element round a page's text, which DocPage.astro puts after its heading. */
export const PAGE_TEXT_ID = 'page-text';

/** How long a passage is, in words, and how far in the match can sit. */
const PASSAGE_WORDS = 12;
const LEAD_WORDS = 5;
/** The passage is one line, even on a phone, so the match has to come within its first few words. */
const LEAD_CHARS = 20;

const splitWords = (text: string) => text.split(/\s+/).filter(Boolean);

/** A word without the punctuation round it, in lower case: `“Offline.”` is `offline`. */
const bare = (word: string) => word.toLowerCase().replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '');

/** The words of a search. Quotes, which ask Pagefind for an exact phrase, aren't part of them. */
export function searchTerms(query: string): string[] {
  return [...new Set(splitWords(query).map(bare).filter(Boolean))];
}

/** A word without a common English ending, so `deploying` finds its match in `deploy`. */
function stem(term: string): string {
  const short = term
    .replace(/(?:ations?|ments?|ings?|ers?|ed|es|s|e|y|ies)$/, '')
    .replace(/([bdgmnprt])\1$/, '$1'); // `running` is `run`
  return short.length >= 3 ? short : term;
}

/** Whether a word is one the reader would expect a search for this term to find. */
const relates = (word: string, term: string) =>
  [word, stem(word)].some((form) => form.includes(term) || form.startsWith(stem(term)));

/**
 * The terms that no result has. Pagefind doesn't say when it gives up on a word: it drops one it
 * doesn't know, and shortens a misspelt one until something starts the same way, so `lightbx` finds
 * `lights`.
 */
export function missingTerms(query: string, documents: SearchDocument[]): string[] {
  const words = new Set(
    documents.flatMap((doc) => [
      ...matchedWords(doc),
      ...splitWords(doc.meta.title ?? '').map(bare),
    ]),
  );
  return searchTerms(query).filter((term) => ![...words].some((word) => relates(word, term)));
}

function matchedWords(doc: SearchDocument): Set<string> {
  const words = splitWords(doc.content);
  return new Set(
    doc.weighted_locations.map(({ location }) => bare(words[location] ?? '')).filter(Boolean),
  );
}

/** Where in a word the part that was searched for is, so `lint` is at 9 in `@mermaid-lint/cli`. */
function matchedPart(word: string, terms: string[]) {
  const lower = word.toLowerCase();
  // All of `diagram,` but the comma for `diagrams`.
  const part =
    terms.filter((term) => lower.includes(term)).sort((a, b) => b.length - a.length)[0] ??
    bare(word);
  return { start: lower.indexOf(part), length: part.length };
}

/** Joins words into runs, marking the part of each matching word that was searched for. */
function toSegments(words: string[], isMatch: (index: number) => boolean, terms: string[]) {
  const segments: Segment[] = [];
  const add = (text: string, match: boolean) => {
    const last = segments.at(-1);
    if (!text) return;
    if (last?.match === match) last.text += text;
    else segments.push({ text, match });
  };
  words.forEach((word, i) => {
    if (i > 0) add(' ', false);
    if (!isMatch(i)) return add(word, false);
    const { start, length } = matchedPart(word, terms);
    if (!length || start < 0) return add(word, false);
    add(word.slice(0, start), false);
    add(word.slice(start, start + length), true);
    add(word.slice(start + length), false);
  });
  return segments;
}

/** A word of prose, not a path, a package name or code, which is hard to read out of its block. */
const isProse = (word: string) => /^\p{P}*[\p{L}\p{N}'’-]+\p{P}*$/u.test(word) && word[0] !== '@';

const endsSentence = (word: string) => /[.!?:]["'”’)]*$/.test(word);

/** The words from `from` up to `to` that show the best match, starting at a sentence if one is near. */
function passage(
  words: string[],
  from: number,
  to: number,
  matches: Map<number, number>,
  terms: string[],
): Segment[] {
  const found = [...matches.keys()].filter((at) => at >= from && at < to).sort((a, b) => a - b);
  // The stretch with the most different words matched in prose, and then the highest score.
  let best = found[0] ?? from;
  let bestScore = -1;
  for (const start of found) {
    const near = found.filter((at) => at >= start && at < start + PASSAGE_WORDS - LEAD_WORDS);
    const prose = near.map((at) => words[at] ?? '').filter(isProse);
    const different = new Set(prose.map((word) => stem(bare(word)))).size;
    const score = different * 1e9 + near.reduce((sum, at) => sum + (matches.get(at) ?? 0), 0);
    if (score > bestScore) [best, bestScore] = [start, score];
  }

  let start = Math.max(from, best - LEAD_WORDS);
  for (let at = best; at >= start; at--) {
    if (at === from || endsSentence(words[at - 1] ?? '')) {
      start = at;
      break;
    }
  }
  const within = Math.max(0, matchedPart(words[best] ?? '', terms).start);
  while (start < best && words.slice(start, best).join(' ').length + within > LEAD_CHARS) start++;
  // Don't open on a dash or a bullet.
  while (start < best && !bare(words[start] ?? '')) start++;
  const end = Math.min(to, start + PASSAGE_WORDS);
  const shown = words.slice(start, end);
  // A match far into one long word, such as a URL, needs the start of the word cut off.
  const cut = within > LEAD_CHARS;
  if (cut) shown[0] = shown[0]!.slice(within - LEAD_CHARS / 4);
  const segments = toSegments(shown, (i) => matches.has(start + i), terms);
  if (cut || (start > from && !endsSentence(words[start - 1] ?? ''))) {
    segments.unshift({ text: '… ', match: false });
  }
  if (end < to) segments.push({ text: ' …', match: false });
  return segments;
}

/** The line under a title, and the id of the section it's from. */
interface Line {
  text: Segment[];
  section?: string;
}

/** Whether a line quotes a code fence or a diagram's arrows, which say little out of their block. */
const isCode = (line: Segment[]) => {
  const text = line.map((segment) => segment.text).join('');
  return text.includes('```') || text.includes('-->');
};

/** Works out what to show for one page. */
export function describeHit(doc: SearchDocument, query: string): SearchHit {
  const terms = searchTerms(query);
  const words = splitWords(doc.content);
  const matches = new Map(
    doc.weighted_locations.map(({ location, balanced_score }) => [location, balanced_score]),
  );
  const matched = matchedWords(doc);
  const isMatchWord = (word: string) => {
    const plain = bare(word);
    return matched.has(plain) || terms.some((term) => plain.startsWith(term));
  };
  /** Marks the matches in text that isn't at a known position, such as the title. */
  const mark = (text = '') => {
    const textWords = splitWords(text);
    return toSegments(textWords, (i) => isMatchWord(textWords[i] ?? ''), terms);
  };
  /** The part of such text that shows the match, for text that may be longer than its line. */
  const excerpt = (text = '') => {
    const textWords = splitWords(text);
    const at = new Map(textWords.flatMap((word, i) => (isMatchWord(word) ? [[i, 1]] : [])));
    return passage(textWords, 0, textWords.length, at, terms);
  };
  const hasMatch = (segments: Segment[]) => segments.some(({ match }) => match);

  const headings = doc.anchors
    .filter(({ element, text }) => /^h[2-6]$/.test(element) && text?.trim())
    .sort((a, b) => a.location - b.location);
  const sections = headings
    .map((heading, i) => {
      const end = headings[i + 1]?.location ?? words.length;
      const textStart = Math.min(heading.location + splitWords(heading.text!).length, end);
      let score = 0;
      for (const [at, value] of matches) if (at >= heading.location && at < end) score += value;
      return { heading, textStart, end, score };
    })
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score);

  const title = mark(doc.meta.title);

  /**
   * The section whose heading has every word that the page's title doesn't, so `tables` and
   * `markdown tables` both find the Markdown page's "Tables".
   */
  const namedSection = () => {
    const says = (text = '', term: string) =>
      splitWords(text).some((word) =>
        [term, stem(term)].some((start) => bare(word).startsWith(start)),
      );
    const rest = terms.filter((term) => !says(doc.meta.title, term));
    if (!rest.length) return undefined;
    return headings.find(({ text }) => rest.every((term) => says(text, term)));
  };

  /** The first of these to show a match: what the page is about, then what it says. */
  const why = (): Line => {
    const introStart = doc.anchors.find(({ id }) => id === PAGE_TEXT_ID)?.location ?? 0;
    const introEnd = headings[0]?.location ?? words.length;
    const lines: Line[] = [
      { text: excerpt(doc.meta.description) },
      { text: passage(words, introStart, introEnd, matches, terms) },
      ...sections.flatMap(({ heading, textStart, end }) => [
        { text: passage(words, textStart, end, matches, terms), section: heading.id },
        { text: excerpt(heading.text), section: heading.id },
      ]),
    ].filter(({ text }) => hasMatch(text));
    return lines.find(({ text }) => !isCode(text)) ?? lines[0] ?? { text: [] };
  };

  const named = namedSection();
  let line: Line = { text: [] };
  if (named) line = { text: excerpt(named.text), section: named.id };
  else if (!hasMatch(title)) line = why();
  // These pages are looked things up in, so a result opens at the section that matched.
  const url = line.section ? `${doc.url}#${line.section}` : doc.url;
  return { url, title, text: line.text };
}

const ENTITIES: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };
const escapeHtml = (text: string) => text.replace(/[&<>"]/g, (character) => ENTITIES[character]!);

const segmentsHtml = (segments: Segment[]) =>
  segments
    .map(({ text, match }) => (match ? `<mark>${escapeHtml(text)}</mark>` : escapeHtml(text)))
    .join('');

/**
 * One result, as the `<li>` that src/styles/components/search.css styles. With an `id`, which has to be
 * unique on the page, the rest of the result describes its link, for someone moving from link to link.
 * With `option`, which needs an `id`, the link is an option of a listbox, so that it's still a link to a
 * mouse. It leaves the Tab order, because the arrow keys reach it.
 */
export function hitHtml(hit: SearchHit, id?: string, option = false): string {
  // Nothing may come between a listbox and its options.
  const none = option ? ' role="none"' : '';
  const asOption = option ? ` id="${id}" role="option" aria-selected="false" tabindex="-1"` : '';
  const idOf = (part: string) => (id ? ` id="${id}-${part}"` : '');
  const describedBy = id && hit.text.length ? ` aria-describedby="${id}-text"` : '';
  const text = hit.text.length
    ? `<p class="search-text"${none}${idOf('text')}>${segmentsHtml(hit.text)}</p>`
    : '';
  return `
<li class="search-hit"${none}>
  <h3 class="search-title"${none}><a href="${escapeHtml(hit.url)}"${asOption}${describedBy}>${segmentsHtml(hit.title)}</a></h3>
  ${text}
</li>`;
}
