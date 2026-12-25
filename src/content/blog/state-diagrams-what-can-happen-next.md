---
title: "State diagrams: what can happen next"
description: "A state diagram lists the states a thing can be in and the moves between them. It answers what can happen next from wherever you are."
pubDate: 2026-11-16
author: The docs team
tags: [diagrams, series]
series:
  name: Mermaid by example
  part: 3
---

Some things are best described by the states they can be in: an order, a pull request, a post.
A state diagram draws those states and the moves between them.

## States and moves

Each box is a state. Each arrow is a move, labelled with what causes it. The filled circle is where
things start, and the ringed one is where they end.

```mermaid caption="a post is a draft until it is published, and can be edited after that"
stateDiagram-v2
    accTitle: The states of a blog post
    [*] --> Draft
    Draft --> Draft: Edit
    Draft --> Published: Remove the draft flag
    Published --> Updated: Edit and set updatedDate
    Updated --> Updated: Edit again
    Published --> [*]: Delete the file
    Updated --> [*]: Delete the file
```

## When to reach for one

Use one when readers ask "what can I do from here?". The diagram shows every move out of a state at
a glance, which a list of rules can't.

If your arrows all point one way and nothing comes back, you have a flowchart. Draw that instead.
