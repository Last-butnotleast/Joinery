import { Vector3 } from 'three';

// Each pose is a snapshot relative to the assembled model. Convert world-space
// offsets once, before moving anything, to preserve the exporter's root transform.
export function createPoseApplier(model, poses) {
  model.updateWorldMatrix(true, true);
  const entries = Object.entries(poses);
  const ids = [...new Set(entries.flatMap(([, offsets]) => Object.keys(offsets)))];
  const parts = ids.map(id => {
    const node = model.getObjectByName(id);
    if (!node?.parent) throw new Error(`Assembly part not found: ${id}`);
    return node;
  });

  const positions = new Map(entries.map(([name, offsets]) => [
    name,
    parts.map((part, i) => {
      const offset = offsets[ids[i]];
      if (!offset) return part.position.clone();
      const world = part.getWorldPosition(new Vector3()).add(new Vector3().fromArray(offset));
      return part.parent.worldToLocal(world);
    }),
  ]));

  return (from, to = from, progress = 1) => {
    const start = positions.get(from);
    const end = positions.get(to);
    if (!start || !end) throw new Error(`Unknown assembly pose: ${!start ? from : to}`);
    parts.forEach((part, i) => part.position.lerpVectors(start[i], end[i], progress));
  };
}
