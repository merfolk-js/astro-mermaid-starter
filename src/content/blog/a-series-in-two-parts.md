---
title: A series in two parts
description: Some subjects are too long for one post. Give the parts a shared series name, and each one shows where it stands.
pubDate: 2026-12-18
author: The docs team
tags: [series, writing]
series:
  name: Writing a series
  part: 1
cover:
  src: ./covers/series-one.webp
  alt: A solid pink circle joined by a dotted line to an empty green ring.
---

A long post asks a lot of a reader. Two or three shorter ones are easier to start, as long as
nobody gets lost between them. A series keeps them together.

## Naming the parts

Add `series` to each post's frontmatter, with the same `name` in every one and a different `part`:

```yaml
series:
  name: Writing a series
  part: 1
```

There is nothing else to set up. No index file lists the posts, and you can run several series at
once.

## What readers see

This post says "Part 1 of 2", with the series name and a link to the next part, under the byline
and again where the text ends. Its card in a list carries the part number too.

Parts are ordered by `part` and counted from one, so numbering them 10, 20 and 30 leaves room to
slot one in later. Two posts with the same number stop the build. A series with only one built
post shows no box until a second joins it, which means you can publish part one before part two
is ready.

The second half is about [writing parts that stand alone](../a-series-continued/).
