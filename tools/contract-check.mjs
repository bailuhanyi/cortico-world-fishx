/**
 * Read-only host-contract probe for this World package.
 * Usage: node tools/contract-check.mjs <package-directory>
 * It imports the package entry and browser client and uses dryRun for fishx_go.
 */
import { existsSync, readFileSync, statSync } from 'node:fs';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { isAbsolute, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const packageDir = resolve(process.argv[2] ?? '.');
const allowedTags = new Set(['read', 'write', 'speak', 'act', 'flow', 'snapshot']);
const expectedTools = ['fishx_go', 'fishx_list', 'fishx_attach_image'];
const failures = [];
const warnings = [];
const passed = [];
let scratch;

const pass = (message) => passed.push(message);
const fail = (message) => failures.push(message);
const sameStrings = (actual, expected) => actual.length === expected.length
  && actual.every((value, index) => value === expected[index]);

// Tokenize strings and comments before looking for imports, so UI copy and comments
// containing words such as "import" cannot be mistaken for module dependencies.
function browserImports(source) {
  const tokens = [];
  const tokenPattern = /\/\/[^\r\n]*|\/\*[\s\S]*?\*\/|"(?:\\[\s\S]|[^"\\])*"|'(?:\\[\s\S]|[^'\\])*'|`(?:\\[\s\S]|[^`\\])*`|[\p{ID_Start}_$][\p{ID_Continue}$]*|[^\s]/guy;
  const regexPattern = /\/(?:\\[^\r\n]|\[(?:\\[^\r\n]|[^\]\\\r\n])*\]|[^/\\[\r\n])+\/[dgimsuvy]*/guy;
  let offset = 0;
  while (offset < source.length) {
    if (/\s/u.test(source[offset])) { offset += 1; continue; }
    const previous = tokens.at(-1);
    const mayStartRegex = previous === undefined || /^(?:[=(:,;!&|?{\[+*%~^<>-]|return|throw|case|delete|typeof|void|yield|await)$/u.test(previous);
    if (source[offset] === '/' && !['/', '*'].includes(source[offset + 1]) && mayStartRegex) {
      regexPattern.lastIndex = offset;
      const regex = regexPattern.exec(source);
      if (regex) { tokens.push('<regexp>'); offset = regexPattern.lastIndex; continue; }
    }
    tokenPattern.lastIndex = offset;
    const token = tokenPattern.exec(source)?.[0];
    if (!token) throw new Error('Unable to statically tokenize browser bundle.');
    offset = tokenPattern.lastIndex;
    if (!token.startsWith('//') && !token.startsWith('/*')) tokens.push(token);
  }
  const specifiers = [];
  const literal = token => token && /^['"]/u.test(token);
  const add = token => {
    if (!literal(token) || token.includes('\\')) throw new Error('Browser imports must use literal relative paths without escapes.');
    specifiers.push(token.slice(1, -1));
  };
  for (let index = 0; index < tokens.length; index += 1) {
    const token = tokens[index];
    if (token.startsWith('`') && token.includes('${') && /\b(?:import|require)\s*\(/u.test(token)) {
      throw new Error('Browser imports inside template expressions cannot be statically verified.');
    }
    if (token === 'require' && tokens[index + 1] === '(') throw new Error('Browser bundle must not use require().');
    if (token !== 'import' && token !== 'export') continue;
    if (tokens[index - 1] === '.' || tokens[index + 1] === ':') continue;
    if (token === 'import') {
      if (tokens[index + 1] === '.') continue; // import.meta
      if (tokens[index + 1] === '(') {
        add(tokens[index + 2]);
        if (![')', ','].includes(tokens[index + 3])) throw new Error('Computed browser import paths cannot be statically verified.');
        continue;
      }
      if (literal(tokens[index + 1])) { add(tokens[index + 1]); continue; }
    }
    for (let cursor = index + 1; cursor < tokens.length; cursor += 1) {
      if (tokens[cursor] === ';' || tokens[cursor] === 'import' || tokens[cursor] === 'export') break;
      if (tokens[cursor] === 'from' && literal(tokens[cursor + 1])) { add(tokens[cursor + 1]); break; }
      if (token === 'export' && ['default', 'const', 'let', 'var', 'function', 'class', 'async'].includes(tokens[cursor])) break;
    }
  }
  return specifiers;
}

function packageWebUiClient() {
  try {
    const metadata = JSON.parse(readFileSync(join(packageDir, 'package.json'), 'utf8'));
    const declared = metadata?.cortico?.webUiClient;
    if (typeof declared !== 'string' || !declared.trim()) {
      fail('package.cortico.webUiClient must declare a non-empty bundle path.');
      return null;
    }
    return declared;
  } catch (error) {
    fail(`Unable to read package.cortico.webUiClient: ${error.message}`);
    return null;
  }
}

async function checkBrowserClient(declared) {
  if (!declared) return;
  const client = resolve(packageDir, declared);
  if (!existsSync(client) || !statSync(client).isFile()) {
    fail(`package.cortico.webUiClient bundle does not exist or is not a file: ${client}.`);
    return;
  }
  pass('package.cortico.webUiClient bundle exists.');
  try {
    const imports = browserImports(readFileSync(client, 'utf8'));
    if (imports.length) {
      const forbidden = imports.find(specifier => !specifier.startsWith('./') && !specifier.startsWith('../'));
      if (forbidden) throw new Error(`Browser bundle imports forbidden built-in or bare module ${JSON.stringify(forbidden)}.`);
      throw new Error(`Browser bundle must be a single self-contained file; found import ${JSON.stringify(imports[0])}.`);
    }
    pass('Browser client is a single self-contained file with no Node built-in or bare module imports.');
  } catch (error) {
    fail(`webUiClient static check failed: ${error.message}`);
    return; // Do not execute a bundle that failed the browser import check.
  }
  try {
    const imported = await import(pathToFileURL(client).href);
    const ui = imported.default;
    if (!ui || typeof ui !== 'object' || Array.isArray(ui)) {
      fail('webUiClient default export must be an object.');
    } else if (!ui.panels || typeof ui.panels !== 'object' || Array.isArray(ui.panels)
      || !ui.panels.play || typeof ui.panels.play !== 'object'
      || typeof ui.panels.play.mount !== 'function') {
      fail('webUiClient default.panels.play.mount(ctx) must be a function.');
    } else {
      pass('webUiClient imports in Node and exposes default.panels.play.mount(ctx).');
    }
  } catch (error) {
    fail(`Unable to import webUiClient bundle in Node: ${error.message}`);
  }
}

async function checkPanelApi(ui, language) {
  const panels = ui?.panels;
  if (!Array.isArray(panels) || panels.length === 0) {
    fail(`webUi(${language}) must declare panels including play.`);
    return;
  }
  const ids = panels.map(panel => panel?.id);
  if (ids.some(id => typeof id !== 'string' || !/^[a-z0-9-]+$/u.test(id))) {
    fail(`webUi(${language}) panel ids must match [a-z0-9-]+.`);
  } else if (new Set(ids).size !== ids.length) {
    fail(`webUi(${language}) panel ids must be unique.`);
  } else if (!ids.includes('play')) {
    fail(`webUi(${language}) must declare the play panel.`);
  } else {
    pass(`webUi(${language}) panel ids are valid and unique, including play.`);
  }
  for (const panel of panels) {
    if (typeof panel?.title !== 'string' || !panel.title.trim()) {
      fail(`webUi(${language}) panel ${String(panel?.id)} must declare a title.`);
    }
    const methods = panel?.getMethods;
    if (!Array.isArray(methods) || methods.some(method => typeof method !== 'string')) {
      fail(`webUi(${language}) panel ${String(panel?.id)} must declare getMethods as a string array.`);
      continue;
    }
    if (new Set(methods).size !== methods.length) {
      fail(`webUi(${language}) panel ${String(panel.id)} getMethods must not contain duplicates.`);
    }
    const allowedMethods = new Set(['state', 'history', 'image']);
    const invalidMethods = methods.filter(method => !allowedMethods.has(method));
    if (invalidMethods.length) {
      fail(`webUi(${language}) panel ${String(panel.id)} has invalid GET methods: ${JSON.stringify(invalidMethods)}.`);
    }
    if (panel.id === 'play' && !sameStrings([...methods].sort(), ['history', 'image', 'state'])) {
      fail(`webUi(${language}) play.getMethods must contain exactly state, history, image.`);
    }
  }
  if (typeof ui?.invoke !== 'function') {
    fail(`webUi(${language}) is missing invoke(panelId, method, args).`);
    return;
  }
  const play = panels.find(panel => panel?.id === 'play');
  if (!play) return;
  for (const method of ['state', 'history', 'image', 'play']) {
    let result;
    try {
      const args = method === 'image' ? [{ name: '__contract_missing__.png' }]
        : method === 'play' ? [{ dryRun: true }] : [];
      result = await ui.invoke('play', method, args);
      if (!result || typeof result !== 'object' || Array.isArray(result) || Object.hasOwn(result, 'text')) {
        fail(`webUi(${language}).invoke('play', ${JSON.stringify(method)}, args) must return a direct object.`);
      } else if (method === 'image'
        && (result.ok !== false || typeof result.error !== 'string' || !result.error.trim())) {
        fail(`webUi(${language}) missing image probe must return { ok: false, error }.`);
      } else if (method === 'play' && (result.ok !== true || !result.receipt || typeof result.receipt !== 'object')) {
        fail(`webUi(${language}) play probe must return { ok: true, receipt }.`);
      } else {
        pass(`webUi(${language}).invoke('play', ${JSON.stringify(method)}, args) returns an object.`);
      }
    } catch (error) {
      fail(`webUi(${language}).invoke('play', ${JSON.stringify(method)}, args) threw: ${error.message}`);
    }
  }
}

try {
  scratch = await mkdtemp(join(tmpdir(), 'fishx-contract-'));
  let module;
  try {
    module = await import(pathToFileURL(join(packageDir, 'src', 'index.js')).href);
  } catch (error) {
    fail(`Unable to import package entry: ${error.message}`);
  }

  const definition = module?.default;
  if (!definition || typeof definition !== 'object' || Array.isArray(definition)) {
    fail('Default export must be a World definition object.');
  } else {
    if (typeof definition.id !== 'string' || !definition.id) fail('definition.id must be a non-empty string.');
    if (typeof definition.label !== 'string' || !definition.label) fail('definition.label must be a non-empty string.');
    if (typeof definition.defaults !== 'function') fail('definition.defaults must be a function.');
    if (typeof definition.create !== 'function') fail('definition.create must be a function.');

    let defaults;
    try {
      defaults = typeof definition.defaults === 'function' ? await definition.defaults() : null;
    } catch (error) {
      fail(`definition.defaults() threw: ${error.message}`);
    }
    if (!defaults || typeof defaults !== 'object' || Array.isArray(defaults)) {
      fail('definition.defaults() must return an object.');
    }

    let world;
    try {
      if (typeof definition.create === 'function') {
        world = await definition.create({
          id: definition.id,
          cfg: defaults ?? {},
          timezone: 'UTC',
          botName: 'contract-check',
          botDir: scratch,
          packageDir,
          dataDir: join(scratch, 'data'),
          repoRoot: scratch,
          secret: () => '',
          storeSecret: () => {},
          persist: () => {},
          restart: async () => {},
        });
        pass('create(defaults) completed.');
      }
    } catch (error) {
      fail(`definition.create(defaults) threw: ${error.message}`);
    }

    if (!world || typeof world !== 'object' || Array.isArray(world)) {
      fail('definition.create() must return a World object.');
    }
    if (world && typeof world === 'object' && !Array.isArray(world)) {
      if (world.id === definition.id) pass('World instance id matches definition.id.');
      else fail(`World instance id ${JSON.stringify(world.id)} does not match definition.id ${JSON.stringify(definition.id)}.`);

      await checkBrowserClient(packageWebUiClient());

      if (typeof world.envPromptVars !== 'function') {
        fail('World is missing envPromptVars().');
      } else {
        try {
          const variables = await world.envPromptVars();
          if (variables === null || (typeof variables === 'object' && !Array.isArray(variables))) {
            pass('envPromptVars() returns an object or null.');
          } else {
            fail('envPromptVars() must return an object or null.');
          }
        } catch (error) {
          fail(`envPromptVars() threw: ${error.message}`);
        }
      }

      if (typeof world.webUi !== 'function') {
        fail('World is missing webUi().');
      } else {
        let declarations = [];
        for (const language of ['zh', 'en']) {
          try {
            const ui = await world.webUi(language);
            await checkPanelApi(ui, language);
            const groups = ui?.config;
            if (!Array.isArray(groups) || groups.length !== 1) {
              fail(`webUi(${language}) must return exactly one config group.`);
              continue;
            }
            const [group] = groups;
            const expectedOwner = `world:${definition.id}`;
            if (group?.id !== expectedOwner) fail(`webUi(${language}) config group id must be ${expectedOwner}.`);
            if (group?.owner !== expectedOwner) fail(`webUi(${language}) config group owner must be ${expectedOwner}.`);
            const properties = group?.schema?.properties;
            if (!properties || typeof properties !== 'object' || Array.isArray(properties)) {
              fail(`webUi(${language}) config group must declare schema.properties.`);
              continue;
            }
            const prefix = `worlds.${definition.id}.`;
            const actualPaths = Object.keys(properties).sort();
            const expectedLeaves = defaults && typeof defaults === 'object'
              ? Object.keys(defaults).filter(key => key !== 'enabled').sort()
              : [];
            const expectedPaths = expectedLeaves.map(key => `${prefix}${key}`).sort();
            if (expectedPaths.length !== 9) {
              fail(`defaults() exposes ${expectedPaths.length} configurable fields; expected nine.`);
            }
            if (!sameStrings(actualPaths, expectedPaths)) {
              fail(`webUi(${language}) paths do not match the nine defaults: ${JSON.stringify(actualPaths)}.`);
            }
            for (const path of actualPaths) {
              if (!path.startsWith(prefix)) {
                fail(`webUi(${language}) declares out-of-scope config path ${path}.`);
              } else if (!Object.hasOwn(defaults ?? {}, path.slice(prefix.length))) {
                fail(`webUi(${language}) path ${path} has no matching defaults() field.`);
              }
            }
            declarations.push(ui);
          } catch (error) {
            fail(`webUi(${language}) threw: ${error.message}`);
          }
        }
        if (declarations.length === 2) pass('Chinese and English config groups match the nine defaults.');

        const promptDocs = declarations[0]?.promptDocs;
        const envPrompt = Array.isArray(promptDocs)
          ? promptDocs.find(document => document?.role === 'envPrompt')
          : undefined;
        if (!envPrompt || typeof envPrompt.path !== 'string' || !isAbsolute(envPrompt.path) || !existsSync(envPrompt.path)) {
          fail('webUi() must expose an existing absolute envPrompt document path.');
        } else {
          pass('webUi() exposes an existing absolute envPrompt document.');
        }
      }

      let tools;
      try {
        tools = world.tools();
      } catch (error) {
        fail(`World.tools() threw: ${error.message}`);
      }
      if (!Array.isArray(tools)) {
        fail('World.tools() must return an array.');
      } else {
        const names = tools.map(tool => tool?.name);
        if (new Set(names).size !== names.length) fail('World.tools() contains duplicate tool names.');
        if (!sameStrings([...names].sort(), [...expectedTools].sort())) {
          fail(`Expected tools ${expectedTools.join(', ')}; received ${names.map(String).join(', ')}.`);
        }
        for (const tool of tools) {
          if (!expectedTools.includes(tool?.name)) {
            fail(`Unexpected tool ${String(tool?.name)}; it was not invoked by the read-only probe.`);
            continue;
          }
          if (!Array.isArray(tool?.tags)) {
            fail(`Tool ${String(tool?.name)} must declare a tags array.`);
          } else {
            const invalidTags = tool.tags.filter(tag => !allowedTags.has(tag));
            if (invalidTags.length) fail(`Tool ${tool.name} has invalid tags: ${JSON.stringify(invalidTags)}.`);
          }
          if (typeof tool?.handler !== 'function') {
            fail(`Tool ${String(tool?.name)} must declare a handler.`);
            continue;
          }
          try {
            const args = tool.name === 'fishx_go' ? { dryRun: true }
              : tool.name === 'fishx_attach_image' ? { path: join(scratch, 'missing.png') } : {};
            const outcome = await tool.handler(args);
            const accepted = typeof outcome === 'string'
              || (outcome !== null && typeof outcome === 'object' && typeof outcome.text === 'string');
            if (accepted) pass(`Tool ${tool.name} returns an accepted result shape.`);
            else fail(`Tool ${String(tool.name)} returned neither a string nor { text: string }.`);
          } catch (error) {
            fail(`Tool ${String(tool.name)} handler probe threw: ${error.message}`);
          }
        }
      }
    }
  }
} catch (error) {
  fail(`Contract check could not complete: ${error.message}`);
} finally {
  if (scratch) {
    try {
      await rm(scratch, { recursive: true, force: true });
    } catch (error) {
      fail(`Temporary fixture cleanup failed: ${error.message}`);
    }
  }
}

console.log(JSON.stringify({ package: packageDir, passed, warnings, failures }, null, 2));
console.log(failures.length === 0
  ? `\n=> PASS: 0 hard failures, ${warnings.length} warnings`
  : `\n=> FAIL: ${failures.length} hard failures, ${warnings.length} warnings`);
process.exitCode = failures.length === 0 ? 0 : 1;
