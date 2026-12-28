---
title: Research
description: Random trees, lattice paths and the analysis of algorithms.
---

## How tall is a typical tree?

<figure class="figure-right">
  <img src="/img/tree.svg" alt="A rooted tree with eight vertices and three levels above the root" width="240" height="140">
  <figcaption>Eight vertices, height three.</figcaption>
</figure>

A tree with $n$ vertices can be almost flat or stretch into a chain of length
$n-1$. Pick a rooted plane tree uniformly at random, though, and its height
is typically of order $\sqrt n$. Four times as many vertices give us roughly
twice the height.

One way to see where the square root comes from is to count trees by size.
Each tree consists of a root and an ordered sequence of smaller trees.
The generating function $T(z)$ therefore satisfies

$$
T(z) = \frac{z}{1-T(z)}, \qquad T(z) = \frac{1-\sqrt{1-4z}}{2}.
$$

I study what happens when we put constraints on the branching, or remove
leaves one layer at a time. Which trees survive longest? How many vertices
remain after the first few rounds?

## Current projects

| Question | Approach |
| --- | --- |
| How fast does a random tree shrink? | Generating functions |
| Where does a random walk first cross a boundary? | Lattice path enumeration |
| How much memory does a search need? | Probabilistic analysis |

## Working together

For a first project, try simulating a thousand trees and plotting the
distribution of their heights. I welcome students who want to start with
an experiment and work towards a proof.
