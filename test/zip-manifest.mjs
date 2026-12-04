#!/usr/bin/env node
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { inflateRawSync } from 'node:zlib';

export const LEGACY_INPUT_SHA256 = 'aa8be5e8cf850fadb49b8c9ec3606fde93f94f8ad9b3ac541bef8cc0cac8872f';
const MAX_CONTENT_BYTES = 256 * 1024 * 1024;
const decoder = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true });
const crcTable = Array.from({ length: 256 }, (_, index) => {
  let value = index;
  for (let bit = 0; bit < 8; bit += 1) value = (value >>> 1) ^ ((value & 1) ? 0xedb88320 : 0);
  return value >>> 0;
});
const hash = data => createHash('sha256').update(data).digest('hex');

function crc32(data) {
  let value = 0xffffffff;
  for (const byte of data) value = (value >>> 8) ^ crcTable[(value ^ byte) & 255];
  return (value ^ 0xffffffff) >>> 0;
}

function requireZip(condition, message) {
  if (!condition) throw new Error(message);
}

function range(buffer, offset, length, end = buffer.length) {
  requireZip(Number.isSafeInteger(offset) && Number.isSafeInteger(length) && offset >= 0 && length >= 0
    && offset + length <= end && end <= buffer.length, `truncated ZIP at offset ${offset}`);
}

function extraFields(buffer, start, length) {
  const end = start + length;
  range(buffer, start, length);
  while (start < end) {
    range(buffer, start, 4, end);
    const id = buffer.readUInt16LE(start);
    const size = buffer.readUInt16LE(start + 2);
    requireZip(id !== 0x0001, 'ZIP64 extra fields are unsupported');
    range(buffer, start + 4, size, end);
    start += 4 + size;
  }
}

