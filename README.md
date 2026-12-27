# Chamber Atlas

Interactive chamber systems from properly edge-coloured trees. Open [index.html](index.html) after extracting the archive. All the explorers run locally, without a build step or a network connection. On GitHub Pages the publishing source is the repository root.

## What to try

1. Compare the [path](explore/index.html#sphere) and the [star](explore/index.html#torus). The same group of order 24 acts on two different surfaces.
2. Follow the [construction](maps/index.html) from a pair of incident objects to a dart. Compare the two contacts of a blue disc on the sphere with its three contacts on the torus.
3. Play the tour of the [double star](explore/index.html#double). The map tracks each of the 48 triangles as it comes into view. The [flat diagrams](diagrams/index.html) show how the incidence and chamber graphs fit together.
4. Open [16 octagons](comb/index.html#all) for the eight-vertex comb. Alternate keys 1 and 2, four times each, to walk around one green object. Switch to **Pair** and press 3 to cross into the other octagon.
5. In the [Fano plane](fano/index.html), choose three non-collinear points in order and apply triality three times. Follow how the point–line flags change type.

## The five systems

Each tree colour specifies a permutation that swaps the two ends of every edge of that colour. The numbered tokens show the current permutation. A chamber is a mutually incident triple of objects, one of each type. Move i replaces just the object of type i. Every incidence edge is shared by exactly two triangular chambers.

| Tree | Objects | Incidence edges | Chambers | Surface |
| --- | ---: | ---: | ---: | --- |
| Four-vertex path | 14 | 36 | 24 | Sphere |
| Four-vertex star | 12 | 36 | 24 | Torus |
| Double star | 20 | 72 | 48 | Orientable, genus 3 |
| Eight-vertex comb | 48 | 192 | 128 | Orientable, genus 9 |
| Seven-vertex tree | 63 | 252 | 168 | Non-orientable, 23 crosscaps |

### The eight-vertex comb

The generators are (1 3), (1 4)(3 5) and (1 2)(3 8)(4 7)(5 6). The first two generate a dihedral group of order eight on one row. Conjugating by the third gives an independent copy on the other row. Swapping the rows gives 8 × 8 × 2 chambers.

Index the arrangements of each row by a cycle of length eight. A chamber has coordinates (x,y,s), where s records which row is on top. The first two moves follow the two alternating matchings on the current cycle. The third toggles s. Thus the parity of x + y + s changes at every move, giving a consistent orientation of the triangles. The Euler characteristic is 48 − 192 + 128 = −16.

The 3D view uses a surface in the unit 3-sphere, with complex coordinates (cos(t) exp(ia), sin(t) exp(ib)) satisfying cos²(t) sin(4a) = sin²(t) sin(4b). The level t = π/4 carries the shared sides of the octagons. Stereographic projection and a radial rescaling give the displayed model. A change of foreground uses left multiplication on the chamber labels. This preserves the coloured adjacencies because the moves act on the right.

### The seven-vertex tree

A chamber is an ordered basis (p,q,r) of the three-dimensional vector space over the field of two elements. The moves replace p by p+r, q by q+p or r by r+q, respectively. There are 7 × 6 × 4 bases. Cyclically permuting the basis entries gives the displayed triality. The octagons are a cut diagram of the surface, and the Fano plane is a separate way to choose the basis.

## Files

Each explorer contains its own JavaScript and CSS. The [silent film](media/ChamberAtlas-Maps.mp4) is a 34-second side-by-side demonstration. The local DM Sans fonts are distributed under the [SIL Open Font License](font-license.txt).
