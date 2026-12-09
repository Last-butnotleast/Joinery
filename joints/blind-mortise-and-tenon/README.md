# Blind mortise and tenon

The [generated SolidCraft download](../../web/public/joints/blind-mortise-and-tenon/joint.sc) opens seated and uncut. It has two separate components, `beam` and `post`. The eight favourite parameters can be edited in SolidCraft's **Parameters** panel. Their comments give the original example's input ranges; the native file does not enforce those limits. To change the published default, update `model.json` and regenerate the bundle.

The origin is the centre of the beam's underside, with X along the beam and Z up. The post inserts downwards along Z. `entry.json` defines an exploded pose and separate assembly steps; `views.json` defines the hatched section through the middle.

The mortise cutter extends 1 mm past the beam top, and the tenon feature overlaps the post by 1 mm inside the shoulder so its union is not just face contact. Neither extension changes the finished dimensions. See the [web README](../../web/README.md) for export commands.
