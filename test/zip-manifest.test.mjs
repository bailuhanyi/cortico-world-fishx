import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { deflateRawSync } from 'node:zlib';
import { LEGACY_INPUT_SHA256, mapLegacyInputNames, parseZipEntries, verifyZipBuffer } from './zip-manifest.mjs';

const sha256 = data => createHash('sha256').update(data).digest('hex');
const bytes = value => Buffer.isBuffer(value) ? value : Buffer.from(value ?? 'fixture content', 'utf8');

function crc32(data) {
  let crc = 0xffffffff;
  for (const byte of data) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit += 1) crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

// Build complete small ZIP archives in memory; no package, extraction, or temporary files.
function zip(records) {
  const locals = [];
  const directory = [];
  let localOffset = 0;
  for (const record of records) {
    const name = bytes(record.name);
    const localName = record.localName === undefined ? name : bytes(record.localName);
    const content = bytes(record.data);
    const method = record.method ?? 0;
    const compressed = Buffer.concat([method === 8 ? deflateRawSync(content) : content,
      record.compressedSuffix ?? Buffer.alloc(0)]);
    const checksum = crc32(content);
    const flags = record.flags ?? (0x800 | (record.descriptor ? 8 : 0));
    const localExtra = record.localExtra ?? Buffer.alloc(0);
    const centralExtra = record.centralExtra ?? Buffer.alloc(0);
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(flags, 6);
    local.writeUInt16LE(method, 8);
    if (!record.descriptor) {
      local.writeUInt32LE(checksum, 14);
      local.writeUInt32LE(compressed.length, 18);
      local.writeUInt32LE(content.length, 22);
    }
    local.writeUInt16LE(localName.length, 26);
    local.writeUInt16LE(localExtra.length, 28);
    let descriptor = Buffer.alloc(0);
    if (record.descriptor) {
      const signature = record.descriptor !== 'unsigned';
      descriptor = Buffer.alloc(signature ? 16 : 12);
      const start = signature ? 4 : 0;
      if (signature) descriptor.writeUInt32LE(0x08074b50);
      descriptor.writeUInt32LE(checksum, start);
      descriptor.writeUInt32LE(compressed.length, start + 4);
      descriptor.writeUInt32LE(content.length, start + 8);
    }
    const localRecord = Buffer.concat([local, localName, localExtra, compressed, descriptor]);
    locals.push(localRecord);
    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50);
    central.writeUInt16LE(20, 4);
    central.writeUInt16LE(20, 6);
    central.writeUInt16LE(flags, 8);
    central.writeUInt16LE(method, 10);
    central.writeUInt32LE(checksum, 16);
    central.writeUInt32LE(compressed.length, 20);
    central.writeUInt32LE(content.length, 24);
    central.writeUInt16LE(name.length, 28);
    central.writeUInt16LE(centralExtra.length, 30);
    central.writeUInt32LE(record.attributes ?? 0, 38);
    central.writeUInt32LE(localOffset, 42);
    directory.push(Buffer.concat([central, name, centralExtra]));
    localOffset += localRecord.length;
  }
  const central = Buffer.concat(directory);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50);
  end.writeUInt16LE(records.length, 8);
  end.writeUInt16LE(records.length, 10);
  end.writeUInt32LE(central.length, 12);
  end.writeUInt32LE(localOffset, 16);
  return Buffer.concat([...locals, central, end]);
}

function manifest(records) {
  return {
    file_count: records.length,
    files: records.map(record => ({ path: record.name, bytes: bytes(record.data).length, sha256: sha256(bytes(record.data)) })),
  };
}

function rejected(result, pattern) {
  assert.equal(result.ok, false);
  assert.equal(result.releaseReady, false);
  assert.ok(result.errors.length > 0);
  if (pattern) assert.ok(result.errors.some(error => pattern.test(error)), JSON.stringify(result.errors));
}

const one = [{ name: 'src/index.js', data: 'export default 1;\n' }];
const centralOffset = buffer => buffer.readUInt32LE(buffer.length - 6);