/** Read central-directory names verbatim, validate local headers, and return verified content Buffers. */
export function parseZipEntries(buffer) {
  requireZip(Buffer.isBuffer(buffer), 'ZIP input must be a Buffer');
  requireZip(buffer.length >= 22, 'truncated ZIP: missing end of central directory');
  let eocd = -1;
  for (let offset = buffer.length - 22; offset >= Math.max(0, buffer.length - 65557); offset -= 1) {
    if (buffer.readUInt32LE(offset) === 0x06054b50
      && offset + 22 + buffer.readUInt16LE(offset + 20) === buffer.length) {
      eocd = offset;
      break;
    }
  }
  requireZip(eocd >= 0, 'truncated or invalid ZIP end of central directory');
  requireZip(buffer.readUInt16LE(eocd + 4) === 0 && buffer.readUInt16LE(eocd + 6) === 0,
    'multi-disk ZIP is unsupported');
  const count = buffer.readUInt16LE(eocd + 10);
  requireZip(count !== 0xffff && buffer.readUInt16LE(eocd + 8) !== 0xffff, 'ZIP64 entry counts are unsupported');
  requireZip(buffer.readUInt16LE(eocd + 8) === count, 'multi-disk ZIP entry counts disagree');
  const centralBytes = buffer.readUInt32LE(eocd + 12);
  const centralOffset = buffer.readUInt32LE(eocd + 16);
  requireZip(centralBytes !== 0xffffffff && centralOffset !== 0xffffffff, 'ZIP64 directory is unsupported');
  requireZip(eocd < 20 || buffer.readUInt32LE(eocd - 20) !== 0x07064b50, 'ZIP64 locator is unsupported');
  requireZip(centralOffset + centralBytes === eocd, 'invalid or truncated central-directory bounds');
  const entries = [];
  const localRanges = [];
  let totalBytes = 0;
  let cursor = centralOffset;
  for (let index = 0; index < count; index += 1) {
    range(buffer, cursor, 46, eocd);
    requireZip(buffer.readUInt32LE(cursor) === 0x02014b50, 'invalid central-directory header');
    const version = buffer.readUInt16LE(cursor + 6);
    const flags = buffer.readUInt16LE(cursor + 8);
    const method = buffer.readUInt16LE(cursor + 10);
    const checksum = buffer.readUInt32LE(cursor + 16);
    const compressedBytes = buffer.readUInt32LE(cursor + 20);
    const bytes = buffer.readUInt32LE(cursor + 24);
    const nameBytes = buffer.readUInt16LE(cursor + 28);
    const extraBytes = buffer.readUInt16LE(cursor + 30);
    const commentBytes = buffer.readUInt16LE(cursor + 32);
    const disk = buffer.readUInt16LE(cursor + 34);
    const attributes = buffer.readUInt32LE(cursor + 38);
    const localOffset = buffer.readUInt32LE(cursor + 42);
    requireZip(version < 45 && compressedBytes !== 0xffffffff && bytes !== 0xffffffff
      && localOffset !== 0xffffffff && disk !== 0xffff, 'ZIP64 entries are unsupported');
    requireZip(disk === 0, 'multi-disk ZIP entry is unsupported');
    requireZip((flags & 0x0041) === 0, 'encrypted ZIP entries are unsupported');
    requireZip((flags & ~0x080e) === 0, 'unsupported ZIP general-purpose flags');
    requireZip(method === 0 || method === 8, `unsupported ZIP compression method ${method}`);
    const unixType = (attributes >>> 16) & 0xf000;
    requireZip(unixType === 0 || unixType === 0x8000,
      'ZIP symbolic links, directories, and special files are unsupported');
    requireZip((attributes & 0x10) === 0, 'ZIP directory entries are unsupported');
    requireZip(nameBytes > 0, 'empty ZIP entry name');
    range(buffer, cursor + 46, nameBytes + extraBytes + commentBytes, eocd);
    const rawName = buffer.subarray(cursor + 46, cursor + 46 + nameBytes);
    let name;
    try { name = decoder.decode(rawName); }
    catch { throw new Error('ZIP entry name is not valid UTF-8'); }
    extraFields(buffer, cursor + 46 + nameBytes, extraBytes);
    range(buffer, localOffset, 30, centralOffset);
    requireZip(buffer.readUInt32LE(localOffset) === 0x04034b50, `invalid local header for ${JSON.stringify(name)}`);
    requireZip(buffer.readUInt16LE(localOffset + 4) === version
      && buffer.readUInt16LE(localOffset + 6) === flags
      && buffer.readUInt16LE(localOffset + 8) === method, `local header metadata mismatch for ${JSON.stringify(name)}`);
    const localNameBytes = buffer.readUInt16LE(localOffset + 26);
    const localExtraBytes = buffer.readUInt16LE(localOffset + 28);
    range(buffer, localOffset + 30, localNameBytes + localExtraBytes, centralOffset);
    requireZip(rawName.equals(buffer.subarray(localOffset + 30, localOffset + 30 + localNameBytes)),
      `local header name mismatch for ${JSON.stringify(name)}`);
    extraFields(buffer, localOffset + 30 + localNameBytes, localExtraBytes);
    for (const [field, value] of [[14, checksum], [18, compressedBytes], [22, bytes]]) {
      const localValue = buffer.readUInt32LE(localOffset + field);
      requireZip(field === 14 || localValue !== 0xffffffff, 'ZIP64 local sizes are unsupported');
      requireZip(localValue === value || ((flags & 8) !== 0 && localValue === 0),
        `local header size/CRC mismatch for ${JSON.stringify(name)}`);
    }
    const dataOffset = localOffset + 30 + localNameBytes + localExtraBytes;
    range(buffer, dataOffset, compressedBytes, centralOffset);
    let end = dataOffset + compressedBytes;
    if ((flags & 8) !== 0) {
      range(buffer, end, 12, centralOffset);
      if (buffer.readUInt32LE(end) === 0x08074b50) end += 4;
      range(buffer, end, 12, centralOffset);
      requireZip(buffer.readUInt32LE(end) === checksum && buffer.readUInt32LE(end + 4) === compressedBytes
        && buffer.readUInt32LE(end + 8) === bytes, `invalid data descriptor for ${JSON.stringify(name)}`);
      end += 12;
    }
    totalBytes += bytes;
    requireZip(totalBytes <= MAX_CONTENT_BYTES, 'ZIP content exceeds the 256 MiB verification limit');
    const compressed = buffer.subarray(dataOffset, dataOffset + compressedBytes);
    let data;
    if (method === 0) data = Buffer.from(compressed);
    else {
      try {
        const inflated = inflateRawSync(compressed, { maxOutputLength: Math.max(1, bytes), info: true });
        requireZip(inflated.engine.bytesWritten === compressed.length, 'unconsumed compressed bytes');
        data = inflated.buffer;
      } catch (error) { throw new Error(`invalid deflate content for ${JSON.stringify(name)}: ${error.message}`); }
    }
    requireZip(data.length === bytes, `uncompressed size mismatch for ${JSON.stringify(name)}`);
    requireZip(crc32(data) === checksum, `CRC32 mismatch for ${JSON.stringify(name)}`);
    entries.push({ name, data, bytes, compressedBytes, compression: method, flags, localHeaderOffset: localOffset });
    localRanges.push({ start: localOffset, end });
    cursor += 46 + nameBytes + extraBytes + commentBytes;
  }
  requireZip(cursor === eocd, 'central-directory size or entry count mismatch');
  localRanges.sort((left, right) => left.start - right.start);
  let expectedOffset = 0;
  for (const entry of localRanges) {
    requireZip(entry.start === expectedOffset, 'overlapping, unlisted, or noncontiguous local ZIP records');
    expectedOffset = entry.end;
  }
  requireZip(expectedOffset === centralOffset, 'unlisted or truncated local ZIP records');
  return entries;
}

