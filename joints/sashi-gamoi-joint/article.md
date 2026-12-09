## A deep lintel into one face of a post

A *sashi-gamoi* is a deep, tenoned head jamb in traditional Japanese timber framing. This example shows only one end: the lintel and post form a T, not a corner with two incoming lintels. The lintel has a long, broad upper tenon and a shorter, narrower lower tier. Both enter a stepped blind mortise, so no tenon emerges from the back of the post. The *komisen*, a separate tapered wooden peg, passes across the post cheeks and through the upper tenon.

## What draws the shoulder shut

Start the lintel straight into its mortise without closing the shoulder gap. Feed the peg narrow end first, with its straight flank toward the shoulder. The straight wall of the post channel supports the peg. Once the slope of the peg meets the matching wall of the tenon channel, further peg travel draws the lintel inward. The post channel has clearance opposite its straight bearing wall; the tenon channel has clearance opposite its sloping bearing wall. Both channels have clearance above and below the peg. The horizontal section shows which walls the peg bears against.

The browser shows the demonstration model at its default size. In the final step it translates the peg and lintel together along perpendicular axes, in the ratio set by the taper. That preserves the nominal contact of the two slopes; driving the peg that last distance with the lintel held back would instead make the solids overlap. These are prescribed rigid translations, not a simulation of driving force, friction, wood compression, or fit.

## About the model

The stepped tenon, matching channels, and one-sided peg taper follow the collection's `sashi-gamoi.scad` demonstration. The native CAD lets you change the sizes and lintel height. A minimum tenon margin applies at both ends of the post, so the same rule covers the middle, head-flush, and foot-flush placements. It also trims a tenon placed very close to a post end, unlike the source's free-height mode. Keep the two mortise tiers blind, the channel inside the upper tenon, and wood around the openings when resizing.

The web poses and saved CAD views are set to the default size. If you move the lintel in CAD, reposition the saved section to the updated peg height (`bolzen_z`). These are demonstration dimensions, not specifications for physical fit or structural capacity.

## References

- [JAANUS — *kamoi* (鴨居)](https://projects.mcah.columbia.edu/jaanus/record/kamoi): describes the *sashigamoi* as a deep head jamb tenoned into posts, with several joint forms.
- [JAANUS — *sen* (栓)](https://projects.mcah.columbia.edu/jaanus/record/sen): explains the use of wooden pins and keys, including *komisen*.
- [Shojo et al., *Study on the Strength Characteristics of the Pegged, Mortise and Tenon Joint in the Sashigamoi Construction Method*](https://www.akashi.ac.jp/library/o7en060000000jxe-att/49_114.pdf): records column-to-lintel T connections with transverse pegs. Its test specimens are not this demonstration geometry.
