# Joinery Wiki

Each joint has a static article, CAD downloads, an interactive assembled and exploded model, a rendered cross-section, and step-by-step assembly. The sequence illustrates the insertion path; it is not a CAD edit or collision simulation.

## Run locally

From `web/`, with Node.js 22.12 or newer:

```sh
npm ci
npm run dev
```

Open the URL Vite prints. The root lists the library; each entry has a page at `/joints/<slug>/`. `npm test` checks the exported parts, poses, assembly path, and bundled downloads. `npm run build` makes a static site in `dist/`; `npm run preview` serves that build locally. The articles and file links are rendered at build time and work without JavaScript.

## Add or update a joint

Use [the blind mortise and tenon](../joints/blind-mortise-and-tenon/) as an example. Each directory in [`joints/`](../joints/) owns its entry:

- `model.json` is the SolidCraft command script and the source of the geometry and dimensions. Expose one named root body per part.
- `entry.json` provides the labels, parts, named poses, and instructions. Authored vectors use the SolidCraft frame (Z-up, millimetres). Display dimensions refer to evaluated model parameters such as `{tenon_width}` rather than repeating their values.
- `views.json` saves the SolidCraft section. The exporter makes the native exploded view from the same pose it publishes for the browser.
- `article.md` holds the prose and sources.

With `solidcraft-cli` installed, run `npm run export:joint` from `web/` to regenerate all bundles, or `npm run export:joint -- <slug>` for one. Don't hand-edit the outputs in `public/joints/<slug>/` or expect edits in a downloaded `.sc` file to flow back into the wiki. The generated bundles are checked in so people can build the site without installing SolidCraft.

The bundle includes the assembled GLB, STEP and SolidCraft CAD files, the two illustrations, and `joint.json`. Each named pose is a snapshot of offsets from the assembled model in glTF world coordinates (Y-up, metres). An omitted part has zero offset. Assembly steps reference poses and carry their own instructions. A `linear` transition on a step opts in to animation from the previous step; other transitions jump to the target pose. The exploded view is independent of the order of the assembly steps.

The optional `woodGrain` directions in the manifest use the same axes. The viewer adds [CC0 oak textures](src/assets/wood/README.md) along the grain, procedural end grain, and studio shadows. The maps are served with the site and shared across entries. They do not change the downloadable GLB or CAD files.

## Deploy to GitHub Pages

In the repository's **Settings → Pages**, set **Build and deployment → Source** to **GitHub Actions**. The [Deploy Joinery Wiki workflow](../.github/workflows/pages.yml) tests the checked-in joint bundles and publishes only `web/dist/` on pushes to `main`. It can also be run manually from **Actions** on `main`. CI does not need SolidCraft.

The production build uses relative URLs so the catalogue, nested joint pages and downloads work on project sites such as `https://last-butnotleast.github.io/Joinery/`.
