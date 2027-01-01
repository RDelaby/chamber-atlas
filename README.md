# Groups and Geometry

[**Open the interactive atlas**](https://rdelaby.github.io/chamber-atlas/)

Compare the [triangle complexes](https://rdelaby.github.io/chamber-atlas/#triangle-complex) of the Fano plane and the affine plane AG(2, 3). In the surface examples, each coloured graph gives three moves. Choose a surface, press **1**, **2** or **3**, and follow the numbered tokens and the gold chamber together.

## [From incidence to cosets](https://rdelaby.github.io/chamber-atlas/cosets/index.html)

Choose a base chamber on a rotating cube. [Build the incidence graph](https://rdelaby.github.io/chamber-atlas/cosets/index.html#incidence), [follow the left cosets](https://rdelaby.github.io/chamber-atlas/cosets/index.html#cosets), then [recover the same geometry](https://rdelaby.github.io/chamber-atlas/cosets/index.html#intersections/3) from pairwise intersections. The [optional example with rotations](https://rdelaby.github.io/chamber-atlas/cosets/index.html#intersections/orbits) colours the triangles by chamber orbit. Select a triangle to see the three pairwise intersections and the triple intersection.

[Construct the chamber graph](https://rdelaby.github.io/chamber-atlas/cosets/index.html#chambers) on the cube, then [delete one colour](https://rdelaby.github.io/chamber-atlas/cosets/index.html#chambers/2) to recover the vertices, edges or faces as connected components. Use **Flat graph** to see all 48 chambers at once. In [Stabilizers](https://rdelaby.github.io/chamber-atlas/cosets/index.html#stabilizers) watch the two reflections at the base chamber, then follow their products around the cycle. Each displayed product sends the base chamber to the selected node. The full group acts strictly transitively on chambers. Symmetry numbers are fixed, with 1 the identity. Chamber number i means the image of the chosen base chamber under symmetry i.

The symmetry controls animate the vertices and the selected chamber. Use the slider to pause at a mirror crossing. Open **Step guide** or press **?** for three short explanations based on your current selection. On the [symmetries slide](https://rdelaby.github.io/chamber-atlas/cosets/index.html#cosets), choose **Animate this construction** in the guide to match the vertex, edge and face in turn.

Run `node tests/animation.cjs` for the trajectories and chamber construction, `node tests/motions.cjs` for the axes and mirrors, and `node tests/cosets.cjs` to check the signed coordinate permutations, products, cosets, incidence, rotation subgroup and connected components.

## [Draw your own tree](https://rdelaby.github.io/chamber-atlas/studio/index.html)

Start with **New tree**. Drag three edges from the central dot using Auto. The studio builds the 24 chambers on the torus. Extend one leaf with a new colour, then watch the surface calculation change. Use **Calculation** for the pair orders, object counts, Euler characteristic and orientation test. **Copy link** preserves the tree and selected chamber.

The editor supports up to 32 vertices. A deterministic Schreier–Sims calculation tracks permutation order and word parity. A mixed-radix index lets you visit any chamber without enumerating the group. In regular systems with up to 12,000 chambers, Overview indexes entire two-colour cycles for residues of length at most 18. Larger systems still have exact counts, a local walk and a paged adjacency table. CSV exports the full table up to 12,000 flags and a page above that limit.

The path test distinguishes the full coset geometry from the triangulation obtained by gluing only generator edges. For instance, path 1231 has four chambers at panels missing type A. Path 123121321 has two chamber orbits and four chambers at each panel. In both cases the studio shows all the actual neighbours and reports that the flag complex is not a surface.

## [PR graph studio](https://rdelaby.github.io/chamber-atlas/pr/index.html)

Draw three matchings on up to 12 vertices or enter disjoint transpositions directly. Different colours may join the same pair. Loops are implicit fixed points. The input may be disconnected. Select an analysis test for details, or choose a node in the diagram to examine its residue. **Group** includes GAP input. **Correlations** shows which permutations of the types lift. **Save drawing** keeps a draft. **Export** downloads the drawing, tests and computed groups in JSON. **Open JSON** reads drawings and reports of up to 2 MB. It validates the graph and runs the tests again, ignoring any stored results.

Try [the affine plane](https://rdelaby.github.io/chamber-atlas/pr/#example=affine) and [the Fano plane](https://rdelaby.github.io/chamber-atlas/pr/#example=fano) to compare their correlations. In [the A₅ example](https://rdelaby.github.io/chamber-atlas/pr/#example=ft) select **Residues** to see chambers outside the base orbit. In [the GL(2, 3) example](https://rdelaby.github.io/chamber-atlas/pr/#example=kernel) the kernel has order two. The faithful quotient acts regularly on the 24 chambers of the tetrahedron. Run `node tests/pr.cjs` to check the examples and GAP permutation formatting.

The objects of type i are left cosets of Hᵢ, the group generated by the other two involutions. The test for the intersection property compares all standard subgroup intersections. The flag-transitivity test counts all chambers in a rank-two residue, then compares the total with the size of the base chamber orbit. This catches pairwise incident triples without a common representative. Type sizes, panel sizes and [Buekenhout labels](https://docs.magma-maths.org/Geometry/IncidenceGeometry/diagram.html) come from actual incidences. Primitivity refers to the given representation on graph vertices.

For regular hypertopes, the quotient G/K by the kernel on objects is regular on chambers. For each permutation π of types, pair each generator with its proposed image on a disjoint copy of the vertices, and adjoin K × K. The resulting group has order |G||K| exactly when π induces an automorphism of G/K. These accepted permutations give the complement in Cor. No enumeration of the chambers is required.

For non-thin systems, a separate exact search for automorphisms of the incidence graph runs for up to two seconds and at most 820 objects, subject to a work budget. If the search is incomplete the result explicitly gives a certified subgroup. The subsequent orbit check under the full type-preserving group has a separate bound of 100,000 chambers, 4 million generator applications and 300 ms. The generated group still has its own exact flag-transitivity test. In the hosted studio a new edit cancels the last worker, and a seven-second timeout guards each job.

A name such as Sₙ, PSL(3, 2), AGL(2, 3) or M₁₂ requires a structural certificate. Otherwise use the exact permutations, order and subgroup description. The report uses zero-based arrays, with move words written using 1, 2, 3. Large correlation orders are exported as decimal strings.

## What to try

1. Compare the [path](https://rdelaby.github.io/chamber-atlas/explore/index.html#sphere) and the [star](https://rdelaby.github.io/chamber-atlas/explore/index.html#torus). The same group of order 24 acts on two different surfaces.
2. Follow the [construction](https://rdelaby.github.io/chamber-atlas/maps/index.html) from a pair of incident objects to a dart. Compare the two contacts of a blue disc on the sphere with its three contacts on the torus.
3. Play the tour of the [double star](https://rdelaby.github.io/chamber-atlas/explore/index.html#double). The map tracks each of the 48 triangles as it comes into view. The [flat diagrams](https://rdelaby.github.io/chamber-atlas/diagrams/index.html) show how the incidence and chamber graphs fit together.
4. Open [16 octagons](https://rdelaby.github.io/chamber-atlas/comb/index.html#all) for the eight-vertex comb. Alternate keys 1 and 2, four times each, to walk around one green object. Switch to **Pair** and press 3 to cross into the other octagon.
5. In the [Fano plane](https://rdelaby.github.io/chamber-atlas/fano/index.html), choose three non-collinear points in order and apply triality three times. Follow how the point–line flags change type.
6. Open [AG(2, 3)](https://rdelaby.github.io/chamber-atlas/affine/index.html) and turn off **Labels** to see the plane as drawn on [the title page of the article (p. 379)](https://alco.centre-mersenne.org/item/10.5802/alco.482.pdf#page=2). Start with (8, 3, 1), press 1, then switch to **Close-up** to see the two chambers sharing flags B and C.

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

The 3D view uses a surface in the unit 3-sphere, with complex coordinates (cos(t) exp(ia), sin(t) exp(ib)) satisfying cos²(t) sin(4a) = sin²(t) sin(4b). The level t = π/4 carries the shared sides of the octagons. Stereographic projection and a radial rescaling give the displayed model. The projection stays fixed during a walk. Dashed segments show where an adjacent chamber edge passes behind a handle. Press **F** to rotate the surface towards the selected chamber without changing the chamber labels or zoom.

## Triangle complex

The [Fano plane](fano/index.html) and [affine plane](affine/index.html) explorers implement [Construction 1 (p. 383)](https://alco.centre-mersenne.org/item/10.5802/alco.482.pdf#page=6) of Rémi Delaby, Dimitri Leemans and Philippe Tranchida, [*Geometries with trialities arising from linear spaces*](https://doi.org/10.5802/alco.482), *Algebraic Combinatorics* **9** (2026), no. 2, 379–402. Both use A = (p, pq), B = (q, qr), C = (r, rp) for an ordered triangle (p, q, r). This identifies A, B and C with the article’s types 0, 2 and 1, respectively. See [Proposition 3.6 (pp. 384–385)](https://alco.centre-mersenne.org/item/10.5802/alco.482.pdf#page=7) for canonical triality and [Proposition 3.14 (p. 390)](https://alco.centre-mersenne.org/item/10.5802/alco.482.pdf#page=13) for the duality criterion for thick linear spaces.

#### The Fano plane and its seven-vertex tree

A chamber is an ordered basis (p,q,r) of the three-dimensional vector space over the field of two elements. The moves replace p by p+r, q by q+p or r by r+q, respectively. There are 7 × 6 × 4 bases. Cyclically permuting the basis entries gives the displayed triality. The octagons are a cut diagram of the surface, and the Fano plane is a separate way to choose the basis.

#### The affine plane and its nine-vertex graph

The opening chamber (8, 3, 1) follows the [illustration on p. 379](https://alco.centre-mersenne.org/item/10.5802/alco.482.pdf#page=2), redrawn as an interactive SVG. Label a point (x, y) by 1 + x + 3y for x, y in {0, 1, 2}. The third point on the line through two points u and v is −u − v modulo 3. Each move replaces one entry with the third point on the line joining it to the preceding entry, in cyclic order. The three pairs of each colour in the graph are the transpositions of that move on the nine positions of an affine frame.

There are 9 × 8 × 6 = 432 ordered frames. The 36 flags of type C give 36 dodecagons in the cut diagram. Every move negates the determinant of (q − p, r − p), so the chambers admit a consistent orientation. After gluing, 108 − 648 + 432 = −108 gives genus 55.

## Offline use

[Download the source archive](https://github.com/RDelaby/chamber-atlas/archive/refs/heads/main.zip), extract it and open the top-level `index.html`. The site runs without an internet connection or a build step.

The two planes share `triangle.css` and `triangle.js`. The [silent film](media/ChamberAtlas-Maps.mp4) is a 34-second side-by-side demonstration. The local DM Sans fonts are distributed under the [SIL Open Font License](fonts/DM-Sans/OFL.txt). This licence applies to the font files.
