// What the home page demo shows (HomeDemo.astro): three diagrams with enough
// in them to be worth enlarging, and one Markdown file with a broken diagram
// beside the lint finding for it. The finding is written out here, and
// examples.test.ts runs the real linter over the same file to check it, so the
// page shows what `pnpm lint` would print.

export interface Showcase {
  id: string;
  /** The tab's label. */
  label: string;
  /** What the diagram shows, after the generated part of its caption. */
  caption: string;
  /** The diagram's source. */
  diagram: string;
}

export const SHOWCASES: Showcase[] = [
  {
    id: 'flowchart',
    label: 'Flowchart',
    caption: 'how a diagram gets from Markdown to the reader',
    diagram: `flowchart LR
  subgraph Write
    Page[Markdown or MDX page] --> Fence[mermaid fence]
  end
  subgraph Check
    Fence --> Format[Prettier formats it]
    Format --> Lint{Lint passes?}
    Lint -->|no| Fix[Fix the line it names]
    Fix --> Fence
  end
  subgraph Build
    Lint -->|yes| Figure[Plugin makes a figure]
    Figure --> Caption[Caption and buttons added]
  end
  subgraph Read
    Caption --> Theme[Light or dark colours]
    Theme --> Enlarge[Enlarged view]
    Theme --> Source[Source on request]
  end`,
  },
  {
    id: 'sequence',
    label: 'Sequence',
    caption: 'who does what between a commit and a reader',
    diagram: `sequenceDiagram
  actor Author
  participant Hook as Pre-commit hook
  participant CI
  participant Host
  actor Reader
  Author->>Hook: commit a page
  Hook->>Hook: format and lint the diagrams
  Hook-->>Author: line and column of any error
  Author->>CI: open a pull request
  CI->>CI: lint, build and test the site
  CI-->>Author: checks pass
  Author->>Host: merge and deploy
  Reader->>Host: open the page
  Host-->>Reader: page with themed figures
  Reader->>Reader: enlarge a diagram`,
  },
  {
    id: 'state',
    label: 'State',
    caption: 'the states a page goes through',
    diagram: `stateDiagram-v2
  [*] --> Draft
  Draft --> Checking: commit
  state Checking {
    [*] --> Formatting
    Formatting --> Linting
    Linting --> [*]
  }
  Checking --> Draft: a diagram is broken
  Checking --> Review: all diagrams valid
  Review --> Draft: changes requested
  Review --> Published: merge
  Published --> Draft: edit the page
  Published --> [*]`,
  },
];

/** A Markdown file whose diagram has one bad line, and what the linter reports for it. */
export const LINT_EXAMPLE = {
  /** The file's path, as the terminal pane shows it. */
  file: 'docs/publishing.md',
  lines: [
    '## How a page ships',
    '',
    '```mermaid',
    'flowchart LR',
    '  Write[Write Markdown] --> Lint{Lint}',
    '  Lint -->|valid| Build[Build the site]',
    '  Lint ->|broken| Fix[Fix the diagram]',
    '  Fix --> Lint',
    '```',
  ],
  /** The finding: the bad line and column (1-indexed) and the message. */
  line: 7,
  column: 8,
  message:
    'Expected a line break or `;` or the end of the text, got `-`; links are written like `-->`, `---`, `-.->`, `==>` or `~~~`.',
};
