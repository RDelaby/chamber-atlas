# Chamber Atlas

[**Open the interactive atlas**](https://rdelaby.github.io/chamber-atlas/)

Explore the [triangle complex](https://rdelaby.github.io/chamber-atlas/#triangle-complex) of a finite plane or complete graph. In the surface examples, each coloured graph gives three moves. Choose a surface, press **1**, **2** or **3**, and follow the numbered tokens and the gold chamber together.

## [Draw your own tree](https://rdelaby.github.io/chamber-atlas/studio/index.html)

Start with **New tree**. Drag three edges from the central dot using Auto. The studio builds the 24 chambers on the torus. Extend one leaf with a new colour, then watch the surface calculation change. Use **Calculation** for the pair orders, object counts, Euler characteristic and orientation test. **Copy link** preserves the tree and selected chamber.

The editor supports up to 32 vertices. A deterministic Schreier–Sims calculation tracks permutation order and word parity. A mixed-radix index lets you visit any chamber without enumerating the group. In regular systems with up to 12,000 chambers, Overview indexes entire two-colour cycles for residues of length at most 18. Larger systems still have exact counts, a local walk and a paged adjacency table. CSV exports the full table up to 12,000 flags and a page above that limit.

The path test distinguishes the full coset geometry from the triangulation obtained by gluing only generator edges. For instance, path 1231 has four chambers at panels missing type A. Path 123121321 has two chamber orbits and four chambers at each panel. In both cases the studio shows all the actual neighbours and reports that the flag complex is not a surface.

## What to try

1. Compare the [path](https://rdelaby.github.io/chamber-atlas/explore/index.html#sphere) and the [star](https://rdelaby.github.io/chamber-atlas/explore/index.html#torus). The same group of order 24 acts on two different surfaces.
2. Follow the [construction](https://rdelaby.github.io/chamber-atlas/maps/index.html) from a pair of incident objects to a dart. Compare the two contacts of a blue disc on the sphere with its three contacts on the torus.
3. Play the tour of the [double star](https://rdelaby.github.io/chamber-atlas/explore/index.html#double). The map tracks each of the 48 triangles as it comes into view. The [flat diagrams](https://rdelaby.github.io/chamber-atlas/diagrams/index.html) show how the incidence and chamber graphs fit together.
4. Open [16 octagons](https://rdelaby.github.io/chamber-atlas/comb/index.html#all) for the eight-vertex comb. Alternate keys 1 and 2, four times each, to walk around one green object. Switch to **Pair** and press 3 to cross into the other octagon.
5. In the [Fano plane](https://rdelaby.github.io/chamber-atlas/fano/index.html), choose three non-collinear points in order and apply triality three times. Follow how the point–line flags change type.
6. Open [AG(2, 3)](https://rdelaby.github.io/chamber-atlas/affine/index.html) and turn off **Labels** to see the plane as drawn on [the title page of the article (p. 379)](https://alco.centre-mersenne.org/item/10.5802/alco.482.pdf#page=2). Start with (8, 3, 1), press 1, then switch to **Close-up** to see the two chambers sharing flags B and C.
7. In the [complete graph](https://rdelaby.github.io/chamber-atlas/complete/index.html), press **T** and **D**. Open **Six chambers** to see how triality and duality act on one triangle. Select a flag to see every chamber containing it.

## The six surface examples

Each edge colour specifies a permutation that swaps the two ends of every edge of that colour. The numbered tokens show the current permutation. A chamber is a mutually incident triple of objects, one of each type. Move i replaces just the object of type i. Every incidence edge is shared by exactly two triangular chambers.

| Permutation graph | Objects | Incidence edges | Chambers | Surface |
| --- | ---: | ---: | ---: | --- |
| Four-vertex path | 14 | 36 | 24 | Sphere |
| Four-vertex star | 12 | 36 | 24 | Torus |
| Double star | 20 | 72 | 48 | Orientable, genus 3 |
| Eight-vertex comb | 48 | 192 | 128 | Orientable, genus 9 |
| Seven-vertex tree | 63 | 252 | 168 | Non-orientable, 23 crosscaps |
| Nine vertices, one cycle | 108 | 648 | 432 | Orientable, genus 55 |

### The eight-vertex comb

The generators are (1 3), (1 4)(3 5) and (1 2)(3 8)(4 7)(5 6). The first two generate a dihedral group of order eight on one row. Conjugating by the third gives an independent copy on the other row. Swapping the rows gives 8 × 8 × 2 chambers.

Index the arrangements of each row by a cycle of length eight. A chamber has coordinates (x,y,s), where s records which row is on top. The first two moves follow the two alternating matchings on the current cycle. The third toggles s. Thus the parity of x + y + s changes at every move, giving a consistent orientation of the triangles. The Euler characteristic is 48 − 192 + 128 = −16.

The 3D view uses a surface in the unit 3-sphere, with complex coordinates (cos(t) exp(ia), sin(t) exp(ib)) satisfying cos²(t) sin(4a) = sin²(t) sin(4b). The level t = π/4 carries the shared sides of the octagons. Stereographic projection and a radial rescaling give the displayed model. A change of foreground uses left multiplication on the chamber labels. This preserves the coloured adjacencies because the moves act on the right.

## Triangle complex

The [Fano plane](fano/index.html), [affine plane](affine/index.html) and [complete graph](complete/index.html) explorers implement [Construction 1 (p. 383)](https://alco.centre-mersenne.org/item/10.5802/alco.482.pdf#page=6) of Rémi Delaby, Dimitri Leemans and Philippe Tranchida, [*Geometries with trialities arising from linear spaces*](https://doi.org/10.5802/alco.482), *Algebraic Combinatorics* **9** (2026), no. 2, 379–402. All three use A = (p, pq), B = (q, qr), C = (r, rp) for an ordered triangle (p, q, r). This identifies A, B and C with the article’s types 0, 2 and 1, respectively. See [Proposition 3.6 (pp. 384–385)](https://alco.centre-mersenne.org/item/10.5802/alco.482.pdf#page=7) for canonical triality and [Proposition 3.14 (p. 390)](https://alco.centre-mersenne.org/item/10.5802/alco.482.pdf#page=13) for the duality criterion for thick linear spaces.

#### The Fano plane and its seven-vertex tree

A chamber is an ordered basis (p,q,r) of the three-dimensional vector space over the field of two elements. The moves replace p by p+r, q by q+p or r by r+q, respectively. There are 7 × 6 × 4 bases. Cyclically permuting the basis entries gives the displayed triality. The octagons are a cut diagram of the surface, and the Fano plane is a separate way to choose the basis.

#### The affine plane and its nine-vertex graph

The opening chamber (8, 3, 1) follows the [illustration on p. 379](https://alco.centre-mersenne.org/item/10.5802/alco.482.pdf#page=2), redrawn as an interactive SVG. Label a point (x, y) by 1 + x + 3y for x, y in {0, 1, 2}. The third point on the line through two points u and v is −u − v modulo 3. Each move replaces one entry with the third point on the line joining it to the preceding entry, in cyclic order. The three pairs of each colour in the graph are the transpositions of that move on the nine positions of an affine frame.

There are 9 × 8 × 6 = 432 ordered frames. The 36 flags of type C give 36 dodecagons in the cut diagram. Every move negates the determinant of (q − p, r − p), so the chambers admit a consistent orientation. After gluing, 108 − 648 + 432 = −108 gives genus 55.

#### The complete graph

For Kₙ, an object is a directed edge with a type. The [chambers in Example 3.1 (p. 383)](https://alco.centre-mersenne.org/item/10.5802/alco.482.pdf#page=6) are ordered triples of distinct vertices. Each incident pair determines its chamber uniquely, so there is no move changing just one object. For n ≥ 4, the incidence graph is connected but the residue of an object consists of n − 2 disjoint edges. See [Proposition 5.5 (p. 397)](https://alco.centre-mersenne.org/item/10.5802/alco.482.pdf#page=20).

Triality sends (p, q, r) to (q, r, p). The duality of [Lemma 3.16 (p. 391)](https://alco.centre-mersenne.org/item/10.5802/alco.482.pdf#page=14) sends it to (q, p, r) by reversing each arrow and interchanging types B and C. For n ≥ 4, Kₙ has no point–line duality. The explorer displays n from 3 to 12, including the exceptional case of K₃. Each set of three vertices gives a six-chamber symmetry orbit.

## Offline use

[Download the source archive](https://github.com/RDelaby/chamber-atlas/archive/refs/heads/main.zip), extract it and open the top-level `index.html`. The site runs without an internet connection or a build step.

The three triangle complexes share triangle.css. The planes use triangle.js and the complete graph uses complete/complete.js. The [silent film](media/ChamberAtlas-Maps.mp4) is a 34-second side-by-side demonstration. The local DM Sans fonts are distributed under the [SIL Open Font License](fonts/DM-Sans/OFL.txt). This licence applies to the font files.
