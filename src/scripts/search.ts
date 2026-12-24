// The search dialog (src/components/Search.astro). Pagefind supplies the index and the matching, and
// src/lib/search-results.ts decides what each result shows. `pnpm build` makes the index, after the
// site. Nothing is downloaded until someone is about to search.
import { describeHit, hitHtml, missingTerms, type SearchDocument } from '@/lib/search-results';

interface Pagefind {
  init(): Promise<void>;
  options(options: object): Promise<void>;
  search(query: string): Promise<{ results: { score: number; data(): Promise<SearchDocument> }[] }>;
}

const PAGE_SIZE = 6;
const TYPING_PAUSE_MS = 120;
/** One letter matches nearly every page, so wait for a second. */
const MIN_LENGTH = 2;
/** Where there's a mouse, and so a keyboard whose Enter can open a result at once. */
const mouse = matchMedia('(hover: hover) and (pointer: fine)');

const element = <T extends HTMLElement>(id: string) => document.getElementById(id) as T | null;

let loading: Promise<Pagefind> | undefined;
let failures = 0;

/** Gets Pagefind once. After a failure, such as a dropped connection, the next call tries again. */
function load(): Promise<Pagefind> {
  loading ??= (async () => {
    const url = `${import.meta.env.BASE_URL.replace(/\/$/, '')}/pagefind/pagefind.js`;
    // Some browsers remember that an address failed, so another try needs a new one.
    const retry = failures ? `?retry=${failures}` : '';
    const pagefind = (await import(/* @vite-ignore */ url + retry)) as Pagefind;
    // The description is one of the best clues to what a page is about. Pagefind adds a page's
    // first image by itself, and its file name says nothing about the page.
    await pagefind.options({
      ranking: { metaWeights: { title: 5, description: 2, image: 0, image_alt: 0 } },
    });
    await pagefind.init();
    return pagefind;
  })();
  loading.catch(() => {
    loading = undefined;
    failures++;
  });
  return loading;
}

const resultCount = (count: number, more = '') =>
  `${count} ${more}${count === 1 ? 'result' : 'results'}`;

/** Says how many results there are, and which words weren't. */
function summary(query: string, count: number, missing: string[]): string {
  if (count === 0) return `No results for “${query}”. Try fewer words, or a page below.`;
  if (missing.length === 0) return resultCount(count);
  const words = missing.map((word) => `“${word}”`).join(' or ');
  return `Nothing for ${words}. Closest: ${resultCount(count)}.`;
}

