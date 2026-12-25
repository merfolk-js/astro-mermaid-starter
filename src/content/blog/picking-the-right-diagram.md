---
title: "Picking the right diagram"
description: "The last part of the series: four kinds of diagram, and one question each to tell which of them your page needs."
pubDate: 2026-11-23
author: The docs team
tags: [diagrams, series]
series:
  name: Mermaid by example
  part: 5
---

Four posts, four kinds of diagram. This last one is a short way to choose between them.

## One question each

Ask what the reader is trying to find out, and the kind of diagram follows.

```mermaid caption="what the reader wants to know decides the kind of diagram"
flowchart TD
    accTitle: Choosing a kind of diagram from the reader's question
    start{"What does the<br>reader ask?"}
    start -- "What do I do?" --> flow["Flowchart"]
    start -- "Who does it,<br>and when?" --> seq["Sequence<br>diagram"]
    start -- "What can<br>happen next?" --> state["State<br>diagram"]
    start -- "What is<br>stored?" --> entity["Entity<br>diagram"]
```

## When none of them fits

Mermaid draws more kinds than these four: timelines, pie charts, class diagrams and others. The
same test applies to all of them. If you can't say in one sentence what a reader should see in the
diagram, it isn't ready, whatever kind it is.

And some pages need no diagram. A table or two plain sentences are often the better answer.
