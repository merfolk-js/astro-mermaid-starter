---
title: Mermaid diagrams
description: Fourteen stable Mermaid diagram types, all validated by the lint step and themed for light and dark mode.
order: 2
group: example
---

Each diagram below is a plain fenced code block with a caption on its opening line. They all pass
`pnpm lint:markdown`.

The gallery sticks to stable diagram types. Mermaid's experimental types (the ones named
`*-beta`, such as `xychart-beta` or `architecture-beta`) fail the lint step's
`mermaid-no-experimental` rule, because their syntax can change in any Mermaid release. C4
diagrams are left out too: Mermaid marks them experimental and hard-codes their colours, so they
ignore the light and dark themes.

## Flowchart

```mermaid caption="fixing a diagram until it can be published"
flowchart TD
    Start([Start]) --> Check{Valid?}
    Check -->|Yes| Done([Publish])
    Check -->|No| Fix[Fix the diagram]
    Fix --> Check
```

## Sequence diagram

```mermaid caption="linting a page before it's published"
sequenceDiagram
    participant Author
    participant Linter
    participant Site
    Author->>Linter: Run lint
    Linter-->>Author: Report syntax errors
    Author->>Site: Build and publish
```

## Class diagram

```mermaid caption="a page and the diagrams it contains"
classDiagram
    class Page {
        +String title
        +String description
        +render()
    }
    class Diagram {
        +String source
    }
    Page "1" --> "*" Diagram : contains
```

## State diagram

```mermaid caption="a page from draft to published"
stateDiagram-v2
    [*] --> Draft
    Draft --> Review
    Review --> Draft : Changes requested
    Review --> Published : Approved
    Published --> [*]
```

## Entity relationship diagram

```mermaid caption="authors, their pages and the diagrams in them"
erDiagram
    AUTHOR ||--o{ PAGE : writes
    PAGE ||--o{ DIAGRAM : contains
    AUTHOR {
        string name
    }
    PAGE {
        string title
        string description
    }
```

## Gantt chart

```mermaid caption="writing, checking and publishing the docs"
gantt
    title Documentation release
    dateFormat YYYY-MM-DD
    axisFormat %b %d
    section Writing
        Draft pages   :a1, 2026-01-05, 5d
        Add diagrams  :a2, after a1, 3d
    section Release
        Lint and build :a3, after a2, 2d
        Publish        :after a3, 1d
```

## Mindmap

Indentation is syntax in a mindmap: each level is one step further in. Labels are plain text and
can contain characters such as `&` and `<`.

```mermaid caption="the parts of a docs site"
mindmap
  root((Docs))
    Authoring
      Markdown
      MDX & components
    Checks
      Lint < build
      Tests
```

## Pie chart

```mermaid caption="how the time spent on a diagram splits up"
pie title Where diagram time goes
    "Writing" : 45
    "Fixing syntax" : 25
    "Reviewing" : 30
```

## User journey

```mermaid caption="how it feels to add and ship a diagram"
journey
    title Adding a diagram
    section Write
        Draft the fence: 4: Author
        Run the linter: 3: Author, Linter
    section Ship
        Review the page: 5: Reviewer
        Publish: 5: Author
```

## Git graph

```mermaid caption="a docs branch merged for a release"
gitGraph
    commit id: "init"
    branch docs
    checkout docs
    commit id: "add diagram"
    commit id: "fix syntax"
    checkout main
    merge docs
    commit id: "release"
```

## Timeline

```mermaid caption="what the docs site gained each year"
timeline
    title Docs site milestones
    2024 : Markdown pages
    2025 : Mermaid diagrams : Lint in CI
    2026 : Dark mode : Enlarge view
```

## Quadrant chart

```mermaid caption="which diagram types are worth the effort"
quadrantChart
    title Diagram types by effort and payoff
    x-axis Low effort --> High effort
    y-axis Low payoff --> High payoff
    quadrant-1 Worth it
    quadrant-2 Quick wins
    quadrant-3 Skip
    quadrant-4 Think twice
    Flowchart: [0.3, 0.8]
    Sequence: [0.5, 0.75]
    Gantt: [0.7, 0.4]
    Pie: [0.15, 0.3]
```

## Requirement diagram

```mermaid caption="a lint rule that verifies a requirement"
requirementDiagram
    requirement valid_diagrams {
        id: 1
        text: Every diagram parses
        risk: high
        verifymethod: test
    }
    element markdownlint_rule {
        type: lint
    }
    markdownlint_rule - verifies -> valid_diagrams
```

## Kanban board

```mermaid caption="documentation tasks by status"
kanban
  todo[To do]
    a[Draft gallery page]
  doing[In progress]
    b[Fix dark-mode colours]
  done[Done]
    c[Lint diagrams in CI]
```
