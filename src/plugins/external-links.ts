import type { HastPluginDefinition } from 'satteri';
import { NEW_TAB } from '../lib/new-tab';

/** Whether an href points at another host: an absolute http(s) or protocol-relative URL. */
function isExternalHref(href: string, site: string): boolean {
  return /^(https?:)?\/\//i.test(href) && new URL(href, site).host !== new URL(site).host;
}

/**
 * Open links to other sites in a new tab, without a referrer. It sees the Markdown only: a link in a
 * component takes `NEW_TAB` (src/lib/new-tab.ts).
 */
export function satteriExternalLinksPlugin({ site }: { site: string }): HastPluginDefinition {
  return {
    name: 'external-links',
    element: {
      filter: ['a'],
      visit(node, ctx) {
        const href = node.properties?.href;
        if (typeof href !== 'string' || !isExternalHref(href, site)) return;
        ctx.setProperty(node, 'rel', NEW_TAB.rel.split(' '));
        ctx.setProperty(node, 'target', NEW_TAB.target);
      },
    },
  };
}
