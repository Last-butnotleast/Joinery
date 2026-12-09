---
name: solidcraft
description: Use SolidCraft's local CLI to build, inspect, resize, or export parametric woodworking joints for the Joinery wiki. Use for CAD models, geometry checks, and generating joint assets without MCP.
---

# SolidCraft for Joinery

Use the local CLI headlessly. Do not start an MCP bridge, attach to the open desktop app, or change global configuration for a repository build.

## Start

1. Run `solidcraft-cli --version`. If it is missing, report that prerequisite rather than installing it unasked.
2. Before writing a command script, run `solidcraft-cli skill solidcraft-modeling reference.md` and read **Command scripts** and the sections relevant to the features you need. Use `solidcraft-cli commands --id <command>` to check a specific command against the installed version.
3. Find the joint's existing authoring source and preserve its parameter names, part IDs, and assembled frame. For a new SolidCraft model, prefer a replayable JSON command script. Keep the geometry rules in one authoring source; do not port an existing generator just to use this skill.

## Build and inspect

Command scripts have the form `{"commands":[{"command":"…","params":{}}]}`. Example commands, with placeholder filenames and parameter:

```sh
solidcraft-cli eval model.json
solidcraft-cli run model.json --out joint.step --save joint.sc
solidcraft-cli eval joint.sc --param 'width=45 mm'
solidcraft-cli snapshot joint.sc --view iso --out preview.png
```

Use a scratch or generated-output directory for trial exports. `eval` measures without saving; `--save` is optional and creates an editable SolidCraft design. `snapshot` creates a raster preview, not a dimensioned drawing.

## Check and publish

- Model each wood member as a separate, named solid in its assembled position. Before exporting, check the body count, names, bounding boxes, and volumes against the intended geometry. Check defaults, a changed size, and relevant limits when the joint defines them. Inspect a section if the fit is hidden.
- For per-part meshes, look up `file.export` and export by body without recentering. Keep the mapping from joint part IDs to exported files explicit. Use STEP for CAD exchange; label the units of STL meshes in the joint metadata.
- Treat the SolidCraft script or `.sc` file as authoring material, not as the wiki's data format. Published geometry, drawings, and assembly instructions must correspond to the same parameter values. A successful build or export does not establish collision-free assembly, physical fit, or structural strength.
