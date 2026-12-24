import type { Blockquote, Paragraph } from 'mdast';
import { describe, expect, it } from 'vitest';
import { parseCallout } from './callouts';

const paragraph = (...values: string[]): Paragraph => ({
  type: 'paragraph',
  children: values.map((value) => ({ type: 'text', value })),
});
const quote = (...children: Blockquote['children']): Blockquote => ({
  type: 'blockquote',
  children,
});

describe('parseCallout', () => {
  it.each(['note', 'tip', 'important', 'warning', 'caution'])('reads a %s', (kind) => {
    const callout = parseCallout(quote(paragraph(`[!${kind.toUpperCase()}]\nMind the gap.`)));
    expect(callout?.kind).toBe(kind);
    expect(callout?.children).toEqual([paragraph('Mind the gap.')]);
  });

  it('keeps the blocks after the first paragraph', () => {
    const callout = parseCallout(quote(paragraph('[!TIP]\nFirst.'), paragraph('Second.')));
    expect(callout?.children).toEqual([paragraph('First.'), paragraph('Second.')]);
  });

  it('takes a marker that is a paragraph of its own', () => {
    const callout = parseCallout(quote(paragraph('[!NOTE]'), paragraph('Text.')));
    expect(callout?.children).toEqual([paragraph('Text.')]);
  });

  it.each([
    ['an ordinary quote', quote(paragraph('Just a quote.'))],
    ['an unknown kind', quote(paragraph('[!DANGER]\nText.'))],
    ['text on the marker line', quote(paragraph('[!NOTE] Text.'))],
    ['a marker with nothing after it', quote(paragraph('[!NOTE]'))],
    ['a marker that is not first', quote(paragraph('See [!NOTE]\nText.'))],
  ])('leaves %s alone', (_name, node) => {
    expect(parseCallout(node)).toBeUndefined();
  });
});
