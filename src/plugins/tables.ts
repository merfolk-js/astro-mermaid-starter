import type { Element, ElementContent } from 'hast';
import type { HastPluginDefinition } from 'satteri';

/** The text inside an element, without its markup. */
function textOf(node: ElementContent): string {
  if (node.type === 'text') return node.value;
  return node.type === 'element' ? node.children.map(textOf).join('') : '';
}

/**
 * Wraps every Markdown table in `<div class="table-scroll">`, so a table wider than the text
 * scrolls sideways in its own box instead of widening the page. The box can take focus, so it
 * scrolls from the keyboard, and is named for assistive tech. A group, not a region: that is a
 * landmark, and a page with two tables would have two of the same name. Styles are in
 * src/styles/global.css.
 */
export function satteriTablesPlugin(): HastPluginDefinition {
  return {
    name: 'tables',
    element: {
      filter: ['table'],
      visit(node) {
        return {
          type: 'element',
          tagName: 'div',
          properties: {
            className: ['table-scroll'],
            role: 'group',
            ariaLabel: 'Table',
            tabIndex: 0,
          },
          children: [node],
        } satisfies Element;
      },
    },
  };
}

/**
 * Names the checkbox of each task-list item (`- [x] Done`) after the item's text. Markdown draws
 * the checkbox with no label, which leaves assistive tech with "checkbox, checked" and no clue
 * what is.
 */
export function satteriTaskListsPlugin(): HastPluginDefinition {
  return {
    name: 'task-lists',
    element: {
      filter: ['li'],
      visit(node) {
        const classes = node.properties.className;
        if (!Array.isArray(classes) || !classes.includes('task-list-item')) return;
        const label = node.children.map(textOf).join('').trim();
        return {
          ...node,
          children: node.children.map((child) =>
            child.type === 'element' && child.tagName === 'input'
              ? { ...child, properties: { ...child.properties, ariaLabel: label } }
              : child,
          ),
        } satisfies Element;
      },
    },
  };
}
