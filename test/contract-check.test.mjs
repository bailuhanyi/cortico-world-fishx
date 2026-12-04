import test from 'node:test';
import assert from 'node:assert/strict';
import { closeSync, openSync } from 'node:fs';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const packageDir = fileURLToPath(new URL('../', import.meta.url));
const probe = join(packageDir, 'tools', 'contract-check.mjs');
const goodClient = 'export default { panels: { play: { mount(ctx) { ctx.root.textContent = "mounted"; } } } };';

async function fixture(options, action) {
  const root = await mkdtemp(join(packageDir, '.contract-probe-test-'));
  try {
    await mkdir(join(root, 'src'));
    await writeFile(join(root, 'package.json'), JSON.stringify({
      type: 'module',
      cortico: options.missingMetadata ? {} : {
        webUiClient: options.missingClient ? './absent.mjs' : './client.mjs',
      },
    }));
    await writeFile(join(root, 'src', 'ENV_PROMPT.md'), 'fixture');
    await writeFile(join(root, 'client.mjs'), options.client ?? goodClient);
    if (options.dependency) await writeFile(join(root, 'dependency.mjs'), options.dependency);
    // A minimal host fixture that satisfies all the original checks, plus the new UI contract.
    await writeFile(join(root, 'src', 'index.js'), `
      import { fileURLToPath } from 'node:url';
      const options = ${JSON.stringify(options)};
      const defaults = { enabled: false, a: '', b: '', c: 3, d: true, e: '', f: '', g: '', h: '', i: false };
      const names = ['fishx_go', 'fishx_list', 'fishx_attach_image'];
      export default {
        id: 'fishx', label: 'fixture', defaults: () => ({ ...defaults }),
        create: () => ({
          id: options.wrongId ? 'wrong' : 'fishx',
          envPromptVars: () => options.badVars ? [] : {},
          ...(options.noWebUi ? {} : { webUi: () => ({
            ...(options.noPanels ? {} : { panels: (options.panels ?? ['play']).map(id => ({
              id: options.invalidPanelId ? 'Play_panel' : id,
              title: options.noTitle ? '' : ('Panel ' + id),
              ...(options.noGetMethods ? {} : { getMethods: options.getMethods ?? (id === 'play' ? ['state', 'history', 'image'] : []) }),
            })) }),
            ...(options.noUiInvoke ? {} : { invoke: async (panelId, method, args) => {
              if (panelId !== 'play') return { ok: false, error: 'missing panel' };
              if (method === 'image') return { ok: false, error: 'missing image' };
              if (method === 'play') return { ok: true, receipt: { sport: {}, caption: '', draw: null } };
              if (method === 'state') return { ok: true };
              if (method === 'history') return { ok: true, items: [] };
              return { ok: false, error: 'unknown method' };
            } }),
            ...({ config: [{ id: 'world:fishx', owner: 'world:fishx', schema: { properties:
              Object.fromEntries(Object.keys(defaults).filter(key => key !== 'enabled')
                .map(key => [options.badConfig ? key : 'worlds.fishx.' + key, { type: 'string' }]))
            } }],
            promptDocs: [{ role: 'envPrompt', path: options.missingPrompt
              ? fileURLToPath(new URL('./absent.md', import.meta.url))
              : fileURLToPath(new URL('./ENV_PROMPT.md', import.meta.url)) }] }),
          }) }),
          tools: () => names.map(name => ({ name, tags: options.badTags ? ['invalid'] : ['read'],
            handler: async () => options.badOutcome ? { ok: true } : { text: '{}' } })),
        }),
      };
    `);
    await action(root);
  } finally {
    const target = resolve(root);
    assert.equal(dirname(target), resolve(packageDir));
    assert.ok(basename(target).startsWith('.contract-probe-test-'));
    await rm(target, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
  }
}

async function inspect(options = {}) {
  let result;
  await fixture(options, async root => {
    const log = join(root, 'probe-output.txt');
    const output = openSync(log, 'w');
    let child;
    try {
      // Files instead of pipe capture also work in the Windows confined executor.
      child = spawnSync(process.execPath, [probe, root], {
        cwd: root,
        env: { ...process.env, TMP: root, TEMP: root, TMPDIR: root },
        stdio: ['ignore', output, output],
        timeout: 15_000,
      });
    } finally { closeSync(output); }
    assert.ifError(child.error);
    const text = await readFile(log, 'utf8');
    const boundary = text.lastIndexOf('\n=>');
    assert.ok(boundary >= 0, `probe must print its report: ${text}`);
    result = { status: child.status, report: JSON.parse(text.slice(0, boundary)), text };
  });
  return result;
}

test('contract probe accepts valid panels, a browser module and all original host checks', async () => {
  const result = await inspect({ client: `// import 'node:fs' in a comment is not an import.\nconst copy = "import 'bare-package'";\n${goodClient}` });
  assert.equal(result.status, 0, result.text);
  assert.deepEqual(result.report.failures, []);
  assert.ok(result.report.passed.some(message => message.includes('mount')));
});

for (const [label, options, expected] of [
  ['duplicate panel ids', { panels: ['play', 'play'] }, /panel ids must be unique/u],
  ['invalid panel ids', { invalidPanelId: true }, /panel ids must match \[a-z0-9-\]/u],
  ['missing panels', { noPanels: true }, /must declare panels including play/u],
  ['missing play panel', { panels: ['other'] }, /declare the play panel/u],
  ['missing panel title', { noTitle: true }, /must declare a title/u],
  ['missing getMethods', { noGetMethods: true, panels: ['play'] }, /must declare getMethods/u],
  ['duplicate GET method', { getMethods: ['state', 'state', 'history', 'image'] }, /getMethods must not contain duplicates/u],
  ['GET whitelist includes play', { getMethods: ['state', 'history', 'image', 'play'] }, /invalid GET methods/u],
  ['incomplete play GET whitelist', { getMethods: ['state', 'history'] }, /exactly state, history, image/u],
  ['missing UI invoke entry', { noUiInvoke: true }, /missing invoke\(panelId, method, args\)/u],
  ['missing World.webUi entry', { noWebUi: true }, /World is missing webUi/u],
  ['missing cortico webUiClient metadata', { missingMetadata: true }, /package\.cortico\.webUiClient must declare/u],
  ['missing bundle', { missingClient: true }, /bundle does not exist/u],
  ['invalid client default export', { client: 'export default null;' }, /default export must be an object/u],
  ['missing mount', { client: 'export default {panels:{play:{}}};' }, /panels\.play\.mount\(ctx\) must be a function/u],
  ['DOM access while importing in Node', { client: `document.createElement('div'); ${goodClient}` }, /Unable to import webUiClient bundle in Node/u],
  ['Node built-in import', { client: `import 'node:fs'; ${goodClient}` }, /forbidden built-in or bare module/u],
  ['bare package import', { client: `import value from 'some-package'; ${goodClient}` }, /forbidden built-in or bare module/u],
  ['built-in after a URL regex literal', { client: String.raw`const url = /https?:\/\//; import 'node:fs'; ` + goodClient }, /forbidden built-in or bare module/u],
  ['dynamic built-in import', { client: `const dependency = () => import('node:fs'); ${goodClient}` }, /forbidden built-in or bare module/u],
  ['computed dynamic import', { client: `const name = './dependency.mjs'; const load = () => import(name); ${goodClient}` }, /literal relative paths/u],
  ['concatenated dynamic import', { client: `const load = () => import('./dependency.mjs' + ''); ${goodClient}` }, /Computed browser import/u],
  ['built-in re-export', { client: `export { readFile } from 'node:fs'; ${goodClient}` }, /forbidden built-in or bare module/u],
  ['relative import in bundle rejected as non-self-contained', { client: `import './dependency.mjs'; ${goodClient}`, dependency: "export const value = 1;" }, /must be a single self-contained file/u],
  ['original world id guard', { wrongId: true }, /does not match definition.id/u],
  ['original prompt variables guard', { badVars: true }, /envPromptVars\(\) must return an object or null/u],
  ['original config paths guard', { badConfig: true }, /paths do not match the nine defaults/u],
  ['original prompt document guard', { missingPrompt: true }, /existing absolute envPrompt/u],
  ['original tool tags guard', { badTags: true }, /invalid tags/u],
  ['original tool result guard', { badOutcome: true }, /neither a string nor/u],
]) {
  test(`contract probe rejects ${label}`, async () => {
    const result = await inspect(options);
    assert.equal(result.status, 1, result.text);
    assert.ok(result.report.failures.some(message => expected.test(message)), result.text);
  });
}