function pathProblems(name) {
  if (typeof name !== 'string' || name.length === 0) return ['path must be a nonempty string'];
  const problems = [];
  if (name.includes('\\')) problems.push('backslash in path');
  if (/[\x00-\x1f\x7f]/u.test(name)) problems.push('NUL or control character in path');
  if (name.startsWith('/')) problems.push('absolute path');
  if (name.includes(':')) problems.push('drive or alternate-stream path');
  const parts = name.split('/');
  if (parts.some(part => part === '' || part === '.' || part === '..')) problems.push('empty, dot, or parent path component');
  if (parts.some(part => /[. ]$/u.test(part))) problems.push('Windows trailing-dot/space path collision');
  if (parts.some(part => /^(con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/iu.test(part))) problems.push('Windows reserved device path');
  return problems;
}

function namespaceErrors(names, label) {
  const errors = [];
  const exact = new Set();
  const folded = new Map();
  for (const name of names) {
    for (const problem of pathProblems(name)) errors.push(`${label}: ${problem}: ${JSON.stringify(name)}`);
    if (typeof name !== 'string') continue;
    if (exact.has(name)) errors.push(`${label}: duplicate path: ${JSON.stringify(name)}`);
    exact.add(name);
    // This key detects extraction collisions; it never replaces the raw name used for equality.
    const key = name.normalize('NFC').toLowerCase();
    if (folded.has(key) && folded.get(key) !== name) errors.push(`${label}: path collision: ${JSON.stringify(name)} / ${JSON.stringify(folded.get(key))}`);
    folded.set(key, name);
  }
  for (const [key, name] of folded) {
    const parts = key.split('/');
    for (let index = 1; index < parts.length; index += 1) {
      const parent = parts.slice(0, index).join('/');
      if (folded.has(parent)) errors.push(`${label}: file/directory collision: ${JSON.stringify(folded.get(parent))} / ${JSON.stringify(name)}`);
    }
  }
  return errors;
}

/** Diagnostic helper only. verifyZipBuffer permits this mapping only after the fixed legacy hash matches. */
export function mapLegacyInputNames(names) {
  const mappings = names.map(raw => {
    requireZip(typeof raw === 'string', 'legacy entry name must be text');
    return { raw, mapped: raw.replaceAll('\\', '/') };
  });
  const errors = namespaceErrors(mappings.map(entry => entry.mapped), 'legacy mapped entries');
  requireZip(errors.length === 0, errors.join('; '));
  return mappings;
}

function reportBase(legacyInput = false) {
  return {
    ok: false,
    mode: legacyInput ? 'legacy-input-only' : 'release',
    releaseReady: false,
    archiveSha256: null,
    entries: [], entryCount: 0,
    manifestPaths: [], manifestPathCount: 0,
    backslashEntries: [], backslashEntryCount: 0,
    rawNamesMatch: false,
    missing: [], missingCount: 0,
    extra: [], extraCount: 0,
    rawNameDifferences: [], differenceCount: 0,
    errors: [], contentVerified: 0,
  };
}

export function verifyZipBuffer(buffer, manifest, { legacyInput = false } = {}) {
  const result = reportBase(legacyInput);
  if (!Buffer.isBuffer(buffer)) {
    result.errors.push('ZIP input must be a Buffer');
    return result;
  }
  result.archiveSha256 = hash(buffer);
  if (legacyInput && result.archiveSha256 !== LEGACY_INPUT_SHA256) {
    result.errors.push(`legacy input SHA256 must equal ${LEGACY_INPUT_SHA256}`);
    return result;
  }
  if (!manifest || typeof manifest !== 'object' || !Array.isArray(manifest.files)) {
    result.errors.push('manifest.files must be an array');
    return result;
  }
  if (!Number.isSafeInteger(manifest.file_count) || manifest.file_count !== manifest.files.length) {
    result.errors.push('manifest.file_count must equal manifest.files.length');
  }
  result.manifestPaths = manifest.files.map(entry => entry?.path);
  result.manifestPathCount = result.manifestPaths.length;
  result.errors.push(...namespaceErrors(result.manifestPaths, 'manifest'));
  const records = new Map();
  for (const entry of manifest.files) {
    if (!entry || !Number.isSafeInteger(entry.bytes) || entry.bytes < 0
      || typeof entry.sha256 !== 'string' || !/^[a-f0-9]{64}$/iu.test(entry.sha256)) {
      result.errors.push(`invalid manifest bytes/sha256 for ${JSON.stringify(entry?.path)}`);
    } else if (typeof entry.path === 'string') records.set(entry.path, entry);
  }
  let entries;
  try { entries = parseZipEntries(buffer); }
  catch (error) {
    result.errors.push(`ZIP: ${error.message}`);
    return result;
  }
  result.entries = entries.map(entry => entry.name);
  result.entryCount = entries.length;
  result.backslashEntries = result.entries.filter(name => name.includes('\\'));
  result.backslashEntryCount = result.backslashEntries.length;
  const rawSet = new Set(result.entries);
  const manifestSet = new Set(result.manifestPaths);
  result.missing = result.manifestPaths.filter(name => !rawSet.has(name));
  result.extra = result.entries.filter(name => !manifestSet.has(name));
  result.missingCount = result.missing.length;
  result.extraCount = result.extra.length;
  result.rawNamesMatch = result.missing.length === 0 && result.extra.length === 0
    && entries.length === manifest.files.length && rawSet.size === entries.length
    && manifestSet.size === manifest.files.length;
  let names = result.entries;
  if (legacyInput) {
    try {
      const mappings = mapLegacyInputNames(names);
      names = mappings.map(entry => entry.mapped);
      result.rawNameDifferences = mappings.filter(entry => entry.raw !== entry.mapped);
      result.differenceCount = result.rawNameDifferences.length;
      const mappedSet = new Set(names);
      const missing = result.manifestPaths.filter(name => !mappedSet.has(name));
      const extra = names.filter(name => !manifestSet.has(name));
      if (missing.length || extra.length || names.length !== manifest.files.length) {
        result.errors.push(`legacy mapped names differ from manifest: missing=${missing.length}, extra=${extra.length}`);
      }
    } catch (error) {
      result.errors.push(error.message);
      return result;
    }
  } else {
    result.errors.push(...namespaceErrors(names, 'archive'));
    if (!result.rawNamesMatch) result.errors.push(`raw ZIP names differ from manifest: missing=${result.missingCount}, extra=${result.extraCount}`);
  }
  for (const [index, entry] of entries.entries()) {
    const expected = records.get(names[index]);
    if (!expected) continue;
    const byteMatch = entry.data.length === expected.bytes;
    const hashMatch = hash(entry.data) === expected.sha256.toLowerCase();
    if (!byteMatch) result.errors.push(`bytes mismatch for ${JSON.stringify(names[index])}: actual=${entry.data.length}, manifest=${expected.bytes}`);
    if (!hashMatch) result.errors.push(`SHA256 mismatch for ${JSON.stringify(names[index])}`);
    if (byteMatch && hashMatch) result.contentVerified += 1;
  }
  result.ok = result.errors.length === 0 && result.contentVerified === manifest.files.length;
  result.releaseReady = !legacyInput && result.ok && result.rawNamesMatch;
  return result;
}

async function main(args) {
  const legacyInput = args.includes('--legacy-input');
  let result;
  try {
    const paths = args.filter(arg => arg !== '--legacy-input');
    if (paths.length !== 2 || paths.some(arg => arg.startsWith('--'))
      || args.filter(arg => arg === '--legacy-input').length > 1) {
      throw new Error('usage: node test/zip-manifest.mjs <zip> <manifest> [--legacy-input]');
    }
    const zip = await readFile(paths[0]);
    const manifest = JSON.parse((await readFile(paths[1], 'utf8')).replace(/^\uFEFF/u, ''));
    result = verifyZipBuffer(zip, manifest, { legacyInput });
  } catch (error) {
    result = reportBase(legacyInput);
    result.errors.push(error.message);
  }
  console.log(JSON.stringify(result, null, 2));
  process.exitCode = result.ok ? 0 : 1;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await main(process.argv.slice(2));
}
