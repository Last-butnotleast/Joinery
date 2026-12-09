import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const sources = fileURLToPath(new URL('../../joints/', import.meta.url));
const bundles = fileURLToPath(new URL('../public/joints/', import.meta.url));
const files = {
  model: 'joint.glb',
  poster: 'poster.png',
  section: 'section.png',
  downloads: { step: 'joint.step', solidcraft: 'joint.sc' },
};

const render = ['--view', 'iso', '--no-grid', '--no-axes', '--transparent', '--width', '1000', '--height', '650'];
const clearSection = { command: 'inspect.section', params: { clear: true } };
const gltfAxes = ([x, y, z]) => [x, z, -y];
const isObject = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const isName = value => typeof value === 'string' && value.trim().length > 0;
const isVector = value => Array.isArray(value) && value.length === 3 && value.every(Number.isFinite);

function readJson(path) {
  try {
    return JSON.parse(readFileSync(path, 'utf8'));
  } catch (error) {
    throw new Error(`${path}: ${error.message}`);
  }
}

function writeJson(path, data) {
  writeFileSync(path, `${JSON.stringify(data, null, 2)}\n`);
}

function solidcraft(args, capture = false) {
  const result = spawnSync('solidcraft-cli', args, {
    encoding: 'utf8',
    stdio: ['ignore', capture ? 'pipe' : 'inherit', 'inherit'],
  });
  if (result.error) throw new Error(`Could not run solidcraft-cli: ${result.error.message}`);
  if (result.status !== 0) {
    throw new Error(`SolidCraft ${args[0]} failed (${result.signal ?? result.status})`);
  }
  return result.stdout;
}

function inspectDesign(design, ...args) {
  return JSON.parse(solidcraft(['exec', '--in', design, ...args], true));
}

function validateEntry(entry) {
  if (!Array.isArray(entry?.parts) || !entry.parts.length) {
    throw new Error('entry.json: expected a nonempty parts array');
  }
  const partIds = new Set();
  for (const part of entry.parts) {
    if (!isName(part?.id)) throw new Error('entry.json: every part needs an id');
    if (partIds.has(part.id)) throw new Error(`entry.json: duplicate part id "${part.id}"`);
    if (!isVector(part.grainDirection) || !part.grainDirection.some(axis => axis !== 0)) {
      throw new Error(`entry.json: part "${part.id}" needs a nonzero grainDirection vector`);
    }
    partIds.add(part.id);
  }

  const { poses, assembly } = entry;
  if (!isObject(poses) || !isObject(poses.assembled) || Object.keys(poses.assembled).length) {
    throw new Error('entry.json: poses.assembled must be an empty object');
  }
  if (!isObject(poses.exploded)) throw new Error('entry.json: expected a poses.exploded object');
  for (const [pose, offsets] of Object.entries(poses)) {
    if (!isObject(offsets)) throw new Error(`entry.json: pose "${pose}" must be an object`);
    for (const [part, offset] of Object.entries(offsets)) {
      if (!partIds.has(part)) throw new Error(`entry.json: pose "${pose}" references unknown part "${part}"`);
      if (!isVector(offset)) throw new Error(`entry.json: pose "${pose}" needs a numeric [x, y, z] offset for "${part}"`);
    }
  }

  if (!Array.isArray(assembly?.steps) || !assembly.steps.length) {
    throw new Error('entry.json: expected a nonempty assembly.steps array');
  }
  const stepIds = new Set();
  for (const step of assembly.steps) {
    if (!isName(step?.id)) throw new Error('entry.json: every assembly step needs an id');
    if (stepIds.has(step.id)) throw new Error(`entry.json: duplicate assembly step id "${step.id}"`);
    if (!isName(step.pose) || !Object.hasOwn(poses, step.pose)) {
      throw new Error(`entry.json: assembly step "${step.id}" references unknown pose "${step.pose}"`);
    }
    if (step.transition !== undefined && step.transition !== 'linear') {
      throw new Error(`entry.json: assembly step "${step.id}" has unsupported transition "${step.transition}"`);
    }
    stepIds.add(step.id);
  }
}

function displayDimensions(dimensions, parameters) {
  if (!Array.isArray(dimensions)) throw new Error('entry.json: expected a dimensions array');
  const byName = new Map(parameters.map(parameter => [parameter.name, parameter]));
  return dimensions.map(dimension => {
    const { label, format } = dimension ?? {};
    if (typeof format !== 'string') throw new Error(`entry.json: dimension "${label}" needs a format string`);
    const value = format.replace(/\{([^{}]+)\}/g, (_, name) => {
      const parameter = byName.get(name);
      if (!parameter) throw new Error(`entry.json: dimension "${label}" references unknown parameter "${name}"`);
      const { display_value, unit, error } = parameter;
      if (!Number.isFinite(display_value)) {
        throw new Error(`entry.json: dimension "${label}" parameter "${name}" has no evaluated numeric value${error ? `: ${error}` : ''}`);
      }
      // Use the evaluated value in the authored unit, trimming floating-point noise.
      const rounded = Number(display_value.toPrecision(15));
      return unit ? `${rounded} ${unit}` : String(rounded);
    });
    return { label, value };
  });
}

