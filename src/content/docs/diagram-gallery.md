---
title: Diagram gallery
description: Fourteen stable Mermaid diagram types, all validated by the lint step and themed for light and dark mode.
order: 2
---

Each diagram below is a plain fenced code block. They all pass `pnpm lint:markdown`.

The gallery sticks to stable diagram types. Mermaid's experimental types (the ones named
`*-beta`, such as `xychart-beta` or `architecture-beta`) fail the lint step's
`mermaid-no-experimental` rule, because their syntax can change in any Mermaid release. C4
diagrams are left out too: Mermaid marks them experimental and hard-codes their colours, so they
ignore the light and dark themes.

## Flowchart

```mermaid
flowchart TD
    Start([Start]) --> Check{Valid?}
    Check -->|Yes| Done([Publish])
    Check -->|No| Fix[Fix the diagram]
    Fix --> Check
```

## Sequence diagram

```mermaid
sequenceDiagram
    participant Author
    participant Linter
    participant Site
    Author->>Linter: Run lint
    Linter-->>Author: Report syntax errors
    Author->>Site: Build and publish
```

## Class diagram

```mermaid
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

```mermaid
stateDiagram-v2
    [*] --> Draft
    Draft --> Review
    Review --> Draft : Changes requested
    Review --> Published : Approved
    Published --> [*]
```

## Entity relationship diagram

```mermaid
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

```mermaid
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

```mermaid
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

```mermaid
pie title Where diagram time goes
    "Writing" : 45
    "Fixing syntax" : 25
    "Reviewing" : 30
```

## User journey

```mermaid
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

```mermaid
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

```mermaid
timeline
    title Docs site milestones
    2024 : Markdown pages
    2025 : Mermaid diagrams : Lint in CI
    2026 : Dark mode : Enlarge view
```

## Quadrant chart

```mermaid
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

```mermaid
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

```mermaid
kanban
  todo[To do]
    a[Draft gallery page]
  doing[In progress]
    b[Fix dark-mode colours]
  done[Done]
    c[Lint diagrams in CI]
```
