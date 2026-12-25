---
title: "Sequence diagrams: who talks to whom"
description: "A sequence diagram puts each part of a system in a column and time on the way down, so the order of messages is plain to see."
pubDate: 2026-11-12
author: The docs team
tags: [diagrams, series]
series:
  name: Mermaid by example
  part: 2
---

A flowchart shows what happens. A sequence diagram shows who does it, and in what order.

## Columns and messages

Each participant gets a column. Arrows between the columns are messages, read from the top down. A
dashed arrow is an answer.

```mermaid caption="a page asks for search results only once the reader types, and gets them back"
sequenceDiagram
    accTitle: A reader searching the docs
    participant Reader
    participant Page
    participant Index as Search index
    Reader->>Page: Opens the search box
    Page->>Index: Loads the index
    Index-->>Page: Index ready
    Reader->>Page: Types a word
    Page->>Index: Looks the word up
    Index-->>Page: Matching pages
    Page-->>Reader: Shows the results
```

## When to reach for one

Use one when the order matters and more than two things take part: a sign-in, a request through a
few services, a build handing work from one tool to the next.

Keep it to four or five participants. Past that, the columns get too narrow to read on a phone, and
it is usually two diagrams anyway.