function setUp(dialog: HTMLDialogElement): void {
  const open = element<HTMLButtonElement>('search-open')!;
  const input = element<HTMLInputElement>('search-input')!;
  const body = element('search-body')!;
  const status = element('search-status')!;
  const hits = element('search-hits')!;
  const more = element<HTMLButtonElement>('search-more')!;
  const pages = element('search-pages')!;

  /** Describes the input by the count, and says what Enter does where it opens a result. */
  function describeInput(): void {
    const enterOpens = mouse.matches && hits.hasChildNodes();
    const hint = enterOpens ? ' search-enter-hint' : '';
    input.setAttribute('aria-describedby', `search-status${hint}`);
  }

  /** Goes up with each search, so a slow answer to an old one is dropped. */
  let latest = 0;
  /** Goes up each time the dialog closes, so an Enter from before then opens nothing. */
  let closes = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;
  /** Adds the next results to the list. Set by the search that found them. */
  let showMore = async () => {};

  function reset(message = ''): void {
    status.textContent = message;
    hits.replaceChildren();
    describeInput();
    more.hidden = true;
    pages.hidden = false;
  }

  /** True if it drew the results of the latest search. */
  async function search(): Promise<boolean> {
    const query = input.value.trim();
    const current = ++latest;
    if (query.length < MIN_LENGTH) {
      reset();
      return false;
    }
    if (!hits.hasChildNodes()) status.textContent = 'Searching…';
    try {
      const pagefind = await load();
      const found = await pagefind.search(query);
      // Only an image's file name matched if there's no score.
      const results = found.results.filter(({ score }) => score > 0);
      if (current !== latest) return false;

      const fetchPage = (from: number) =>
        Promise.all(results.slice(from, from + PAGE_SIZE).map((result) => result.data()));
      const draw = (documents: SearchDocument[]) =>
        documents
          .map((doc, i) =>
            hitHtml(describeHit(doc, query), `search-hit-${hits.childElementCount + i}`),
          )
          .join('');
      const updateMore = () => {
        const left = results.length - hits.childElementCount;
        more.hidden = left <= 0;
        more.textContent = `Show ${resultCount(Math.min(left, PAGE_SIZE), 'more ')}`;
      };

      const first = await fetchPage(0);
      if (current !== latest) return false;
      hits.innerHTML = draw(first);
      describeInput();
      pages.hidden = results.length > 0;
      status.textContent = summary(query, results.length, missingTerms(query, first));
      body.scrollTop = 0;
      updateMore();
      showMore = async () => {
        const from = hits.childElementCount;
        const next = await fetchPage(from);
        if (current !== latest || hits.childElementCount !== from) return;
        hits.insertAdjacentHTML('beforeend', draw(next));
        updateMore();
        hits.children[from]?.querySelector('a')?.focus();
      };
      return true;
    } catch {
      if (current === latest) reset(FAILED);
      return false;
    }
  }

  function searchSoon(): void {
    clearTimeout(timer);
    timer = setTimeout(() => void search(), TYPING_PAUSE_MS);
  }

  function show(): void {
    if (dialog.open) return;
    dialog.showModal();
    input.focus();
    input.select();
    // A failure is reported when there's something to search for.
    load().catch(() => {});
  }

  /** Every link and button in the results, in order, that can be seen. */
  const stops = () =>
    [...body.querySelectorAll<HTMLElement>('a, button')].filter(
      (stop) => !stop.closest('[hidden]'),
    );

  function onKeydown(event: KeyboardEvent): void {
    const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
    // eslint-disable-next-line baseline-js/use-baseline -- `isComposing` is in every browser; the rule counts the whole of keyboard events, which has newer parts.
    if (!step || event.isComposing || event.altKey || event.ctrlKey || event.metaKey) return;
    const all = stops();
    const at = all.indexOf(document.activeElement as HTMLElement);
    if (at < 0 && step < 0) return;
    event.preventDefault();
    if (at + step < 0) input.focus();
    else all[at + step]?.focus();
  }

  open.addEventListener('click', show);
  // Get ready as soon as someone looks likely to search.
  for (const type of ['pointerenter', 'focus']) {
    open.addEventListener(type, () => void load().catch(() => {}), { once: true });
  }
  document.addEventListener('keydown', (event) => {
    if (event.key.toLowerCase() !== 'k' || !(event.metaKey || event.ctrlKey)) return;
    if (event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (dialog.open) dialog.close();
    else show();
  });

  input.addEventListener('input', searchSoon);
  // An input method takes Enter to accept what it offers, so that Enter mustn't submit. WebKit
  // reports it with only the key code 229.
  input.addEventListener('keydown', (event) => {
    // eslint-disable-next-line baseline-js/use-baseline -- as above
    if (event.key === 'Enter' && (event.isComposing || event.keyCode === 229)) {
      event.preventDefault();
    }
  });
  /** Enter: opens the top result of what was typed, once its results are in. */
  async function openTop(): Promise<void> {
    clearTimeout(timer);
    const typed = input.value;
    const closed = closes;
    // Stop if the results aren't for what was typed, or the reader has since left the input.
    if (!(await search()) || input.value !== typed || document.activeElement !== input) return;
    // Closing and reopening puts focus back, so that has to be checked apart.
    if (closes !== closed || !dialog.open) return;
    const top = hits.querySelector<HTMLAnchorElement>('.search-title a');
    // On a touch screen, moving to the result puts the keyboard away.
    if (mouse.matches) top?.click();
    else top?.focus();
  }
  input.form!.addEventListener('submit', (event) => {
    event.preventDefault();
    void openTop();
  });

  element('search-close')!.addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => closes++);
  dialog.addEventListener('keydown', onKeydown);
  dialog.addEventListener('click', (event) => {
    const target = event.target as HTMLElement;
    // The panel's children cover it, so a click on the dialog itself is one on the backdrop.
    if (target === dialog) return dialog.close();
    if (target === more) return void showMore().catch(() => (status.textContent = FAILED));
    // A result can be on this page, where following it wouldn't close the dialog.
    if (target.closest('a') && !event.metaKey && !event.ctrlKey && !event.shiftKey) dialog.close();
  });
}

const FAILED = import.meta.env.DEV
  ? 'Search needs the full site. Run `pnpm build && pnpm preview` to try it.'
  : 'Search didn’t load. Check your connection and try again, or pick a page.';

const dialog = element<HTMLDialogElement>('search-dialog');
if (dialog) setUp(dialog);