test('strict release verifies UTF-8 Chinese names, stored and deflated content verbatim', () => {
  const records = [one[0], { name: 'docs/中文说明.md', data: '你好，鱼！\n'.repeat(10), method: 8 }];
  const buffer = zip(records);
  const before = Buffer.from(buffer);
  const entries = parseZipEntries(buffer);
  assert.deepEqual(entries.map(entry => entry.name), records.map(record => record.name));
  assert.deepEqual(entries.map(entry => entry.data), records.map(record => bytes(record.data)));
  assert.deepEqual(entries.map(entry => entry.compression), [0, 8]);
  const result = verifyZipBuffer(buffer, manifest(records));
  assert.equal(result.ok, true);
  assert.equal(result.mode, 'release');
  assert.equal(result.releaseReady, true);
  assert.equal(result.rawNamesMatch, true);
  assert.equal(result.archiveSha256, sha256(buffer));
  assert.equal(result.entryCount, 2);
  assert.equal(result.manifestPathCount, 2);
  assert.equal(result.contentVerified, 2);
  assert.deepEqual(result.backslashEntries, []);
  assert.deepEqual(result.missing, []);
  assert.deepEqual(result.extra, []);
  assert.deepEqual(result.errors, []);
  assert.deepEqual(buffer, before, 'verification must not modify the archive buffer');
});

for (const descriptor of ['signed', 'unsigned']) {
  test(`deflate with a ${descriptor} data descriptor is supported`, () => {
    const records = [{ name: 'data.txt', data: 'compress me '.repeat(10), method: 8, descriptor }];
    assert.equal(verifyZipBuffer(zip(records), manifest(records)).ok, true);
  });
}

test('strict mode reports raw backslashes and missing/extra names without normalization', () => {
  const records = [{ ...one[0], name: 'src\\index.js' }];
  const buffer = zip(records);
  const result = verifyZipBuffer(buffer, manifest(one));
  rejected(result, /backslash/);
  assert.deepEqual(result.entries, ['src\\index.js']);
  assert.deepEqual(result.backslashEntries, ['src\\index.js']);
  assert.equal(result.backslashEntryCount, 1);
  assert.equal(result.rawNamesMatch, false);
  assert.deepEqual(result.missing, ['src/index.js']);
  assert.deepEqual(result.extra, ['src\\index.js']);
  assert.equal(result.contentVerified, 0);
  assert.deepEqual(parseZipEntries(buffer)[0].name, records[0].name);
});

test('duplicate archive entries are rejected even with identical content', () => {
  const result = verifyZipBuffer(zip([one[0], one[0]]), manifest(one));
  rejected(result, /archive: duplicate path/);
  assert.equal(result.rawNamesMatch, false);
});

test('missing manifest file is reported', () => {
  const expected = [...one, { name: 'README.md', data: 'read me' }];
  const result = verifyZipBuffer(zip(one), manifest(expected));
  rejected(result, /raw ZIP names differ/);
  assert.deepEqual(result.missing, ['README.md']);
  assert.equal(result.missingCount, 1);
  assert.equal(result.extraCount, 0);
});

test('extra archive file is reported', () => {
  const result = verifyZipBuffer(zip([...one, { name: 'extra.txt' }]), manifest(one));
  rejected(result, /raw ZIP names differ/);
  assert.deepEqual(result.extra, ['extra.txt']);
  assert.equal(result.extraCount, 1);
  assert.equal(result.missingCount, 0);
});

test('duplicate manifest paths are rejected', () => {
  const result = verifyZipBuffer(zip(one), manifest([one[0], one[0]]));
  rejected(result, /manifest: duplicate path/);
  assert.equal(result.rawNamesMatch, false);
});

const unsafe = [
  ['backslash', 'src\\file.txt', /backslash/],
  ['absolute', '/root.txt', /absolute/],
  ['parent component', '../escape.txt', /parent path/],
  ['interior parent component', 'a/../escape.txt', /parent path/],
  ['NUL', 'a\0.txt', /NUL/],
  ['drive', 'C:/escape.txt', /drive/],
  ['UNC', '\\\\host\\share\\file.txt', /backslash/],
  ['empty', '', /empty ZIP entry name/],
  ['dot component', './file.txt', /dot/],
  ['empty component', 'a//file.txt', /empty/],
  ['device', 'dir/CON.txt', /reserved device/],
  ['alternate stream', 'dir/file.txt:stream', /alternate-stream/],
  ['trailing space', 'dir/file.txt ', /trailing-dot\/space/],
  ['trailing dot', 'dir/file.txt.', /trailing-dot\/space/],
  ['directory record', 'dir/', /empty/],
];
for (const [label, name, pattern] of unsafe) {
  test(`unsafe ${label} path is rejected even when manifest and ZIP names agree`, () => {
    const records = [{ name, data: 'content' }];
    const result = verifyZipBuffer(zip(records), manifest(records));
    rejected(result, pattern);
    assert.ok(result.errors.some(error => error.startsWith('manifest:')), 'manifest must independently reject unsafe paths');
    if (name !== '') assert.ok(result.errors.some(error => error.startsWith('archive:')), 'archive must independently reject unsafe paths');
  });
}

