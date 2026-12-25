// A post's rendered HTML, made into HTML for a feed reader: no scripts, styles or buttons, code
// blocks as plain code, each diagram as a link to the post above its caption, and every address
// absolute. It works on the tree, so it never has to guess where an element ends.
import { feedFigure } from '@merfolk-js/astro-mermaid-kit/feed';
import type { Element, ElementContent, RootContent } from 'hast';
import { fromHtml } from 'hast-util-from-html';
import { toHtml } from 'hast-util-to-html';

/** Elements that only work on the site. */
const DROPPED = new Set(['script', 'style', 'link', 'button']);
/** Properties, by their hast names, that hold one address. */
const ADDRESSES = ['href', 'src', 'poster', 'cite'];

const element = (tagName: string, children: ElementContent[]): Element => ({
  type: 'element',
  tagName,
  properties: {},
  children,
});

const hasClass = (node: Element, name: string): boolean =>
  Array.isArray(node.properties.className) && node.properties.className.includes(name);

const textOf = (node: ElementContent): string => {
  if (node.type === 'text') return node.value;
  return node.type === 'element' ? node.children.map(textOf).join('') : '';
};

/** Every element at or under `node` that passes `test`, outermost only: a match is not searched. */
function findAll(node: Element, test: (node: Element) => boolean): Element[] {
  if (test(node)) return [node];
  return node.children.flatMap((child) => (child.type === 'element' ? findAll(child, test) : []));
}

/**
 * An Expressive Code block as `<pre><code>` with its lines as text, after its file name or
 * terminal title if it has one. Line numbers and colours are left behind. Added and removed lines
 * start with `+ ` and `- `, since their tint is all that says which is which.
 */
function codeBlock(block: Element): Element[] {
  const [pre] = findAll(block, (node) => node.tagName === 'pre');
  if (!pre) return [];
  const [title] = findAll(block, (node) => hasClass(node, 'title'));
  const lines = findAll(pre, (node) => hasClass(node, 'ec-line')).map((line) => ({
    sign: hasClass(line, 'ins') ? '+' : hasClass(line, 'del') ? '-' : '',
    // An empty line is drawn as a line break, which the join below supplies.
    text: findAll(line, (node) => hasClass(node, 'code'))
      .map(textOf)
      .join('')
      .replace(/\n$/, ''),
  }));
  const isDiff = lines.some(({ sign }) => sign);
  const value = lines
    .map(({ sign, text }) => {
      if (!isDiff) return text;
      const prefix = `${sign || ' '} `;
      return text ? prefix + text : prefix.trim();
    })
    .join('\n');
  const code = element('code', [{ type: 'text', value }]);
  const language = pre.properties.dataLanguage;
  if (typeof language === 'string') code.properties.className = [`language-${language}`];
  const name = title ? textOf(title) : '';
  return [
    ...(name ? [element('p', [element('strong', [{ type: 'text', value: name }])])] : []),
    element('pre', [code]),
  ];
}

/** Drops what a feed reader has no use for from an element's properties, and resolves addresses. */
function cleanProperties(node: Element, postUrl: string): void {
  const { properties } = node;
  const absolute = (address: string) => {
    if (!URL.canParse(address, postUrl)) {
      throw new Error(`The post ${postUrl} has an address that is not a URL: "${address}"`);
    }
    return new URL(address, postUrl).href;
  };
  for (const name of Object.keys(properties)) {
    // `on…` covers event handlers, which hast names `onClick` or, when unknown, `onfoo`.
    if (/^(data[A-Z-]|aria[A-Z]|on)/.test(name) || ['style', 'role', 'tabIndex'].includes(name)) {
      delete properties[name];
    }
  }
  const { className } = properties;
  const languages =
    node.tagName === 'code' && Array.isArray(className)
      ? className.filter((name) => String(name).startsWith('language-'))
      : [];
  if (languages.length > 0) properties.className = languages;
  else delete properties.className;

  for (const name of ADDRESSES) {
    const value = properties[name];
    if (typeof value === 'string') properties[name] = absolute(value);
  }
  if (typeof properties.srcSet === 'string') {
    properties.srcSet = properties.srcSet
      .split(',')
      .map((candidate) => {
        const [address = '', ...descriptor] = candidate.trim().split(/\s+/);
        return [absolute(address), ...descriptor].join(' ');
      })
      .join(', ');
  }
}

async function clean(nodes: RootContent[], postUrl: string): Promise<ElementContent[]> {
  const out: ElementContent[] = [];
  for (let i = 0; i < nodes.length; i++) {
    const node = nodes[i]!;
    if (node.type === 'text') out.push(node);
    if (node.type !== 'element' || DROPPED.has(node.tagName) || node.properties.hidden) continue;

    if (hasClass(node, 'expressive-code')) {
      out.push(...codeBlock(node));
    } else if (hasClass(node, 'mermaid-figure')) {
      // The kit's link to the post, in place of a diagram that only a browser can draw. The kit
      // leaves the caption, the figure's next sibling, to the caller.
      const link = await feedFigure(node, { url: postUrl, mode: 'link' });
      let next = i + 1;
      while (nodes[next]?.type === 'text' && !textOf(nodes[next] as ElementContent).trim()) next++;
      const caption = nodes[next];
      const children = await clean(link, postUrl);
      if (caption?.type === 'element' && hasClass(caption, 'mermaid-caption')) {
        children.push(element('figcaption', await clean(caption.children, postUrl)));
        i = next;
      }
      out.push(element('figure', children));
    } else {
      node.children = await clean(node.children, postUrl);
      cleanProperties(node, postUrl);
      out.push(node);
    }
  }
  return out;
}

/** The feed's HTML for a post: `html` as the post renders it, `postUrl` its absolute address. */
export async function feedHtml(html: string, postUrl: string): Promise<string> {
  const tree = fromHtml(html, { fragment: true });
  tree.children = await clean(tree.children, postUrl);
  return toHtml(tree).trim();
}

/** The paragraph that opens a covered post's feed text: its share image. */
export function coverHtml(src: string, alt: string): string {
  return toHtml(element('p', [{ ...element('img', []), properties: { src, alt } }]));
}
