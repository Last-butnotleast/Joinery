import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { Box3, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { createPoseApplier } from '../src/assembly.js';

const sources = new URL('../../joints/', import.meta.url);
const bundles = new URL('../public/joints/', import.meta.url);
const dirs = async url => (await readdir(url, { withFileTypes: true }))
  .filter(entry => entry.isDirectory() && !entry.name.startsWith('.'))
  .map(entry => entry.name).sort();
const readJson = async url => JSON.parse(await readFile(url, 'utf8'));
const slugs = await dirs(sources);

function assertPosition(actual, expected) {
  assert.ok(actual.distanceTo(expected) < 1e-6, `${actual.toArray()} != ${expected.toArray()}`);
}

test('the published catalogue has exactly one bundle for each source entry', async () => {
  assert.deepEqual(await dirs(bundles), slugs);
  assert.ok(slugs.includes('blind-mortise-and-tenon'));
  assert.ok(slugs.includes('wedged-through-mortise-and-tenon'));
});

for (const slug of slugs) {
  test(`${slug}: publishes the declared assets and authored entry data`, async () => {
    const source = new URL(`${slug}/`, sources);
    const bundle = new URL(`${slug}/`, bundles);
    const entry = await readJson(new URL('entry.json', source));
    const joint = await readJson(new URL('joint.json', bundle));
    assert.equal(joint.id, slug);
    assert.equal(joint.title, entry.title);
    assert.deepEqual(joint.assembly, entry.assembly);
    assert.ok((await readFile(new URL('article.md', source), 'utf8')).trim());
    assert.deepEqual(joint.dimensions.map(d => d.label), entry.dimensions.map(d => d.label));
    for (const { value } of joint.dimensions) assert.ok(value && !value.includes('{'), value);

    for (const image of [joint.poster, joint.section]) {
      const bytes = await readFile(new URL(image, bundle));
      assert.equal(bytes.subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
    }
    const native = await readFile(new URL(joint.downloads.solidcraft, bundle));
    assert.equal(native.subarray(0, 4).toString('hex'), '504b0304');
    const step = await readFile(new URL(joint.downloads.step, bundle), 'utf8');
    assert.ok(step.startsWith('ISO-10303-21;'));
  });

  test(`${slug}: named poses move parts in glTF world space without accumulating offsets`, async () => {
    const bundle = new URL(`${slug}/`, bundles);
    const joint = await readJson(new URL('joint.json', bundle));
    const bytes = await readFile(new URL(joint.model, bundle));
    const { scene } = await new GLTFLoader().parseAsync(Uint8Array.from(bytes).buffer, '');
    const parts = joint.parts.map(({ id }) => {
      const node = scene.getObjectByName(id);
      assert.ok(node, `Missing GLB part ${id}`);
      const bounds = new Box3().setFromObject(node);
      assert.ok(!bounds.isEmpty(), `Empty GLB part ${id}`);
      return { id, node, bounds };
    });

    const applyPose = createPoseApplier(scene, joint.poses);
    const offset = (id, pose) => new Vector3().fromArray(joint.poses[pose][id] ?? [0, 0, 0]);
    function check(from, to, progress) {
      applyPose(from, to, progress);
      for (const { id, node, bounds } of parts) {
        const translation = offset(id, from).lerp(offset(id, to), progress);
        const actual = new Box3().setFromObject(node);
        assertPosition(actual.min, bounds.min.clone().add(translation));
        assertPosition(actual.max, bounds.max.clone().add(translation));
      }
    }
    const steps = joint.assembly.steps;
    assert.deepEqual(joint.poses.assembled, {});
    assert.equal(steps.at(-1).pose, 'assembled');
    check('exploded', 'exploded', 1);
    for (const [index, { pose, transition }] of steps.entries()) {
      assert.ok(Object.hasOwn(joint.poses, pose), pose);
      if (transition === 'linear') {
        assert.ok(index > 0);
        check(steps[index - 1].pose, pose, 0.5);
      }
      check(pose, pose, 1);
    }
    check(steps[0].pose, steps[0].pose, 1);
    check('assembled', 'assembled', 1);
  });
}

test('the wedged entry seats the post before inserting the wedge', async () => {
  const joint = await readJson(new URL('wedged-through-mortise-and-tenon/joint.json', bundles));
  assert.ok(joint.assembly.steps.length >= 3);
  const [first, second] = joint.assembly.steps.map(({ pose }) => joint.poses[pose]);
  assert.notDeepEqual(first, joint.poses.exploded);
  assert.ok(first.post[1] > 0);
  assert.equal(second.post, undefined);
  assert.ok(first.wedge.some(value => value !== 0));
  assert.deepEqual(second.wedge, first.wedge);
});
