import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const dist = fileURLToPath(new URL('../../dist/', import.meta.url));

/** Reads a file from the built site, e.g. `readBuilt('docs/diagram-gallery/index.html')`. */
export function readBuilt(file) {
  return fs.readFileSync(path.join(dist, file), 'utf8');
}

/** Every built HTML page, as a path relative to dist/. */
export function builtPages() {
  return fs
    .readdirSync(dist, { recursive: true, encoding: 'utf8' })
    .filter((file) => file.endsWith('.html'))
    .sort();
}

/** The text of every stylesheet a built page links to, joined. */
export function builtStylesheets(html) {
  return [...html.matchAll(/<link rel="stylesheet" href="\/([^"]+\.css)"/g)]
    .map(([, file]) => readBuilt(file))
    .join('\n');
}

/** Counts matches of a global regular expression in `text`. */
export function count(text, pattern) {
  return (text.match(pattern) ?? []).length;
}

/** The raw `data-diagram` attribute values of a page's `pre.mermaid` elements, still HTML-escaped. */
export function diagramAttributes(html) {
  return [...html.matchAll(/<pre class="mermaid" data-diagram="([^"]*)"/g)].map(
    ([, value]) => value,
  );
}

/** Every `<meta>` tag's `content`, keyed by its `property` or `name`, whatever the attribute order. */
export function readMetaTags(html) {
  const tags = {};
  for (const [tag] of html.matchAll(/<meta\b[^>]*>/gs)) {
    // Match up to the quote the attribute opened with, so a value can hold the other quote.
    const key = tag.match(/\b(?:property|name)=(["'])(.+?)\1/)?.[2];
    const value = tag.match(/\bcontent=(["'])(.*?)\1/)?.[2];
    if (key && value !== undefined) tags[key] ??= value;
  }
  return tags;
}

/** The page's `<title>` and its `<link rel="canonical">` address, or undefined where it has none. */
export function readHead(html) {
  return {
    title: html.match(/<title>([^<]*)<\/title>/)?.[1],
    canonical: html
      .match(/<link\b[^>]*\brel=["']canonical["'][^>]*>/)?.[0]
      .match(/\bhref=(["'])(.*?)\1/)?.[2],
  };
}

/** Undoes the HTML escaping Astro applies to text and attribute values. */
export function decodeEntities(text) {
  return text
    .replaceAll('&quot;', '"')
    .replaceAll('&#39;', "'")
    .replaceAll('&#x27;', "'")
    .replaceAll('&lt;', '<')
    .replaceAll('&gt;', '>')
    .replace(/&#x([0-9a-f]+);/gi, (_, code) => String.fromCodePoint(Number.parseInt(code, 16)))
    .replaceAll('&amp;', '&');
}
