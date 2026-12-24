import type { Blockquote, Paragraph, PhrasingContent } from 'mdast';
import type { MdastPluginDefinition } from 'satteri';

// Callouts, written the way GitHub writes them, so the same Markdown reads right on GitHub too:
//
//   > [!NOTE]
//   > Text of the note.
//
// The kinds are GitHub's five. Styles are in src/styles/components/callout.css.

const KINDS = ['note', 'tip', 'important', 'warning', 'caution'] as const;
type Kind = (typeof KINDS)[number];

const isKind = (value: string): value is Kind => (KINDS as readonly string[]).includes(value);

/** The first line of a callout, such as `[!NOTE]`, with nothing else on the line. */
const MARKER = /^\[!([a-z]+)\][ \t]*(?:\r?\n|$)/i;

/** An element with these children, as an mdast node that becomes that HTML element. */
function element(
  tagName: string,
  properties: Record<string, string>,
  children: readonly unknown[],
): Paragraph {
  return {
    type: 'paragraph',
    children: children as Paragraph['children'],
    // `hName` and `hProperties` are how mdast names the HTML element a node becomes. Their types
    // come from mdast-util-to-hast, which this project does not install.
    data: { hName: tagName, hProperties: properties } as Paragraph['data'],
  };
}

/**
 * The kind and content of a quote that is a callout, or nothing for an ordinary quote. As on
 * GitHub, the marker has to be alone on the first line, with text after it.
 */
export function parseCallout(
  quote: Readonly<Blockquote>,
): { kind: Kind; children: Blockquote['children'] } | undefined {
  const [paragraph, ...blocks] = quote.children;
  if (paragraph?.type !== 'paragraph') return;
  const [marker, ...inline] = paragraph.children;
  if (marker?.type !== 'text') return;

  const match = MARKER.exec(marker.value);
  const kind = match?.[1]?.toLowerCase();
  if (!match || !kind || !isKind(kind)) return;

  const text = marker.value.slice(match[0].length);
  // Two spaces at the end of the marker's line make a hard break. Anything else there is text on
  // the same line, which GitHub does not treat as a callout.
  if (!match[0].endsWith('\n') && inline.length > 0 && inline.shift()?.type !== 'break') return;

  const rest: PhrasingContent[] = text ? [{ type: 'text', value: text }, ...inline] : inline;
  const children: Blockquote['children'] =
    rest.length > 0 ? [{ type: 'paragraph', children: rest }, ...blocks] : blocks;
  return children.length > 0 ? { kind, children } : undefined;
}

/** Turns `> [!NOTE]` quotes into `<div class="callout" role="note" data-callout="note">`. */
export function satteriCalloutsPlugin(): MdastPluginDefinition {
  return {
    name: 'callouts',
    blockquote(node) {
      const callout = parseCallout(node);
      if (!callout) return;
      const { kind, children } = callout;
      const title = kind[0]!.toUpperCase() + kind.slice(1);
      // A note, not an <aside>: that is a landmark, and a page with two tips would have two
      // landmarks of the same name. The title is the note's name, so it is hidden from assistive
      // tech, which would otherwise read it twice.
      const properties = {
        class: 'callout',
        role: 'note',
        'data-callout': kind,
        'aria-label': title,
      };
      return element('div', properties, [
        element('p', { class: 'callout-title', 'aria-hidden': 'true' }, [
          { type: 'text', value: title },
        ]),
        element('div', { class: 'callout-body' }, children),
      ]);
    },
  };
}