function exportJoint(id) {
  const source = join(sources, id);
  const entry = readJson(join(source, 'entry.json'));
  validateEntry(entry);
  const { title, family, summary, tags, parts, views, poses, assembly } = entry;
  const partIds = parts.map(({ id }) => id);
  const viewScript = readJson(join(source, 'views.json'));
  if (!Array.isArray(viewScript?.commands)) throw new Error('views.json: expected a commands array');
  if (viewScript.commands.some(step => /^(component|explode)\./.test(step?.command))) {
    throw new Error('views.json: components and explosion are generated from entry.json');
  }
  const sectionName = viewScript.commands.find(step =>
    step?.command === 'inspect.section' && isName(step.params?.save))?.params.save;
  if (!sectionName) throw new Error('views.json: expected an inspect.section command with params.save');

  const temp = mkdtempSync(join(tmpdir(), 'joinery-export-'));
  try {
    const sourceDesigns = join(temp, 'source');
    mkdirSync(sourceDesigns);
    const seated = join(sourceDesigns, `${id}.sc`);
    const native = join(temp, files.downloads.solidcraft);
    const nativeViews = join(temp, 'native-views.json');
    const showSection = join(temp, 'show-section.json');
    solidcraft(['run', join(source, 'model.json'), '--save', seated, '--param-check', 'strict', '--quiet']);
    const { components } = inspectDesign(seated, 'component.list', '{"compact":true,"bodies":true}');
    const root = components.find(({ parent }) => parent === null);
    if (components.some(component => component !== root && component.bodies.length)) {
      throw new Error('model.json: all part bodies must be in the root component');
    }
    if (root.bodies.length !== partIds.length || partIds.some(id => !root.bodies.includes(id))) {
      throw new Error(`model.json: expected root bodies ${partIds.join(', ')}; found ${root.bodies.join(', ') || 'none'}`);
    }
    const { parameters } = inspectDesign(seated, 'parameters.list');
    const joint = {
      schemaVersion: 1,
      id, title, family, summary, tags,
      parts: parts.map(({ id, label, description }) => ({ id, label, description })),
      dimensions: displayDimensions(entry.dimensions, parameters),
      views,
      // Offsets are CAD mm, Z up; use glTF world metres, Y up, not mesh-local space.
      poses: Object.fromEntries(Object.entries(poses).map(([name, offsets]) => [
        name, Object.fromEntries(Object.entries(offsets).map(([part, offset]) => [
          part, gltfAxes(offset).map(mm => mm / 1000),
        ])),
      ])),
      assembly,
      woodGrain: Object.fromEntries(parts.map(({ id, grainDirection }) => [id, gltfAxes(grainDirection)])),
      ...files,
    };

    writeJson(nativeViews, { commands: [
      { command: 'component.from_bodies', params: { bodies: partIds } },
      { command: 'explode.create', params: {
        name: 'Exploded (default size)',
        moves: Object.entries(poses.exploded).map(([occurrence, translate]) => ({ occurrence, translate })),
      } },
      ...viewScript.commands,
      clearSection,
    ] });
    solidcraft(['run', nativeViews, '--in', seated, '--save', native,
      '--out', join(temp, files.model), '--out', join(temp, files.downloads.step), '--param-check', 'strict', '--quiet']);
    writeJson(showSection, { commands: [{ command: 'inspect.section.show', params: { section: sectionName } }] });
    solidcraft(['snapshot', native, '--out', join(temp, files.poster), ...render]);
    solidcraft(['snapshot', showSection, '--in', native, '--out', join(temp, files.section), ...render]);
    writeJson(join(temp, 'joint.json'), joint);

    const out = join(bundles, id);
    mkdirSync(out, { recursive: true });
    for (const file of [files.model, files.poster, files.section, ...Object.values(files.downloads), 'joint.json']) {
      copyFileSync(join(temp, file), join(out, file));
    }
    console.log(`Exported ${id} to ${out}`);
  } finally {
    rmSync(temp, { recursive: true, force: true });
  }
}

function main([slug, ...extra]) {
  if (extra.length) throw new Error('Usage: npm run export:joint -- [slug]');
  const available = existsSync(sources) ? readdirSync(sources, { withFileTypes: true })
    .filter(dir => dir.isDirectory() && existsSync(join(sources, dir.name, 'entry.json')))
    .map(dir => dir.name).sort() : [];
  if (slug !== undefined && !available.includes(slug)) {
    throw new Error(`Unknown joint slug "${slug}". Available joints: ${available.join(', ') || '(none in joints/)'}.`);
  }
  if (!available.length) throw new Error('No joints found; expected joints/<slug>/entry.json.');
  for (const id of slug === undefined ? available : [slug]) {
    try {
      exportJoint(id);
    } catch (error) {
      throw new Error(`Could not export "${id}": ${error.message}`);
    }
  }
}

try {
  main(process.argv.slice(2));
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
