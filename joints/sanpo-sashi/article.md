## Three rails, two tiers

In this *sanpō-sashi* (三方差し), three rails share a height and form a T in plan. The two inline rails meet across a square post. One carries a long stave through the upper mortise; the other has a blind socket for the part of the stave that projects past the post. Inset side tabs and a lower bearing step locate each inline shoulder. The perpendicular branch has a shallow seat and a deep tenon that stops inside the post. Its tenon passes below the stave, so the two do not compete for the same space.

## Lock the branch before closing the inline rails

A recessed *komisen* crosses the lower tenon. Start the branch with its shoulder slightly open, then feed the peg from the bare +X face of the post, narrow end first. The peg’s straight flank bears on the post, and its tapered flank bears on the branch tenon. The last part of the peg’s travel moves the branch inward to close the shoulder. Both ends of the seated peg are below the post faces. Once the inline rails are in place, their shoulders cover both ends of the peg channel.

Seat the stave rail next, then slide the receiving rail over the projecting stave. Two staggered keyways, skewed in opposite directions in plan, are formed by matching cuts in the stave and socket. The two *shachi* wedges enter vertically from above. As they descend, the receiving rail moves inward to close its shoulder gap. The wedge heads remain accessible above the rail. In the web sequence, the branch closes by 0.35 mm as the komisen advances its final 5.35 mm, and the receiving rail closes by 0.45 mm as the wedges descend their final 2.64 mm. These are coordinated movements in the model, not predictions of driving force or wood compression.

## About the demonstration

The wiki shows the centered placement (`mitte`, zero `mittenversatz`) of the collection’s `sanpo-sashi.scad`, in its fully seated pose. The source also offers head-flush and foot-flush positions. In the native CAD, set `unterkante` to `pfosten_hoehe - riegel_hoehe` for head-flush or to zero for foot-flush; the internal tiers retain their margins within the rail band. Use `mittenversatz` to shift the default centered band without replacing the `unterkante` expression.

The CAD reproduces the source’s solid geometry, not the OpenSCAD print layouts or its slider interface. The browser poses and display explosion describe only the exported default size. When resizing, check that the mortises and channels remain clear of one another where intended and that wood remains around them; the OpenSCAD sizing assertions are not enforced in SolidCraft. If the rail band moves, set the saved sections to the new `komisen_z` and `stab_mitte` heights. The demonstration is not a specification for physical fit or structural capacity.

## References

- [MLIT report on evaluating joints in traditional timber construction, PDF page 25](https://www.mlit.go.jp/jutakukentiku/build/content/001480566.pdf#page=25): figures ②-1 and ③-1 show the three-way joint that inspired the source. The small demonstration dimensions are not those of the report.
- [JAANUS — *saoshachitsugi* (竿車知継)](https://projects.mcah.columbia.edu/jaanus/record/saoshachitsugi): describes the long stave and the matching cuts that form the slots for the keys.
- [JAANUS — *sen* (栓)](https://projects.mcah.columbia.edu/jaanus/record/sen): explains the terms *komisen* and *shachisen*.