for (const [label, names] of [
  ['case', ['file.txt', 'FILE.txt']],
  ['Unicode canonical', ['caf\u00e9.txt', 'cafe\u0301.txt']],
  ['file/directory', ['a', 'a/file.txt']],
]) {
  test(`${label} extraction collisions are rejected without changing raw names`, () => {
    const records = names.map(name => ({ name }));
    const result = verifyZipBuffer(zip(records), manifest(records));
    rejected(result, /collision/);
    assert.deepEqual(result.entries, names);
    assert.equal(result.rawNamesMatch, true);
  });
}

test('incorrect manifest SHA256 is rejected', () => {
  const expected = manifest(one);
  expected.files[0].sha256 = '0'.repeat(64);
  const result = verifyZipBuffer(zip(one), expected);
  rejected(result, /SHA256 mismatch/);
  assert.equal(result.contentVerified, 0);
});

test('incorrect manifest byte count is rejected', () => {
  const expected = manifest(one);
  expected.files[0].bytes += 1;
  const result = verifyZipBuffer(zip(one), expected);
  rejected(result, /bytes mismatch/);
  assert.equal(result.contentVerified, 0);
});

for (const [label, mutate] of [
  ['file_count', value => { value.file_count += 1; }],
  ['negative bytes', value => { value.files[0].bytes = -1; }],
  ['fractional bytes', value => { value.files[0].bytes = 1.5; }],
  ['malformed hash', value => { value.files[0].sha256 = 'bad'; }],
  ['nonstring path', value => { value.files[0].path = 123; }],
]) {
  test(`malformed manifest ${label} is rejected`, () => {
    const expected = manifest(one);
    mutate(expected);
    rejected(verifyZipBuffer(zip(one), expected));
  });
}

test('missing manifest files array is rejected', () => {
  rejected(verifyZipBuffer(zip(one), {}), /manifest.files/);
});

test('local filename must match central-directory name byte for byte', () => {
  const records = [{ ...one[0], localName: 'src/Index.js' }];
  rejected(verifyZipBuffer(zip(records), manifest(one)), /local header name mismatch/);
});

for (const [label, mutate, pattern] of [
  ['EOCD truncation', buffer => buffer.subarray(0, -1), /truncated|invalid ZIP end/],
  ['local name truncation', buffer => { buffer.writeUInt16LE(65535, 26); return buffer; }, /truncated/],
  ['local metadata disagreement', buffer => { buffer.writeUInt16LE(0, 6); return buffer; }, /local header metadata mismatch/],
  ['local size disagreement', buffer => { buffer.writeUInt32LE(999, 22); return buffer; }, /local header size\/CRC mismatch/],
  ['central count disagreement', buffer => { buffer.writeUInt16LE(0, buffer.length - 12); return buffer; }, /entry counts disagree/],
  ['multi-disk EOCD', buffer => { buffer.writeUInt16LE(1, buffer.length - 18); return buffer; }, /multi-disk/],
  ['multi-disk central entry', buffer => { buffer.writeUInt16LE(1, centralOffset(buffer) + 34); return buffer; }, /multi-disk/],
  ['ZIP64 count', buffer => { buffer.writeUInt16LE(65535, buffer.length - 12); return buffer; }, /ZIP64/],
  ['ZIP64 size', buffer => { buffer.writeUInt32LE(0xffffffff, centralOffset(buffer) + 24); return buffer; }, /ZIP64/],
  ['CRC mismatch', buffer => { buffer[30 + Buffer.byteLength(one[0].name)] ^= 1; return buffer; }, /CRC32/],
]) {
  test(`${label} is rejected`, () => {
    rejected(verifyZipBuffer(mutate(zip(one)), manifest(one)), pattern);
  });
}

