/**
 * "On this page": marks the section being read, and runs the bar that holds
 * the list below the `lg` breakpoint. Without JavaScript the bar is a plain
 * <details> and both lists are plain links, so nothing depends on this script.
 *
 * Expected markup (see DocPage.astro and TableOfContents.astro): one or more
 * `nav[data-toc]` lists of `a[href^="#"]`, and optionally a `details[data-toc-bar]`
 * holding one of them, with a `[data-toc-current]` element in its summary.
 *
 * - The link to the current section gets `aria-current="true"` in every list,
 *   and the bar's summary shows that section's name (above the first one, the
 *   text it was built with).
 * - The bar closes when a link in it is followed, on Escape (focus returns to
 *   the summary) and on a click outside it.
 */

/** A heading's id and the distance from the top of the viewport to its top edge. */
export interface HeadingPosition {
  id: string;
  top: number;
}

/**
 * The id of the section being read: the last heading whose top edge is at or
 * above `line`, a distance from the top of the viewport. `headings` are in
 * document order. Undefined above the first heading.
 */
export function currentHeading(
  headings: readonly HeadingPosition[],
  line: number,
): string | undefined {
  let current: string | undefined;
  for (const { id, top } of headings) {
    if (top > line) break;
    current = id;
  }
  return current;
}

/** A link's text, without decoration hidden from assistive tech (such as a leading `#`). */
function linkText(link: HTMLAnchorElement): string {
  const copy = link.cloneNode(true) as HTMLAnchorElement;
  for (const hidden of copy.querySelectorAll('[aria-hidden="true"]')) hidden.remove();
  return copy.textContent.trim();
}

/** How far below the top of the viewport a heading counts as reached: the bar plus some air. */
const READING_LINE = 96;

/** Wires up the lists and the bar on the page. Does nothing on a page without a list. */
export function initToc() {
  const links = [...document.querySelectorAll<HTMLAnchorElement>('nav[data-toc] a[href^="#"]')];
  if (links.length === 0) return;

  const idOf = (link: HTMLAnchorElement) => decodeURIComponent(link.hash.slice(1));
  const headings = [...new Set(links.map(idOf))]
    .map((id) => document.getElementById(id))
    .filter((heading) => heading !== null);

  const bar = document.querySelector<HTMLDetailsElement>('details[data-toc-bar]');
  const summary = bar?.querySelector('summary');
  const label = bar?.querySelector('[data-toc-current]');
  // What the bar shows above the first heading: the text it was built with, the page's title.
  const fallback = label?.textContent.trim() ?? '';

  let shown: string | undefined | null = null;
  const update = () => {
    const page = document.documentElement;
    const atEnd = window.scrollY + window.innerHeight >= page.scrollHeight - 2;
    const current =
      // At the end of the page a short last section never reaches the line.
      atEnd && window.scrollY > 0
        ? headings.at(-1)?.id
        : currentHeading(
            headings.map((heading) => ({
              id: heading.id,
              top: heading.getBoundingClientRect().top,
            })),
            READING_LINE,
          );
    if (current === shown) return;
    shown = current;

    let text = '';
    for (const link of links) {
      if (idOf(link) === current) {
        link.setAttribute('aria-current', 'true');
        text = linkText(link);
      } else {
        link.removeAttribute('aria-current');
      }
    }
    if (label) label.textContent = text || fallback;
  };

  let queued = false;
  const queueUpdate = () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => {
      queued = false;
      update();
    });
  };
  window.addEventListener('scroll', queueUpdate, { passive: true });
  window.addEventListener('resize', queueUpdate, { passive: true });
  // Diagrams and images that finish loading move the headings without a scroll.
  if (typeof ResizeObserver !== 'undefined') new ResizeObserver(queueUpdate).observe(document.body);
  update();

  if (!bar) return;
  bar.addEventListener('click', (event) => {
    if (event.target instanceof Element && event.target.closest('a[href^="#"]')) bar.open = false;
  });
  bar.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && bar.open) {
      bar.open = false;
      summary?.focus();
    }
  });
  document.addEventListener('click', (event) => {
    if (bar.open && event.target instanceof Node && !bar.contains(event.target)) bar.open = false;
  });
}

initToc();
