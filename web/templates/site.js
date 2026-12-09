import { readdir, readFile } from 'node:fs/promises';
import { marked } from 'marked';

const authored = new URL('../../joints/', import.meta.url);
const published = new URL('../public/joints/', import.meta.url);
const entryTemplate = new URL('./entry.html', import.meta.url);
const manifestFile = 'joint.json';
const slugPattern = '[a-z0-9]+(?:-[a-z0-9]+)*';
const validSlug = new RegExp(`^${slugPattern}$`);
const entryRoute = new RegExp(`^/joints/(${slugPattern})(/(?:index\\.html)?)?$`);

export function matchEntry(path) {
  return entryRoute.exec(path);
}

export async function jointSlugs() {
  const dirs = (await readdir(authored, { withFileTypes: true }))
    .filter(dir => dir.isDirectory() && !dir.name.startsWith('.'));
  for (const { name } of dirs) {
    if (!validSlug.test(name)) throw new Error(`Invalid joint directory name: ${name}`);
  }
  return dirs.map(({ name }) => name).sort();
}

async function loadJoint(slug) {
  const manifest = new URL(`${slug}/${manifestFile}`, published);
  const json = await readFile(manifest, 'utf8').catch(error => {
    if (error.code !== 'ENOENT') throw error;
    throw new Error(`Missing public/joints/${slug}/${manifestFile}. Export the joint before building or serving its page.`, { cause: error });
  });
  const joint = JSON.parse(json);
  if (joint?.schemaVersion !== 1 || joint.id !== slug) {
    throw new Error(`Expected schema version 1 and id "${slug}" in ${manifest.pathname}`);
  }
  return joint;
}

const entities = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const escape = text => String(text).replace(/[&<>"']/g, char => entities[char]);
const fill = (template, fields) => template.replace(/\{\{([a-z]+)\}\}/gi, (_, key) => {
  if (!Object.hasOwn(fields, key)) throw new Error(`Unknown HTML template field: ${key}`);
  return fields[key];
});

function asset(filename) {
  if (typeof filename !== 'string' || !/^[a-z0-9][a-z0-9._-]*$/i.test(filename)) {
    throw new Error(`Expected a bundle filename, got ${JSON.stringify(filename)}`);
  }
  return filename;
}

function tags(values) {
  return values.length
    ? `<ul class="tags" aria-label="Joint characteristics">${values.map(text => `<li>${escape(text)}</li>`).join('')}</ul>`
    : '';
}

function definition(label, value) {
  return `<div><dt>${escape(label)}</dt><dd>${escape(value)}</dd></div>`;
}

async function libraryPage() {
  const joints = await Promise.all((await jointSlugs()).map(loadJoint));
  const summary = 'Explore woodworking joints through interactive models, illustrated notes, and downloadable CAD.';
  const cards = joints.map(joint => `
        <li class="joint-card">
          <a href="./joints/${joint.id}/" aria-labelledby="card-${joint.id}">
            <img src="./joints/${joint.id}/${asset(joint.poster)}" width="1000" height="650" alt="" loading="lazy">
            <div class="joint-card-body">
              <p class="eyebrow">${escape(joint.family)}</p>
              <h2 id="card-${joint.id}">${escape(joint.title)}</h2>
              <p>${escape(joint.summary)}</p>
              ${tags(joint.tags)}
            </div>
          </a>
        </li>`).join('');
  return {
    title: 'Joint library',
    description: escape(summary),
    home: './',
    navigation: '',
    content: `<header class="entry-header">
        <p class="eyebrow">Woodworking reference</p>
        <h1>Joint library</h1>
        <p class="intro">${escape(summary)}</p>
      </header>
      <ul class="library-grid" aria-label="Joints">${cards || '<li>No joints published yet.</li>'}
      </ul>`,
    script: '',
  };
}

async function entryPage(slug) {
  const [joint, markdown, template] = await Promise.all([
    loadJoint(slug),
    readFile(new URL(`${slug}/article.md`, authored), 'utf8'),
    readFile(entryTemplate, 'utf8'),
  ]);
  const { assembled, section } = joint.views;
  const home = '../../';
  return {
    title: escape(joint.title),
    description: escape(joint.summary),
    home,
    navigation: `<nav aria-label="On this page">
          <a href="#model">Model</a>
          <a href="#notes">Notes</a>
          <a href="#downloads">Downloads</a>
        </nav>`,
    content: fill(template, {
      id: joint.id,
      home,
      manifest: `./${manifestFile}`,
      family: escape(joint.family),
      title: escape(joint.title),
      summary: escape(joint.summary),
      tags: tags(joint.tags),
      poster: `./${asset(joint.poster)}`,
      posterAlt: escape(`Assembled model: ${joint.title}`),
      section: `./${asset(joint.section)}`,
      sectionAlt: escape(section.alt),
      caption: escape(assembled.caption),
      viewTitle: escape(assembled.title),
      viewText: escape(assembled.text),
      parts: joint.parts.map(({ label, description }) => definition(label, description)).join('\n'),
      dimensions: joint.dimensions.map(({ label, value }) => definition(label, value)).join('\n'),
      // Repository-authored Markdown is trusted. Relative links resolve from the published entry.
      article: await marked.parse(markdown),
      step: `./${asset(joint.downloads.step)}`,
      solidcraft: `./${asset(joint.downloads.solidcraft)}`,
      model: `./${asset(joint.model)}`,
    }),
    script: '<script type="module" src="/src/main.js"></script>',
  };
}

export async function renderPage(html, path) {
  const [, slug] = matchEntry(path) ?? [];
  return fill(html, await (slug ? entryPage(slug) : libraryPage()));
}
