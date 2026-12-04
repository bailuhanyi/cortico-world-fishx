import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdtemp, mkdir, readFile, readdir, rm, stat, writeFile } from 'node:fs/promises';
import { basename, dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import definition from '../src/index.js';

const IMAGE_LIMIT = 12 * 1024 * 1024;
const PNG_BYTES = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR4nGP4zwAAAgEBADK6K5IAAAAASUVORK5CYII=',
  'base64',
);

function sha256(bytes) {
  return createHash('sha256').update(bytes).digest('hex');
}

async function inTempRoot(run) {
  const root = await mkdtemp(fileURLToPath(new URL('../.fishx-attach-image-', import.meta.url)));
  try {
    await run(root);
  } finally {
    const target = resolve(root);
    assert.equal(dirname(target), resolve(fileURLToPath(new URL('../', import.meta.url))));
    assert.ok(basename(target).startsWith('.fishx-attach-image-'));
    await rm(target, { recursive: true, force: true });
  }
}

function findTool(world, name) {
  const tool = world.tools().find(candidate => candidate.name === name);
  assert.ok(tool, `expected ${name} in world.tools()`);
  return tool;
}

function decodeToolResult(output) {
  assert.equal(typeof output?.text, 'string', 'tool result must expose JSON in text');
  return JSON.parse(output.text);
}

async function seedPlay(world, sport = 'skydiving') {
  const receipt = decodeToolResult(await findTool(world, 'fishx_go').handler({ sport }));
  assert.equal(receipt.ok, true);
}

function attachTool(world) {
  return findTool(world, 'fishx_attach_image');
}

async function stateViaUi(world) {
  assert.equal(typeof world.webUi, 'function', 'World must implement webUi(locale)');
  const ui = world.webUi('zh');
  assert.ok(ui && typeof ui === 'object' && !Array.isArray(ui), 'webUi must return a UI object');
  assert.equal(typeof ui.invoke, 'function', 'UI must implement invoke(panelId, method, argsArray)');
  const output = await ui.invoke('play', 'state', []);
  assert.ok(output && typeof output === 'object' && !Array.isArray(output), 'UI invoke must return an object directly');
  assert.equal(output.ok, true);
  return output;
}

async function directorySnapshot(root) {
  const snapshot = [];
  async function visit(directory) {
    const entries = await readdir(directory, { withFileTypes: true });
    entries.sort((left, right) => left.name.localeCompare(right.name));
    for (const entry of entries) {
      const fullPath = join(directory, entry.name);
      const relativePath = relative(root, fullPath).split(sep).join('/');
      const metadata = await stat(fullPath, { bigint: true });
      const times = { mtime: metadata.mtimeNs, ctime: metadata.ctimeNs };
      if (entry.isDirectory()) {
        snapshot.push({ path: relativePath, type: 'directory', ...times });
        await visit(fullPath);
      } else if (entry.isFile()) {
        const bytes = await readFile(fullPath);
        snapshot.push({ path: relativePath, bytes: bytes.byteLength, sha256: sha256(bytes), ...times });
      }
    }
  }
  await visit(root);
  return snapshot.sort((left, right) => left.path.localeCompare(right.path));
}

async function assertRejectedWithoutMutation(root, tool, args) {
  const before = await directorySnapshot(root);
  const receipt = decodeToolResult(await tool.handler(args));
  const after = await directorySnapshot(root);
  assert.deepEqual(after, before, 'rejected attachment must not copy files or write state');
  assert.equal(receipt.ok, false, 'rejected attachment must return JSON with ok:false');
}

async function makeFixture(root) {
  const inputDir = join(root, 'inputs');
  const dataDir = join(root, 'data');
  await mkdir(inputDir);
  const world = definition.create({ cfg: {}, dataDir });
  return { inputDir, dataDir, world };
}

test('declares fishx_attach_image with read/write tags and JSON failure receipts', async () => {
  await inTempRoot(async root => {
    const { world } = await makeFixture(root);
    const tool = attachTool(world);
    assert.deepEqual(tool.tags, ['read', 'write']);
    assert.equal(typeof tool.handler, 'function');
    const failure = decodeToolResult(await tool.handler({ path: '' }));
    assert.equal(failure.ok, false);
  });
});

