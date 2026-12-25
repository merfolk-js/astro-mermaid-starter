---
title: "Entity diagrams: how data fits together"
description: "An entity relationship diagram shows the things a system stores and how many of each belong to another. It is the quickest way to explain a data model."
pubDate: 2026-11-19
author: The docs team
tags: [diagrams, series]
series:
  name: Mermaid by example
  part: 4
---

The first three posts drew things that happen. This one draws things that are: the records a
system keeps, and how they relate.

## Things and how many

Each box is a kind of record. The line between two boxes says how many of one go with the other:
the forked end means "many", and the plain bar means "one".

```mermaid caption="a post has one author and any number of tags, and may belong to one series"
erDiagram
    accTitle: How the blog's posts, tags and series relate
    AUTHOR ||--o{ POST : writes
    POST }o--o{ TAG : "is tagged"
    SERIES |o--o{ POST : "has as a part"
    POST {
        string title
        date pubDate
        boolean draft
    }
    SERIES {
        string name
    }
```

## When to reach for one

Use one to explain a database, an API's objects, or a file format with parts that refer to each
other. List only the fields a reader needs to follow the text. The full list belongs in a
reference table.