for (const [label, record, pattern] of [
  ['traditional encryption', { flags: 0x801 }, /encrypted/],
  ['strong encryption', { flags: 0x840 }, /encrypted/],
  ['unsupported compression', { method: 99 }, /compression method/],
  ['ZIP64 local extra', { localExtra: Buffer.from([1, 0, 0, 0]) }, /ZIP64/],
  ['ZIP64 central extra', { centralExtra: Buffer.from([1, 0, 0, 0]) }, /ZIP64/],
  ['truncated extra field', { centralExtra: Buffer.from([2, 0]) }, /truncated/],
  ['symbolic link', { attributes: (0xa1ff * 65536) >>> 0 }, /symbolic links/],
  ['Unix directory attributes', { attributes: (0x41ff * 65536) >>> 0 }, /directories/],
  ['DOS directory attributes', { attributes: 0x10 }, /directory entries/],
  ['deflate trailing bytes', { method: 8, compressedSuffix: Buffer.from([1, 2]) }, /unconsumed compressed bytes/],
]) {
  test(`${label} is rejected`, () => {
    const records = [{ ...one[0], ...record }];
    rejected(verifyZipBuffer(zip(records), manifest(one)), pattern);
  });
}

test('invalid UTF-8 raw entry names are rejected', () => {
  assert.throws(() => parseZipEntries(zip([{ name: Buffer.from([255]), data: '' }])), /UTF-8/);
});

test('UTF-8 BOM in a raw entry name is preserved and cannot match a name without BOM', () => {
  const records = [{ ...one[0], name: `\uFEFF${one[0].name}` }];
  const buffer = zip(records);
  assert.equal(parseZipEntries(buffer)[0].name, records[0].name);
  const result = verifyZipBuffer(buffer, manifest(one));
  rejected(result, /raw ZIP names differ/);
  assert.deepEqual(result.missing, [one[0].name]);
  assert.deepEqual(result.extra, [records[0].name]);
  assert.equal(result.rawNamesMatch, false);
  assert.equal(result.contentVerified, 0);
});

test('corrupt deflate content is rejected', () => {
  const records = [{ ...one[0], method: 8 }];
  const buffer = zip(records);
  buffer.fill(255, 30 + Buffer.byteLength(one[0].name), centralOffset(buffer));
  rejected(verifyZipBuffer(buffer, manifest(one)), /deflate/);
});

test('overlapping local records are rejected', () => {
  const records = [one[0], one[0]];
  const buffer = zip(records);
  const secondCentral = centralOffset(buffer) + 46 + Buffer.byteLength(one[0].name);
  buffer.writeUInt32LE(0, secondCentral + 42);
  assert.throws(() => parseZipEntries(buffer), /overlapping|unlisted|noncontiguous/);
});

test('legacy mode requires the exact fixed archive hash before any mapping', () => {
  const buffer = zip(one);
  const result = verifyZipBuffer(buffer, manifest(one), { legacyInput: true });
  rejected(result, new RegExp(LEGACY_INPUT_SHA256));
  assert.equal(result.mode, 'legacy-input-only');
  assert.equal(result.archiveSha256, sha256(buffer));
  assert.equal(result.contentVerified, 0);
  assert.equal(result.releaseReady, false);
  assert.deepEqual(result.rawNameDifferences, []);
});

test('legacy diagnostic mapping preserves raw names and only replaces backslashes in memory', () => {
  const names = ['src\\index.js', 'docs\\中文.md', 'README.md'];
  const before = [...names];
  assert.deepEqual(mapLegacyInputNames(names), [
    { raw: 'src\\index.js', mapped: 'src/index.js' },
    { raw: 'docs\\中文.md', mapped: 'docs/中文.md' },
    { raw: 'README.md', mapped: 'README.md' },
  ]);
  assert.deepEqual(names, before);
});

for (const [label, names, pattern] of [
  ['mapped duplicate', ['a\\b.txt', 'a/b.txt'], /duplicate/],
  ['mapped case collision', ['a\\B.txt', 'a/b.txt'], /collision/],
  ['mapped parent escape', ['..\\escape.txt'], /parent path/],
  ['mapped drive absolute', ['C:\\escape.txt'], /drive/],
  ['mapped UNC absolute', ['\\\\host\\share\\file.txt'], /absolute|empty/],
  ['mapped NUL', ['a\\b\0.txt'], /NUL/],
  ['mapped file/directory collision', ['a', 'a\\b.txt'], /collision/],
]) {
  test(`legacy mapping rejects ${label}`, () => {
    assert.throws(() => mapLegacyInputNames(names), pattern);
  });
}