test('copies an image by SHA-256, preserves the source, and associates it with the latest play', async () => {
  await inTempRoot(async root => {
    const { inputDir, dataDir, world } = await makeFixture(root);
    await seedPlay(world);
    await seedPlay(world, 'surfing');
    const sourcePath = join(inputDir, 'source.png');
    await writeFile(sourcePath, PNG_BYTES);
    const original = await readFile(sourcePath);
    const digest = sha256(original);
    const filename = `${digest.slice(0, 16)}.png`;

    const receipt = decodeToolResult(await attachTool(world).handler({ path: sourcePath }));
    assert.deepEqual(receipt, { ok: true, image: filename, bytes: original.byteLength });
    assert.deepEqual(await readFile(sourcePath), original, 'attachment must leave the source unchanged');
    const destination = join(dataDir, 'fish-x', 'images', filename);
    const copied = await readFile(destination);
    assert.deepEqual(copied, original);
    assert.equal(sha256(copied), digest);

    const state = await stateViaUi(world);
    assert.equal(state.last.image, filename);
    assert.equal(state.last.sportId, 'surfing');
    assert.ok(Array.isArray(state.history));
    assert.equal(state.history.find(entry => entry.sportId === 'surfing')?.image, filename, 'latest play history must reference the attached image');
    assert.equal(state.history.find(entry => entry.sportId === 'skydiving')?.image, undefined, 'earlier plays must not receive the latest image');
  });
});

test('deduplicates repeated attachments with the same SHA-256', async () => {
  await inTempRoot(async root => {
    const { inputDir, dataDir, world } = await makeFixture(root);
    await seedPlay(world);
    const firstPath = join(inputDir, 'first.png');
    const secondPath = join(inputDir, 'second.png');
    await Promise.all([writeFile(firstPath, PNG_BYTES), writeFile(secondPath, PNG_BYTES)]);
    const tool = attachTool(world);

    const first = decodeToolResult(await tool.handler({ path: firstPath }));
    const second = decodeToolResult(await tool.handler({ path: secondPath }));
    assert.equal(first.ok, true);
    assert.equal(second.ok, true);
    assert.equal(second.image, first.image);
    assert.equal(second.bytes, first.bytes);
    assert.deepEqual(await readdir(join(dataDir, 'fish-x', 'images')), [first.image]);
  });
});

test('rejects non-image, relative, empty, missing, and directory paths without changing existing or new dataDirs', async () => {
  await inTempRoot(async root => {
    const { inputDir, dataDir, world } = await makeFixture(root);
    await seedPlay(world);
    const textPath = join(inputDir, 'notes.txt');
    const directoryPath = join(inputDir, 'folder.png');
    const missingPath = join(inputDir, 'missing.png');
    await writeFile(textPath, 'not an image');
    await mkdir(directoryPath);
    const tool = attachTool(world);
    for (const args of [
      { path: textPath },
      { path: './relative.png' },
      { path: '' },
      {},
      { path: missingPath },
      { path: directoryPath },
    ]) {
      await assertRejectedWithoutMutation(root, tool, args);
    }

    const freshDataDir = join(root, 'new-data-dir');
    const freshWorld = definition.create({ cfg: {}, dataDir: freshDataDir });
    await assertRejectedWithoutMutation(root, attachTool(freshWorld), { path: textPath });
    assert.equal((await directorySnapshot(root)).some(entry => entry.path.startsWith('new-data-dir/')), false);
  });
});

test('accepts a valid PNG padded to exactly the 12 MiB limit', async () => {
  await inTempRoot(async root => {
    const { inputDir, dataDir, world } = await makeFixture(root);
    await seedPlay(world);
    const sourcePath = join(inputDir, 'at-limit.png');
    const exactLimit = Buffer.concat([PNG_BYTES, Buffer.alloc(IMAGE_LIMIT - PNG_BYTES.byteLength)]);
    await writeFile(sourcePath, exactLimit);
    const digest = sha256(exactLimit);
    const filename = `${digest.slice(0, 16)}.png`;

    const receipt = decodeToolResult(await attachTool(world).handler({ path: sourcePath }));
    assert.deepEqual(receipt, { ok: true, image: filename, bytes: IMAGE_LIMIT });
    assert.deepEqual(await readFile(sourcePath), exactLimit);
    const copied = await readFile(join(dataDir, 'fish-x', 'images', filename));
    assert.equal(copied.byteLength, IMAGE_LIMIT);
    assert.equal(sha256(copied), digest);
  });
});

test('rejects 12 MiB plus one byte without copying or writing existing/new state', async () => {
  await inTempRoot(async root => {
    const { inputDir, world } = await makeFixture(root);
    await seedPlay(world);
    const sourcePath = join(inputDir, 'over-limit.png');
    const overLimit = Buffer.concat([PNG_BYTES, Buffer.alloc(IMAGE_LIMIT + 1 - PNG_BYTES.byteLength)]);
    await writeFile(sourcePath, overLimit);
    const tool = attachTool(world);

    await assertRejectedWithoutMutation(root, tool, { path: sourcePath });

    const freshDataDir = join(root, 'new-data-dir');
    const freshWorld = definition.create({ cfg: {}, dataDir: freshDataDir });
    await assertRejectedWithoutMutation(root, attachTool(freshWorld), { path: sourcePath });
    assert.equal((await directorySnapshot(root)).some(entry => entry.path.startsWith('new-data-dir/')), false);
  });
});
