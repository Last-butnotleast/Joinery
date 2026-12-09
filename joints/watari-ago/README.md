# Watari-ago

`model.json` recreates the supplied `watari-ago.scad` at its default dimensions, using SolidCraft boxes and targeted cuts. It retains the source’s parameter names. The origin is at the centre of the lower beam’s underside, with X along that beam, Y along the upper beam, and Z up. The upper beam is kept seated, not flipped into the source STL’s print orientation. `eps` extends cutters past exterior faces without changing the finished sizes.

Keep the lower beam longer than the seats and the upper beam longer than the lower beam is wide. Both seat depth and ridge width must be positive; the depth must be less than both beam heights, and the ridge plus both side allowances must be narrower than the lower beam. Side allowance may be zero but not negative. The native CAD does not enforce the source’s input assertions.

The display lift preserves the source’s 32 mm separation. The assembly starts closer, with the upper beam already aligned, and follows the same straight vertical insertion. Both offsets in `entry.json` are for the exported default size; keep the starting lift at least as large as the seat depth if publishing another size. `views.json` cuts across the lower beam to expose both seats.

Use the [shared export command](../../web/README.md#add-or-update-a-joint) to update the bundle after editing the authored files.
