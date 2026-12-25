---
title: "Flowcharts: steps and choices"
description: "The first of five short posts, each on one kind of Mermaid diagram. A flowchart shows steps, and the choices that send a reader one way or another."
pubDate: 2026-11-09
author: The docs team
tags: [diagrams, series]
series:
  name: Mermaid by example
  part: 1
---

This series takes one kind of Mermaid diagram per post, with an example you can copy. It starts
with the one most docs need first: the flowchart.

## Boxes and arrows

A flowchart is boxes joined by arrows. A box in braces is a choice, and each arrow out of it is
labelled with an answer.

```mermaid caption="a choice sends the reader down one of two paths, and one path loops back"
flowchart LR
    accTitle: Deciding whether a change needs a diagram
    change["You change<br>the docs"] --> ask{"Hard to say<br>in a sentence?"}
    ask -- no --> prose["Write the<br>sentence"]
    ask -- yes --> draw["Draw a<br>flowchart"]
    draw --> check{"Fits on<br>a phone?"}
    check -- no --> split["Split it<br>in two"]
    split --> check
    check -- yes --> done["Publish"]
```

## When to reach for one

Use a flowchart for a process with choices in it: a setup guide, a review, a way to decide. If
nothing branches, a numbered list says the same with less to read.

`LR` after `flowchart` runs it left to right. `TD` runs it top down, which suits a long chain on a
narrow screen.
