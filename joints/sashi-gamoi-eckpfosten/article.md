## Two rails, one corner post

A *sashi-gamoi* is a deep head jamb tenoned into posts. This demonstration puts two such rails at the same height on adjacent faces of a square post, rather than forming a one-sided T. Each rail has one long, broad tenon and one short, narrow tenon. Rail A has its long tenon on top; rail B has its long tenon below. This lets the long tenons reach across the middle of the post at different heights. At each tier the short tenon stops before it reaches the other rail’s deep mortise. All four mortises are blind.

Each *komisen* is a separate tapered wooden peg. It enters a free face of the post, crosses its rail’s long tenon, and stops in a blind pocket in the far cheek. The upper section shows peg A and the short tenon of rail B beside it. In the lower tier the arrangement is reversed; the SolidCraft download includes a second section to show it.

## What draws the shoulders closed

The source animation starts both rails straight into their mortises and leaves a small gap at each shoulder. Then both pegs slide in, narrow tips first. Each peg’s straight flank bears against the post; its sloping flank meets the matching wall in the tenon channel. The post channel has relief opposite the straight bearing wall, and the tenon channel has relief opposite the sloping bearing wall. Both have relief above and below the peg.

The final step advances each peg and its rail together. The shoulder gap closes by the peg’s change in width over the remaining peg travel: about 0.44 mm of rail travel for the last 5.265 mm of peg travel at the default size. Driving a peg that last distance with its rail held back would make the modeled solids overlap. The web sequence shows the source’s paired movements, not a simulation of driving force, friction, or wood compression.

## About the model

The geometry, dimensions, and assembly stages follow the collection’s `eckpfosten.scad` printed demonstration. The native CAD has a shared underside parameter (`riegel_unterkante`) for both rails. Set it to zero for foot-flush or to `pfosten_hoehe - riegel_hoehe` for head-flush. The tenons trim to leave an end margin in those placements; unlike the source’s free-height mode, that minimum also applies when the rails are close to but not flush with a post end.

When resizing, check that the four mortises stay separate and blind, that each peg channel stays clear of the neighboring mortise, and that wood remains around the openings. The browser poses and display explosion are for the exported default size only. If the peg heights change in SolidCraft, move the saved section planes to the new `bolzen_a_z` and `bolzen_b_z` heights. These demonstration dimensions are not specifications for physical fit or structural capacity.

## References

- [JAANUS — *kamoi* (鴨居)](https://projects.mcah.columbia.edu/jaanus/record/kamoi): identifies the *sashigamoi* as a deep head jamb with tenoned ends.
- [JAANUS — *sen* (栓)](https://projects.mcah.columbia.edu/jaanus/record/sen): describes wooden pins and keys, including *komisen*. These references explain the terminology, not this demonstration’s exact corner geometry.
