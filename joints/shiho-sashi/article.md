## Four rails at the same height

In this *shihō-sashi* (四方差し, also written *shiho zashi*), four rails meet one square post. Their outside faces line up, but the two long integral staves cross at different heights inside the post. The X pair uses the upper mortise. The Y pair uses the same rail shapes rotated a quarter turn and turned over, putting its stave in the lower mortise. Each long stave extends out of the far side of the post into the opposite rail's blind socket.

On each rail, two side tabs locate the shoulder in shallow post pockets. A central bearing step enters the post in the opposite tier from that rail's stave; it stops short of the perpendicular stave. The [ETH Material Hub specimen](https://materialarchiv.ch/de/ma:procedure_2830f33d-38b4-445a-bbaa-d6b298fa2b81?type=all) shows this arrangement of staggered staves, shoulder details, and wedged receivers.

## Wedges enter from opposite sides

Slide both stave rails through the post before sliding the receivers over their ends. Leave a small gap at each receiving shoulder. Two matching cuts in the stave and socket form each of the staggered, oblique keyways. The upper pair of *shachi* wedges enters tip-first from above; the lower pair enters from below. In the source sequence, both receivers move inward during the final wedge travel. At the default size that is 0.45 mm of axial draw for about 3.10 mm of vertical wedge travel. The playback shows that coordination, not the force or deformation involved in driving the keys.

## About the demonstration

The assembled CAD follows the centered (`mitte`) setting of the collection's `shiho-sashi.scad`. All four wedges are the same untrimmed profile in this setting; their near and far slots differ in position and angle. For the source's foot-flush version, set both `riegel_z` and `keil_unten_ueberstand` to zero in the native CAD. That shortens only the lower heads, leaving the working taper unchanged. Start and seat the lower wedges before setting that assembly down on its support. For head-flush placement, set `riegel_z` to `pfosten_hoehe - riegel_hoehe` and keep the standard wedge projection.

The browser sequence and explosion use the exported default dimensions. The CAD is an illustration, not a cut list or structural specification. When resizing, check the remaining web and the material around the shoulder pockets and wedge slots; the OpenSCAD sizing assertions are not enforced in SolidCraft.

## References

- [ETH Material Hub, *Stabzapfenverbindung vierseitig*, Material-Archiv](https://materialarchiv.ch/de/ma:procedure_2830f33d-38b4-445a-bbaa-d6b298fa2b81?type=all): photographs of the assembled and disassembled specimen, and a description of its crossed staves, shoulder details, and hardwood wedges.
- [JAANUS, *saoshachitsugi* (竿車知継)](https://projects.mcah.columbia.edu/jaanus/record/saoshachitsugi): terminology and an illustration of the related stave-and-wedge connection, not a plan for this four-way specimen.
