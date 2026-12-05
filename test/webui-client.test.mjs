import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { spawnSync } from 'node:child_process';

const packageDir = fileURLToPath(new URL('../', import.meta.url));

// Minimal DOM operations needed to mount the panel without browser dependencies.
class Element {
  constructor(tagName = 'div', ownerDocument) {
    this.tagName = tagName.toUpperCase();
    this.ownerDocument = ownerDocument;
    this.childNodes = [];
    this.parentNode = null;
    this.attributes = new Map();
    this.listeners = new Map();
    this.style = {};
    this.dataset = {};
    this.value = '';
    this.disabled = false;
    this.hidden = false;
    this._text = '';
    const classes = new Set();
    this.classList = {
      add: (...names) => names.forEach(name => classes.add(name)),
      remove: (...names) => names.forEach(name => classes.delete(name)),
      contains: name => classes.has(name),
      toggle(name, force = !classes.has(name)) { force ? classes.add(name) : classes.delete(name); return force; },
    };
    if (this.tagName === 'TEXTAREA' || this.tagName === 'SELECT') {
      Object.defineProperty(this, 'type', {
        get: () => (this.tagName === 'TEXTAREA' ? 'textarea' : 'select-one'),
        enumerable: true,
      });
    }
  }
  set className(value) {
    (this._className ?? '').split(/\s+/u).filter(Boolean).forEach(name => this.classList.remove(name));
    this._className = String(value ?? '');
    this._className.split(/\s+/u).filter(Boolean).forEach(name => this.classList.add(name));
  }
  get className() { return this._className ?? ''; }
  get children() { return this.childNodes.filter(node => node instanceof Element && node.tagName !== '#TEXT'); }
  get firstChild() { return this.childNodes[0] ?? null; }
  get textContent() { return this._text + this.childNodes.map(node => node.textContent).join(''); }
  set textContent(value) { this._text = String(value ?? ''); this.childNodes = []; }
  get innerHTML() { return this.textContent; }
  set innerHTML(value) {
    this.replaceChildren();
    if (String(value)) this.appendChild(this.ownerDocument.createTextNode(String(value)));
  }
  appendChild(node) { node.parentNode = this; this.childNodes.push(node); return node; }
  append(...nodes) { nodes.forEach(node => this.appendChild(typeof node === 'string' ? this.ownerDocument.createTextNode(node) : node)); }
  replaceChildren(...nodes) { this.childNodes.forEach(node => { node.parentNode = null; }); this.childNodes = []; this._text = ''; this.append(...nodes); }
  removeChild(node) {
    const idx = this.childNodes.indexOf(node);
    if (idx >= 0) this.childNodes.splice(idx, 1);
    node.parentNode = null;
    return node;
  }
  remove() { this.parentNode?.removeChild(this); }
  setAttribute(name, value) { this.attributes.set(name, String(value)); if (name === 'class') this.className = value; }
  removeAttribute(name) { this.attributes.delete(name); }
  getAttribute(name) { return this.attributes.get(name) ?? null; }
  focus() {}
  addEventListener(type, listener) { if (!this.listeners.has(type)) this.listeners.set(type, new Set()); this.listeners.get(type).add(listener); }
  removeEventListener(type, listener) { this.listeners.get(type)?.delete(listener); }
  querySelectorAll(selector) {
    const matches = node => selector.startsWith('#') ? node.getAttribute('id') === selector.slice(1)
      : selector.startsWith('.') ? node.classList.contains(selector.slice(1))
        : node.tagName.toLowerCase() === selector.toLowerCase();
    return this.children.flatMap(child => [...(matches(child) ? [child] : []), ...child.querySelectorAll(selector)]);
  }
  querySelector(selector) { return this.querySelectorAll(selector)[0] ?? null; }
}

function minimalDocument() {
  const document = { defaultView: {} };
  document.createElement = tag => new Element(tag, document);
  document.createElementNS = (_ns, tag) => new Element(tag, document);
  document.createTextNode = text => {
    const node = new Element('#text', document);
    node.textContent = text;
    return node;
  };
  return document;
}

async function client() {
  const pkg = JSON.parse(await readFile(join(packageDir, 'package.json'), 'utf8'));
  const declared = pkg?.cortico?.webUiClient;
  assert.equal(typeof declared, 'string', 'package.cortico.webUiClient must declare the browser bundle');
  const imported = await import(pathToFileURL(resolve(packageDir, declared)).href);
  assert.ok(imported.default && typeof imported.default === 'object' && !Array.isArray(imported.default));
  assert.equal(typeof imported.default.panels?.play?.mount, 'function');
  return imported.default.panels.play;
}

async function mounted(invoke, check, fixturePanel, options = {}) {
  // Import before installing a DOM: the bundle must also load in a plain Node host.
  const panel = fixturePanel ?? await client();
  const document = minimalDocument();
  Object.assign(document.defaultView, options.view);
  options.setupDocument?.(document);
  const root = document.createElement('div');
  const controller = new AbortController();
  const saved = Object.getOwnPropertyDescriptor(globalThis, 'document');
  Object.defineProperty(globalThis, 'document', { configurable: true, value: document });
  let cleanup;
  try {
    cleanup = await panel.mount({
      root,
      signal: controller.signal,
      invoke,
      document,
      language: 'zh',
      locale: 'zh',
      own() {},
      ...options.host,
    });
    // Let the mount's initial, asynchronous invoke handlers render their result.
    await new Promise(resolve => setImmediate(resolve));
    await new Promise(resolve => setImmediate(resolve));
    await check(root, { controller, cleanup });
  } finally {
    controller.abort();
    try {
      if (typeof cleanup === 'function') await cleanup();
      else if (typeof cleanup?.dispose === 'function') await cleanup.dispose();
      else if (typeof cleanup?.unmount === 'function') await cleanup.unmount();
    } finally {
      if (saved) Object.defineProperty(globalThis, 'document', saved);
      else delete globalThis.document;
    }
  }
}

const initialState = {
  ok: true,
  sports: [{ id: 'skydiving', name: '跳伞', tag: '空中' }],
  config: { drawTool: 'custom_draw', send: true, noRepeat: 3 },
  drawConfig: { mode: 'api', apiProtocol: 'openai-images', apiBaseUrl: 'https://images.example.test/v1', hasApiKey: true, apiKeyMasked: 'sk-••••1234', apiModel: 'image-model', apiSize: '1024x1024', comfyUrl: 'http://127.0.0.1:8188', comfyWorkflow: '', comfyNegative: '' },
  history: [],
  last: null,
};

test('minimal DOM harness observes async rendering, rejects empty mounts and restores globals', async () => {
  const saved = Object.getOwnPropertyDescriptor(globalThis, 'document');
  let cleaned = false;
  await mounted(async () => ({ value: 'rendered' }), root => {
    assert.equal(root.childNodes.length, 1);
    assert.equal(root.textContent, 'rendered');
  }, {
    async mount(ctx) {
      const response = await ctx.invoke('state', []);
      const node = ctx.document.createElement('p');
      node.textContent = response.value;
      ctx.root.appendChild(node);
      return () => { cleaned = true; ctx.root.replaceChildren(); };
    },
  });
  assert.equal(cleaned, true);
  assert.deepEqual(Object.getOwnPropertyDescriptor(globalThis, 'document'), saved);
  await assert.rejects(mounted(async () => ({}), root => {
    assert.ok(root.childNodes.length > 0, 'empty mount rejected');
  }, { mount() {} }), /empty mount rejected/u);
  assert.deepEqual(Object.getOwnPropertyDescriptor(globalThis, 'document'), saved);
});

test('browser client loads without DOM and mounts play into a root using a host ctx', async () => {
  const calls = [];
  await mounted(async (method, args) => {
    calls.push({ method, args });
    if (method === 'state') return structuredClone(initialState);
    if (method === 'history') return { ok: true, items: [] };
    throw new Error(`Unexpected initial invoke: ${method}`);
  }, root => {
    assert.ok(root.childNodes.length > 0, 'mount must put nodes in root');
    assert.ok(calls.some(call => call.method === 'state'), 'panel must load state through ctx.invoke');
    assert.match(root.textContent, /青空极限运动/u);
  });
});

test('season controls, location selection, and sport-pack conflict options use POST RPC', async () => {
  const state = gameState();
  const location = { id: 'cenote', name: 'Cenote', region: 'Yucatan', scenery: 'Clear turquoise water beneath the limestone cave.' };
  state.sports[0].locations = [location];
  state.seasonState = { active: true, id: 'summer', name: 'Summer', weather: 'Sea breeze', recommendedDomains: ['water'], festival: { name: 'Qixi' } };
  const calls = [];
  await mounted(async (method, args) => {
    calls.push({ method, args });
    if (method === 'state') return structuredClone(state);
    if (method === 'history') return { ok: true, items: [] };
    if (method === 'setSeason') return { ok: true, seasonOverride: args[0].seasonOverride };
    if (method === 'importSports') return { ok: true, importedSports: 1, overwrittenSports: 0, skippedSports: 2 };
    throw new Error(method);
  }, async root => {
    const season = root.querySelector('.fx-season-select');
    assert.deepEqual(season.children.map(item => item.value), ['auto', 'off', 'spring', 'summer', 'autumn', 'winter']);
    assert.match(root.querySelector('.fx-season').textContent, /Summer/);
    assert.match(root.querySelector('.fx-season').textContent, /Qixi/);
    const sport = root.querySelector('.fx-sport-select');
    assert.equal(sport.value, 'skydiving');
    const destination = root.querySelector('.fx-location-select');
    assert.ok(destination.children.some(item => item.textContent.includes('Cenote (Yucatan)')));
    destination.value = 'cenote';
    await click(root.querySelector('.fx-primary'));
    assert.deepEqual(calls.find(call => call.method === 'play').args, [{ locationId: 'cenote' }]);
    season.value = 'winter';
    for (const handler of season.listeners.get('change')) await handler({ target: season });
    await settle();
    assert.ok(calls.some(call => call.method === 'setSeason' && call.args[0].seasonOverride === 'winter'));
    const packButtons = root.querySelector('.fx-pack-actions').children;
    await click(packButtons.find(item => item.textContent.includes('导入')));
    const choices = root.querySelector('.fx-import-modes').querySelectorAll('input');
    assert.deepEqual(choices.map(item => item.value), ['skip', 'overwrite']);
    choices[1].checked = true;
    root.querySelector('.fx-import-text').value = JSON.stringify({ sports: [] });
    await click(root.querySelector('.fx-import-dialog').querySelector('button'));
    assert.equal(calls.find(call => call.method === 'importSports').args[0].conflictMode, 'overwrite');
    assert.match(root.querySelectorAll('.fx-notice').at(-1).textContent, /imported Sports 1/);
  });
});

test('receipt without an image omits the preview placeholder', async () => {
  const state = {
    ...structuredClone(initialState),
    last: { sport: { id: 'skydiving', name: '跳伞', tag: '空中' }, caption: 'caption', prompt: 'prompt', image: null, at: '2026-11-30T00:00:00.000Z' },
  };
  await mounted(async method => {
    if (method === 'state') return state;
    if (method === 'history') return { ok: true, items: [] };
    throw new Error(`Unexpected invoke: ${method}`);
  }, root => {
    assert.equal(root.querySelectorAll('.fx-image-box').length, 0);
    assert.equal(root.textContent.includes('暂无可预览图片'), false);
  });
});

test('draw settings modal switches modes, keeps API keys masked, tests and saves config', async () => {
  const calls = [];
  const state = gameState();
  state.drawConfig = structuredClone(initialState.drawConfig);
  await mounted(async (method, args) => {
    calls.push({ method, args });
    if (method === 'state') return structuredClone(state);
    if (method === 'history') return { ok: true, items: [] };
    if (method === 'testDrawConnection') return { ok: true, message: 'connection-ok' };
    if (method === 'saveDrawConfig') { state.drawConfig = { ...args[0], hasApiKey: true, apiKeyMasked: 'sk-••••1234' }; return { ok: true }; }
    throw new Error(method);
  }, async root => {
    const open = root.querySelectorAll('button').find(item => item.textContent.includes('出图设置'));
    await click(open);
    const modal = root.querySelector('.fx-draw-modal');
    assert.equal(modal.hidden, false);
    const mode = modal.querySelector('.fx-draw-mode');
    assert.deepEqual(mode.children.map(item => item.value), ['delegate', 'api', 'local', 'none']);
    assert.equal(modal.querySelector('.fx-draw-delegate-tool'), null);
    assert.match(modal.querySelector('.fx-draw-delegate').textContent, /fishxDrawTool/u);
    const api = modal.querySelector('.fx-draw-api');
    const local = modal.querySelector('.fx-draw-local');
    assert.equal(api.hidden, false);
    assert.equal(modal.querySelector('.fx-draw-api-key').type, 'password');
    assert.equal(modal.querySelector('.fx-draw-api-key').value, '', 'saved plaintext must never be filled back into the form');
    assert.match(modal.querySelector('.fx-draw-api-key').placeholder, /sk-••••1234/u);
    mode.value = 'local';
    for (const handler of mode.listeners.get('change')) handler({ target: mode });
    assert.equal(api.hidden, true);
    assert.equal(local.hidden, false);
    mode.value = 'api';
    for (const handler of mode.listeners.get('change')) handler({ target: mode });
    const key = modal.querySelector('.fx-draw-api-key');
    key.value = 'new-secret';
    const buttons = modal.querySelectorAll('button');
    await click(buttons.find(item => item.textContent === '测试连通性'));
    assert.equal(calls.find(call => call.method === 'testDrawConnection').args[0].apiKey, 'new-secret');
    assert.match(modal.querySelector('.fx-draw-status').textContent, /connection-ok/u);
    key.value = '';
    modal.querySelector('.fx-draw-clear-key').querySelector('input').checked = true;
    await click(buttons.find(item => item.textContent === '保存设置'));
    const saved = calls.find(call => call.method === 'saveDrawConfig').args[0];
    assert.equal(saved.clearApiKey, true);
    assert.equal('apiKey' in saved, false);
    assert.equal('delegateTool' in saved, false);
    assert.equal(modal.hidden, true);
    assert.ok(calls.filter(call => call.method === 'state').length >= 2, 'save refreshes state');
  });
});

test('draw settings default to text-only when the server omits mode', async () => {
  const state = gameState();
  state.config.drawTool = '';
  delete state.drawConfig.mode;
  await mounted(async method => {
    if (method === 'state') return structuredClone(state);
    if (method === 'history') return { ok: true, items: [] };
    throw new Error(method);
  }, async root => {
    await click(root.querySelectorAll('button').find(item => item.textContent.includes('出图设置')));
    const modal = root.querySelector('.fx-draw-modal');
    assert.equal(modal.querySelector('.fx-draw-mode').value, 'none');
    assert.equal(modal.querySelector('.fx-draw-delegate').hidden, true);
    assert.match(modal.querySelector('.fx-draw-delegate').textContent, /纯文字模式可留空/u);
    assert.doesNotMatch(modal.textContent, /imggen_draw/u);
  });
});

test('play receipt generatedImage is loaded immediately and drawError stays gentle', async () => {
  const state = gameState();
  const images = imageHost();
  await mounted(async method => {
    if (method === 'state') return structuredClone(state);
    if (method === 'history') return { ok: true, items: [] };
    if (method === 'play') return { ok: true, receipt: { ...gameReceipt(), generatedImage: { name: 'direct.png' }, drawError: 'temporary provider failure' } };
    throw new Error(method);
  }, async root => {
    await click(root.querySelector('.fx-primary'));
    const receipt = root.querySelector('.fx-receipt-body');
    assert.match(receipt.textContent, /temporary provider failure/u);
    assert.match(receipt.textContent, /文字手账已正常保存/u);
    await settle();
    assert.deepEqual(images.calls, [{ method: 'image', args: [{ name: 'direct.png' }] }]);
    assert.equal(receipt.querySelectorAll('img').length, 1);
  }, undefined, images);
});

test('panel displays a rejected invoke error in the UI', async () => {
  await mounted(async () => { throw new Error('invoke-transport-failure'); }, root => {
    assert.ok(root.childNodes.length > 0);
    assert.match(root.textContent, /invoke-transport-failure/u);
  });
});

test('panel displays an ok:false invoke result in the UI', async () => {
  await mounted(async () => ({ ok: false, error: 'invoke-business-failure' }), root => {
    assert.ok(root.childNodes.length > 0);
    assert.match(root.textContent, /invoke-business-failure/u);
  });
});

const settle = async () => {
  await new Promise(resolve => setImmediate(resolve));
  await new Promise(resolve => setImmediate(resolve));
};

async function click(element) {
  assert.ok(element, 'click target must exist');
  assert.equal(element.disabled, false, 'click target must be enabled');
  await Promise.all([...element.listeners.get('click') ?? []].map(handler => handler({ target: element })));
  await settle();
}

function fakeClock() {
  let now = 0;
  let nextId = 0;
  const timers = new Map();
  return {
    timers,
    view: {
      setTimeout(handler, delay) {
        const id = ++nextId;
        timers.set(id, { at: now + delay, handler });
        return id;
      },
      clearTimeout(id) { timers.delete(id); },
    },
    async advance(duration) {
      const target = now + duration;
      while (true) {
        const next = [...timers.entries()].sort((left, right) => left[1].at - right[1].at)[0];
        if (!next || next[1].at > target) break;
        now = next[1].at;
        timers.delete(next[0]);
        next[1].handler();
        await settle();
      }
      now = target;
    },
  };
}

function gameState() {
  return {
    ...structuredClone(initialState),
    drawConfig: { ...structuredClone(initialState.drawConfig), mode: 'delegate' },
    profile: { totalPlays: 0, domains: Object.fromEntries(['air', 'water', 'snow', 'rock', 'park'].map(id => [id, { level: 1, xp: 0 }])) },
    album: {}, souvenirs: {}, unlockedGear: ['basic-suit', 'action-cam'],
  };
}

function gameReceipt(count = 1) {
  return {
    sport: { id: 'skydiving', name: '跳伞', tag: '空中' },
    caption: `我把第 ${count} 朵云藏进了口袋。`,
    draw: { tool: 'custom_draw', send: true, prompt: `sky ${count}` },
    storyContext: {
      weather: { id: 'golden-sunset', name: '黄金日落' }, outcome: 'great', domain: 'air', domainLevel: 2, leveledUp: true,
      gear: { id: 'action-cam', name: '运动相机' }, totalPlays: count, sportCount: count,
      souvenir: { id: 'cloud-pin', name: '云端别针', desc: '把云留在手账里。' },
    },
  };
}

test('departure presets fill unlocked gear and pack, persist mutations, and pass mood to play', async () => {
  const state = gameState();
  state.packItems = [{ id: 'shell', name: '贝壳' }];
  state.moodOptions = [{ id: 'happy', label: '开心' }];
  state.presets = [
    { id: 'sunset', name: '日落行囊', weather: 'golden-sunset', gear: 'action-cam', packItemId: 'shell' },
    { id: 'locked', name: '未解锁行囊', weather: '', gear: 'locked-gear', packItemId: '' },
    { id: 'random', name: '轻装随机', weather: '', gear: '', packItemId: '' },
  ];
  const calls = [];
  await mounted(async (method, args) => {
    calls.push({ method, args });
    if (method === 'state') return structuredClone(state);
    if (method === 'history') return { ok: true, items: [] };
    if (method === 'savePreset') state.presets.push({ id: 'saved', ...args[0] });
    else if (method === 'deletePreset') state.presets = state.presets.filter(item => item.id !== args[0].id);
    else if (method === 'play') return { ok: true, receipt: { ...gameReceipt(), draw: null } };
    else throw new Error(method);
    return { ok: true, presets: structuredClone(state.presets) };
  }, async root => {
    const weather = root.querySelector('.fx-weather-select');
    const gear = root.querySelector('.fx-gear-select');
    const pack = root.querySelector('.fx-pack-select');
    const mood = root.querySelector('.fx-mood-select');
    const preset = name => root.querySelector('.fx-preset-list').querySelectorAll('button').find(item => item.textContent === name);
    assert.deepEqual(pack.children.map(item => item.value), ['', 'shell']);
    assert.deepEqual(mood.children.map(item => [item.value, item.textContent]), [['', '不指定心情'], ['happy', '开心']]);
    await click(preset('日落行囊'));
    assert.deepEqual([weather.value, gear.value, pack.value], ['golden-sunset', 'action-cam', 'shell']);
    await click(preset('未解锁行囊'));
    assert.deepEqual([weather.value, gear.value, pack.value], ['', 'action-cam', '']);
    assert.match(root.querySelector('.fx-preset-status').textContent, /尚未解锁/u);
    await click(preset('轻装随机'));
    assert.deepEqual([weather.value, gear.value, pack.value], ['', '', '']);
    await click(preset('日落行囊'));
    mood.value = 'happy';
    root.querySelector('.fx-preset-name').value = '  周末  ';
    await click(root.querySelector('.fx-presets').querySelectorAll('button').find(item => item.textContent === '存为预设'));
    assert.deepEqual(calls.find(item => item.method === 'savePreset').args, [{ name: '周末', weather: 'golden-sunset', gear: 'action-cam', packItemId: 'shell' }]);
    assert.ok(preset('周末'));
    assert.match(root.querySelector('.fx-preset-status').textContent, /已保存/u);
    await click(root.querySelector('.fx-primary'));
    assert.deepEqual(calls.find(item => item.method === 'play').args, [{ weather: 'golden-sunset', gear: 'action-cam', mood: 'happy', packItemId: 'shell' }]);
    assert.equal(mood.value, 'happy', 'refresh preserves the selected mood');
    await click(root.querySelector('.fx-preset-list').querySelectorAll('button').find(item => item.getAttribute('aria-label') === '删除预设：周末'));
    assert.deepEqual(calls.find(item => item.method === 'deletePreset').args, [{ id: 'saved' }]);
    assert.equal(preset('周末'), undefined);
    assert.match(root.querySelector('.fx-preset-status').textContent, /已删除/u);
    mood.value = '';
    await click(root.querySelector('.fx-primary'));
    assert.equal(Object.hasOwn(calls.filter(item => item.method === 'play').at(-1).args[0], 'mood'), false);
  });
});

test('preset limit, invalid names and rejected saves preserve local selections and allow retry', async () => {
  const state = gameState();
  state.presets = Array.from({ length: 6 }, (_, index) => ({ id: `preset-${index}`, name: `行囊${index}`, weather: '', gear: '', packItemId: '' }));
  let saves = 0;
  await mounted(async (method, args) => {
    if (method === 'state') return structuredClone(state);
    if (method === 'history') return { ok: true, items: [] };
    if (method === 'deletePreset') { state.presets.shift(); return { ok: true, presets: structuredClone(state.presets) }; }
    if (method === 'savePreset') {
      saves += 1;
      if (saves === 1) return { ok: false, error: '暂时无法保存' };
      return { ok: true, presets: [...state.presets, { id: 'retry', ...args[0] }] };
    }
    throw new Error(method);
  }, async root => {
    const save = root.querySelector('.fx-presets').querySelectorAll('button').find(item => item.textContent === '存为预设');
    assert.equal(save.disabled, true);
    await click(root.querySelector('.fx-preset-list').querySelector('.fx-delete'));
    assert.equal(save.disabled, false);
    const name = root.querySelector('.fx-preset-name');
    for (const invalid of ['', ' '.repeat(3), '长'.repeat(25)]) {
      name.value = invalid;
      await click(save);
      assert.equal(saves, 0);
    }
    name.value = '重试行囊';
    await click(save);
    assert.match(root.querySelector('.fx-preset-status').textContent, /暂时无法保存/u);
    assert.equal(name.value, '重试行囊');
    assert.equal(save.disabled, false);
    await click(save);
    assert.equal(saves, 2);
    assert.equal(save.disabled, true);
    assert.match(root.querySelector('.fx-preset-list').textContent, /重试行囊/u);
  });
});

test('three sport templates only fill editable fields until the form is manually submitted', async () => {
  const calls = [];
  await mounted(async (method, args) => {
    calls.push({ method, args });
    if (method === 'state') return gameState();
    if (method === 'history') return { ok: true, items: [] };
    if (method === 'addSport') return { ok: true, sport: { id: 'generated-id' } };
    throw new Error(method);
  }, async root => {
    await click(root.querySelector('.fx-add-toggle'));
    const form = root.querySelector('.fx-add-form');
    const templates = form.querySelector('.fx-sport-templates').querySelectorAll('button');
    assert.deepEqual(templates.map(item => item.textContent), ['水上极限模板', '城市跑酷模板', '极地雪原模板']);
    const initialCalls = calls.length;
    for (const [index, template] of templates.entries()) {
      assert.equal(template.type, 'button');
      await click(template);
      for (const key of ['id', 'name', 'tag', 'scene', 'pose', 'props', 'light', 'caption', 'captions']) {
        assert.ok(form.querySelector(`.fx-custom-${key}`).value.trim(), `${key} is filled`);
      }
      assert.equal(form.querySelector('.fx-custom-domain').value, ['water', 'park', 'snow'][index]);
      assert.equal(new Set(form.querySelector('.fx-custom-captions').value.split('\n')).size, 3);
      assert.equal(calls.length, initialCalls, 'template clicks must not invoke any host action');
    }
    form.querySelector('.fx-custom-name').value = '我的雪原';
    for (const handler of form.listeners.get('submit')) await handler({ preventDefault() {} });
    const add = calls.filter(item => item.method === 'addSport');
    assert.equal(add.length, 1);
    assert.equal(add[0].args[0].name, '我的雪原');
    assert.equal(add[0].args[0].domain, 'snow');
    assert.equal(add[0].args[0].captions.length, 3);
    assert.ok(add[0].args[0].pose);
    assert.ok(add[0].args[0].light);
  });
});

test('sport-pack export defaults to all eligible IDs and exports only checked sports', async () => {
  const state = gameState();
  state.sports.push({ id: 'custom-surf', name: '自建冲浪', isCustom: true }, { id: 'skiing', name: '滑雪' });
  state.customLocations = { skydiving: [{ id: 'local-cliff', name: '自建地标' }], 'custom-surf': [{ id: 'bay' }], skiing: [] };
  const calls = [];
  const host = journeyHost();
  await mounted(async (method, args) => {
    if (method === 'state') return structuredClone(state);
    if (method === 'history') return { ok: true, items: [] };
    calls.push({ method, args });
    if (method === 'exportSports') return { ok: true, pack: { customSports: [], customLocations: {} } };
    throw new Error(method);
  }, async root => {
    const open = root.querySelector('.fx-pack-actions').querySelectorAll('button').find(item => item.textContent === '导出运动包');
    await click(open);
    const modal = root.querySelector('.fx-export-modal');
    assert.equal(modal.hidden, false);
    const choices = modal.querySelector('.fx-export-choices').querySelectorAll('input');
    assert.deepEqual(choices.map(item => item.value), ['custom-surf', 'skydiving']);
    assert.ok(choices.every(item => item.type === 'checkbox' && item.checked));
    assert.equal(calls.length, 0, 'opening the dialog does not export');
    choices.forEach(item => { item.checked = false; });
    await click(modal.querySelector('.fx-export-submit'));
    assert.match(modal.textContent, /至少选择一项/u);
    assert.equal(calls.length, 0);
    choices[1].checked = true;
    await click(modal.querySelector('.fx-export-submit'));
    assert.deepEqual(calls, [{ method: 'exportSports', args: [{ sportIds: ['skydiving'] }] }]);
    assert.equal(host.downloads.length, 1);
    assert.equal(host.revoked.length, 1);
    assert.equal(modal.hidden, true);
    await click(open);
    await click(modal.querySelector('.fx-export-submit'));
    assert.deepEqual(calls.at(-1).args, [{ sportIds: ['custom-surf', 'skydiving'] }]);
  }, undefined, host);
});

test('sport-pack export explains an empty catalog without invoking export', async () => {
  await mounted(async method => {
    if (method === 'state') return gameState();
    if (method === 'history') return { ok: true, items: [] };
    throw new Error(`Unexpected action: ${method}`);
  }, async root => {
    await click(root.querySelector('.fx-pack-actions').querySelectorAll('button').find(item => item.textContent === '导出运动包'));
    assert.match(root.querySelector('.fx-export-dialog').textContent, /暂无可导出/u);
    assert.equal(root.querySelector('.fx-export-submit').disabled, true);
  });
});

function recordReceipt(state, receipt) {
  const count = receipt.storyContext.totalPlays;
  state.last = { sportId: receipt.sport.id, sportName: receipt.sport.name, caption: receipt.caption, prompt: receipt.draw?.prompt ?? '', at: `2026-12-02T00:00:${String(count).padStart(2, '0')}.000Z` };
  state.history.push({ ...state.last });
  state.profile.totalPlays = count;
  state.profile.domains.air = { level: 2, xp: 55 };
  state.album.skydiving = { count, bestOutcome: 'great' };
  state.souvenirs['cloud-pin'] = { ...receipt.storyContext.souvenir, count, sportId: receipt.sport.id };
}

function imageHost() {
  const calls = [];
  const revoked = [];
  return {
    calls, revoked,
    view: { Blob, URL: { createObjectURL: () => 'blob:postcard', revokeObjectURL: url => revoked.push(url) } },
    host: { invokeBinary: async (method, args) => { calls.push({ method, args }); return new Blob(['png'], { type: 'image/png' }); } },
  };
}

test('single-file client imports in a fresh Node process without touching DOM globals', async () => {
  const source = await readFile(join(packageDir, 'dist/webui.js'), 'utf8');
  assert.doesNotMatch(source, /\bimport\s*(?:[('"{*]|[\w$]+\s+from)|\brequire\s*\(/u);
  const result = spawnSync(process.execPath, ['--input-type=module', '-e', `
    for (const key of ['document', 'window']) {
      Object.defineProperty(globalThis, key, { get() { throw new Error('DOM touched: ' + key); } });
    }
    const module = await import(${JSON.stringify(pathToFileURL(join(packageDir, 'dist/webui.js')).href)});
    if (typeof module.default.panels.play.mount !== 'function') process.exit(1);
  `], { encoding: 'utf8' });
  assert.equal(result.status, 0, result.stderr);
});

test('heatmap shows exactly 84 local calendar days, four intensities and accessible daily counts', async () => {
  const today = new Date();
  const dayKey = offset => {
    const date = new Date(today.getFullYear(), today.getMonth(), today.getDate() - offset, 12);
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
  };
  const state = { ...gameState(), dailyCounts: { [dayKey(0)]: 8, [dayKey(1)]: 2, [dayKey(2)]: 1, [dayKey(84)]: 9 }, dailyCountsStart: dayKey(120) };
  const calls = [];
  await mounted(async (method, args) => {
    calls.push({ method, args });
    if (method === 'state') return state;
    if (method === 'history') return { ok: true, items: [] };
    throw new Error(method);
  }, root => {
    const heatmap = root.querySelector('.fx-heatmap');
    const cells = heatmap.querySelectorAll('.fx-heat-cell');
    assert.equal(cells.length, 84);
    assert.equal(new Set(cells.map(cell => cell.dataset.date)).size, 84);
    assert.equal(cells[0].dataset.date, dayKey(83));
    assert.equal(cells.at(-1).dataset.date, dayKey(0));
    assert.deepEqual(cells.slice(-4).map(cell => cell.getAttribute('data-level')), ['0', '1', '2', '3']);
    assert.equal(cells.at(-1).getAttribute('title'), `${dayKey(0)} · 出行 8 次`);
    assert.ok(cells.every(cell => cell.tabIndex === 0 && cell.getAttribute('aria-label')));
    for (const handler of cells.at(-2).listeners.get('focus')) handler();
    assert.match(heatmap.textContent, /出行 2 次/u);
    assert.ok(heatmap.textContent.includes(`自 ${dayKey(120)} 起统计；下方时间线仅展示最近 50 条`));
    assert.deepEqual(calls.find(call => call.method === 'history').args, [{ limit: 50 }]);
    assert.ok(calls.every(call => ['state', 'history', 'image'].includes(call.method)));
    assert.match(root.querySelector('style').textContent, /grid-template-columns:repeat\(12,14px\);grid-template-rows:repeat\(7,14px\)/u);
  });
  await mounted(async method => method === 'state' ? gameState() : { ok: true, items: [] }, root => {
    assert.equal(root.querySelectorAll('.fx-heat-cell').length, 84);
    assert.ok(root.querySelectorAll('.fx-heat-cell').every(cell => cell.getAttribute('data-level') === '0'));
    assert.match(root.querySelector('.fx-heatmap').textContent, /首次出发后开始记录/u);
  });
});

test('timeline toggles postcard wall with photos, text cards, postmarks and moods; refresh preserves choice', async () => {
  const images = imageHost();
  const entries = [
    { at: '2026-12-01T10:00:00Z', sportId: 'skydiving', sportName: '跳伞', caption: '<script>清新文字</script>', location: { name: '云端' }, mood: 'curious' },
    { at: '2026-12-02T10:00:00Z', sportId: 'skydiving', sportName: '跳伞', image: 'new.png', caption: '照片文案', location: { name: '海岸' }, mood: { id: 'breezy', label: '吹海风' } },
  ];
  const state = { ...gameState(), last: entries[1], history: entries, moodOptions: [{ id: 'curious', label: '好奇探险' }] };
  await mounted(async method => method === 'state' ? state : { ok: true, items: entries }, async root => {
    const controls = root.querySelector('.fx-history-controls');
    const [list, wall] = controls.querySelectorAll('button');
    assert.equal(list.getAttribute('aria-pressed'), 'true');
    assert.equal(root.querySelector('.fx-history').querySelectorAll('details').length, 2);
    await click(wall);
    assert.equal(wall.getAttribute('aria-pressed'), 'true');
    assert.equal(list.getAttribute('aria-pressed'), 'false');
    const cards = root.querySelectorAll('.fx-polaroid');
    assert.equal(cards.length, 2, 'state.last must not duplicate a history entry');
    assert.equal(cards[0].querySelectorAll('img').length, 1);
    assert.match(cards[0].textContent, /海岸.*照片文案.*吹海风/u);
    assert.match(cards[1].querySelector('.fx-paper').textContent, /<script>清新文字<\/script>/u);
    assert.equal(cards[1].querySelector('script'), null);
    assert.match(cards[1].textContent, /好奇探险/u);
    assert.equal(cards.every(card => card.querySelector('.fx-stamp')?.getAttribute('role') === 'img'), true);
    await click(root.querySelectorAll('button').find(item => item.textContent === '刷新'));
    assert.equal(wall.getAttribute('aria-pressed'), 'true');
    assert.equal(root.querySelectorAll('.fx-polaroid').length, 2);
    await click(list);
    assert.equal(root.querySelectorAll('.fx-polaroid').length, 0);
    assert.equal(root.querySelector('.fx-history').querySelectorAll('details').length, 2);
  }, undefined, images);
});

test('catalog renders locked silhouettes and clues for all three kinds with accurate SVG rings', async () => {
  const state = gameState();
  state.collectionCatalog = {
    sports: [{ id: 'skydiving', name: '跳伞', unlocked: true }, { id: 'surf', name: '冲浪', unlocked: false, clue: '追随海风' }],
    locations: [{ id: 'coast', name: '海岸', unlocked: false, clue: '前往海岸' }],
    souvenirs: [{ id: 'pin', name: '云徽章', unlocked: true }, { id: 'shell', name: '贝壳', unlocked: false, clue: '寻找潮汐' }],
  };
  await mounted(async method => method === 'state' ? state : { ok: true, items: [] }, async root => {
    const overview = root.querySelector('.fx-collection-overview');
    assert.equal(root.querySelector('.fx-journal').firstChild, overview);
    const rings = overview.querySelectorAll('svg');
    assert.deepEqual(rings.map(ring => ring.getAttribute('aria-label')), ['运动 1 / 2', '地标 0 / 1', '纪念品 1 / 2']);
    assert.ok(rings.every(ring => ring.getAttribute('role') === 'img'));
    assert.deepEqual(overview.querySelectorAll('.fx-ring-value').map(circle => circle.getAttribute('stroke-dashoffset')), ['50', '100', '50']);
    const locked = root.querySelectorAll('.fx-locked');
    assert.equal(locked.length, 3);
    assert.ok(locked.every(card => card.querySelector('.fx-silhouette') && card.querySelector('.fx-clue') && card.getAttribute('title').startsWith('未解锁：')));
    assert.deepEqual(locked.map(card => card.querySelector('.fx-clue').textContent), ['解锁线索：追随海风', '解锁线索：前往海岸', '解锁线索：寻找潮汐']);
    await click(root.querySelectorAll('button').find(item => item.dataset.filter === 'locked'));
    assert.match(root.querySelector('.fx-album').textContent, /冲浪/u);
    assert.equal(root.querySelector('.fx-album').querySelectorAll('article').length, 1);
  });
  const empty = { ...gameState(), sports: [], collectionCatalog: { sports: [], locations: [], souvenirs: [] } };
  await mounted(async method => method === 'state' ? empty : { ok: true, items: [] }, root => {
    assert.deepEqual(root.querySelectorAll('.fx-ring-value').map(circle => circle.getAttribute('stroke-dashoffset')), ['100', '100', '100']);
    assert.doesNotMatch(root.querySelector('.fx-collection-overview').textContent, /NaN|Infinity/u);
  });
});

function journeyHost(settings = {}) {
  const clock = fakeClock();
  const draws = [];
  const exports = [];
  const downloads = [];
  const revoked = [];
  const requests = [];
  let nextURL = 0;
  const context = { fillRect() {}, fillText() {}, drawImage: (...args) => draws.push(args) };
  return {
    clock, draws, exports, downloads, revoked, requests,
    view: { ...clock.view, Blob, URL: { createObjectURL: () => `blob:journey-${++nextURL}`, revokeObjectURL: url => revoked.push(url) } },
    host: { invokeBinary: async (method, args) => { requests.push({ method, args }); return new Blob(['png'], { type: 'image/png' }); } },
    setupDocument(document) {
      const create = document.createElement;
      document.createElement = tag => {
        const element = create(tag);
        if (tag === 'canvas') {
          element.getContext = () => settings.noCanvas ? null : context;
          element.toBlob = callback => {
            exports.push({ width: element.width, height: element.height });
            if (settings.holdBlob) settings.holdBlob(callback);
            else callback(settings.nullBlob ? null : new Blob(['long-png'], { type: 'image/png' }));
          };
        }
        if (tag === 'img') {
          element.naturalWidth = 4000;
          element.naturalHeight = 40000;
          Object.defineProperty(element, 'src', { set(value) {
            element.loadedURL = value;
            if (settings.holdImage) return;
            queueMicrotask(() => settings.badImage ? element.onerror?.() : element.onload?.());
          } });
        }
        if (tag === 'a' && !settings.noDownload) {
          element.download = '';
          element.click = () => downloads.push({ href: element.href, filename: element.download });
        }
        return element;
      };
    },
  };
}

function journeyState() {
  const entries = Array.from({ length: 6 }, (_, index) => ({ sportId: 'skydiving', sportName: '跳伞', caption: `旅途 ${index}`, image: `${index}.png`, at: `2026-12-0${index + 1}T10:00:00Z` }));
  return { ...gameState(), history: entries, last: entries.at(-1) };
}

test('journey export selects the latest four images, bounds canvas size and revokes download URLs', async () => {
  const host = journeyHost();
  const state = journeyState();
  await mounted(async method => method === 'state' ? state : { ok: true, items: state.history }, async root => {
    await click(root.querySelector('.fx-save-journey'));
    assert.deepEqual(host.requests.map(call => call.args[0].name), ['5.png', '4.png', '3.png', '2.png']);
    assert.ok(host.requests.every(call => call.method === 'image'));
    assert.equal(host.draws.length, 4);
    assert.deepEqual(host.exports, [{ width: 960, height: 3580 }]);
    assert.ok(host.draws.every(args => args[3] <= 896 && args[4] <= 720));
    assert.equal(host.downloads.length, 1);
    assert.match(host.downloads[0].filename, /^青空旅途长图-.*\.png$/u);
    assert.match(root.querySelector('.fx-journey-notice').textContent, /已合成 4 张/u);
    assert.equal(root.querySelector('.fx-save-journey').disabled, false);
    assert.equal(root.querySelectorAll('a').length, 0);
    await host.clock.advance(1000);
    assert.deepEqual(host.revoked, [host.downloads[0].href]);
  }, undefined, host);
  assert.equal(new Set(host.revoked).size, 5, 'download plus four cached image URLs are released');
  assert.equal(host.revoked.length, 5);
});

for (const [settings, message] of [
  [{ noCanvas: true }, /不支持 Canvas/u],
  [{ noDownload: true }, /不支持文件下载/u],
  [{ badImage: true }, /照片无法解码/u],
  [{ nullBlob: true }, /PNG 生成失败/u],
]) {
  test(`journey export handles ${Object.keys(settings)[0]} with a retryable message`, async () => {
    const host = journeyHost(settings);
    const state = journeyState();
    await mounted(async method => method === 'state' ? state : { ok: true, items: state.history }, async root => {
      await click(root.querySelector('.fx-save-journey'));
      assert.match(root.querySelector('.fx-journey-notice').textContent, message);
      assert.equal(root.querySelector('.fx-save-journey').disabled, false);
      assert.equal(host.downloads.length, 0);
    }, undefined, host);
  });
}

test('journey export explains an empty selection and limits fallback history to 50 entries', async () => {
  const state = { ...gameState(), history: Array.from({ length: 60 }, (_, index) => ({ sportName: `旅途 ${index}`, at: new Date(2026, 0, index + 1).toISOString() })) };
  await mounted(async method => {
    if (method === 'state') return state;
    throw new Error('history unavailable');
  }, async root => {
    assert.equal(root.querySelector('.fx-history').querySelectorAll('details').length, 50);
    await click(root.querySelector('.fx-save-journey'));
    assert.match(root.querySelector('.fx-journey-notice').textContent, /还没有带图记录/u);
  });
});

for (const lifecycle of ['abort', 'cleanup', 'detach']) {
  test(`journey export ignores late PNG callbacks after ${lifecycle}`, async () => {
    let finishBlob;
    const host = journeyHost({ holdBlob: callback => { finishBlob = callback; } });
    const state = journeyState();
    await mounted(async method => method === 'state' ? state : { ok: true, items: state.history }, async (root, { controller, cleanup }) => {
      const pending = click(root.querySelector('.fx-save-journey'));
      await settle();
      assert.equal(typeof finishBlob, 'function');
      if (lifecycle === 'abort') controller.abort();
      else if (lifecycle === 'cleanup') cleanup();
      else root.replaceChildren();
      finishBlob(new Blob(['png'], { type: 'image/png' }));
      await pending;
      assert.equal(host.downloads.length, 0);
      assert.equal(root.childNodes.length, 0);
    }, undefined, host);
    assert.equal(host.revoked.length, 4);
  });
}

test('journey image load cancels on unmount and clears its timeout', async () => {
  const host = journeyHost({ holdImage: true });
  const state = journeyState();
  await mounted(async method => method === 'state' ? state : { ok: true, items: state.history }, async (root, { cleanup }) => {
    const pending = click(root.querySelector('.fx-save-journey'));
    await settle();
    assert.equal(host.clock.timers.size, 1);
    cleanup();
    await pending;
    assert.equal(host.clock.timers.size, 0);
    assert.equal(host.downloads.length, 0);
  }, undefined, host);
});

test('weather and unlocked gear selections are sent by both play buttons; random omits options', async () => {
  const state = gameState();
  state.config.drawTool = '';
  const plays = [];
  await mounted(async (method, args) => {
    assert.ok(Array.isArray(args));
    if (method === 'state') return structuredClone(state);
    if (method === 'history') return { ok: true, items: [] };
    if (method === 'play') { plays.push(args); return { ok: true, receipt: { ...gameReceipt(), draw: null } }; }
    throw new Error(method);
  }, async root => {
    const weather = root.querySelector('.fx-weather-select');
    const gear = root.querySelector('.fx-gear-select');
    assert.deepEqual(weather.children.map(item => item.textContent), ['随机', '澄澈晨光', '黄金日落', '薄雾微风', '星夜微光']);
    assert.equal(weather.getAttribute('aria-label'), '天气时段');
    assert.equal(gear.children.find(item => item.value === 'drone-wide').disabled, true);
    assert.match(gear.textContent, /游玩 6 次或任一域 Lv.2/);
    weather.value = 'golden-sunset';
    gear.value = 'action-cam';
    await click(root.querySelector('.fx-primary'));
    await click(root.querySelector('.fx-sports').querySelector('button'));
    assert.deepEqual(plays, [[{ weather: 'golden-sunset', gear: 'action-cam' }], [{ sport: 'skydiving', weather: 'golden-sunset', gear: 'action-cam' }]]);
    weather.value = '';
    gear.value = '';
    await click(root.querySelector('.fx-primary'));
    assert.deepEqual(plays.at(-1), [{}]);
    gear.value = 'drone-wide';
    await click(root.querySelector('.fx-primary'));
    assert.deepEqual(plays.at(-1), [{}], 'locked gear must never be sent');
  });
});

test('eighteen stamps, five XP bars, souvenirs and album-only photos render from server state', async () => {
  const state = gameState();
  const sports = JSON.parse(await readFile(join(packageDir, 'src/data/sports.json'), 'utf8'));
  state.sports = sports.map(({ id, name, tag }) => ({ id, name, tag }));
  recordReceipt(state, gameReceipt(3));
  state.last = null;
  state.history = [];
  state.album.skydiving.lastImage = 'album.png';
  state.profile.domains.park = { level: 10, xp: 520 };
  const images = imageHost();
  await mounted(async method => method === 'state' ? structuredClone(state) : { ok: true, items: [] }, async root => {
    assert.match(root.textContent, /已解锁 1 \/ 18/);
    assert.equal(root.querySelector('.fx-collection').children.length, 18);
    assert.equal(root.querySelector('.fx-growth').querySelectorAll('progress').length, 5);
    assert.match(root.querySelector('.fx-growth').textContent, /总游玩次数 3/);
    assert.match(root.querySelector('.fx-growth').textContent, /空中 · Lv.2 · 5 \/ 50 XP/);
    assert.match(root.querySelector('.fx-growth').textContent, /已满级 · 累计 520 XP/);
    assert.equal(root.querySelectorAll('progress').at(-1).value, 50);
    assert.match(root.querySelector('.fx-collection').textContent, /游玩 3 次 · 最佳：惊艳发挥/);
    assert.match(root.querySelector('.fx-souvenirs').textContent, /获得 3 次云端别针跳伞把云留在手账里/);
    assert.equal(root.querySelector('.fx-collection').querySelectorAll('img').length, 1);
    assert.equal(root.querySelectorAll('.fx-image-empty').length, 0);
    await click(root.querySelector('.fx-head').querySelector('button'));
    assert.equal(images.calls.length, 1, 'album-only image stays cached across refresh');
    assert.deepEqual(images.revoked, []);
  }, undefined, images);
  assert.deepEqual(images.revoked, ['blob:postcard']);
});

test('automatic polling attaches the matched photo to receipt, album and history then stops', async () => {
  const state = gameState();
  const clock = fakeClock();
  const images = imageHost();
  const copied = [];
  let stateCalls = 0;
  let historyCalls = 0;
  await mounted(async (method, args) => {
    assert.ok(Array.isArray(args));
    if (method === 'state') { stateCalls += 1; return structuredClone(state); }
    if (method === 'history') { historyCalls += 1; return { ok: true, items: structuredClone(state.history) }; }
    if (method === 'play') { const receipt = gameReceipt(); recordReceipt(state, receipt); return { ok: true, receipt }; }
    throw new Error(method);
  }, async root => {
    await click(root.querySelector('.fx-primary'));
    const receipt = root.querySelector('.fx-receipt-body');
    assert.match(receipt.textContent, /黄金日落惊艳发挥运动相机/);
    assert.match(receipt.textContent, /空中熟练度 \+25 XP · Lv.2 · 升级啦/);
    assert.match(receipt.textContent, /获得纪念品：云端别针/);
    assert.equal(receipt.querySelectorAll('.fx-image-box').length, 0);
    assert.equal(receipt.querySelector('.fx-prompt-toggle').tagName, 'DETAILS');
    await click(receipt.querySelector('.fx-copy'));
    assert.deepEqual(copied, ['sky 1']);
    await clock.advance(2499);
    assert.equal(stateCalls, 2);
    await clock.advance(1);
    assert.equal(stateCalls, 3);
    assert.equal(historyCalls, 2, 'polls only request state');
    state.last.image = 'new.png';
    state.history[0].image = 'new.png';
    state.album.skydiving.lastImage = 'new.png';
    await clock.advance(2500);
    assert.equal(receipt.querySelectorAll('img').length, 1);
    assert.equal(root.querySelector('.fx-collection').querySelectorAll('img').length, 1);
    assert.deepEqual(images.calls, [{ method: 'image', args: [{ name: 'new.png' }] }]);
    assert.equal(clock.timers.size, 0);
    assert.match(root.querySelector('.fx-history').textContent, /黄金日落 · 惊艳发挥/);
    const history = root.querySelector('.fx-history').querySelectorAll('details').find(item => item.classList.contains('fx-history-item'));
    history.open = true;
    for (const handler of history.listeners.get('toggle')) handler();
    await settle();
    assert.equal(history.querySelectorAll('img').length, 1);
    await click(receipt.querySelector('.fx-preview'));
    assert.equal(root.querySelector('.fx-viewer').hidden, false);
    await click(root.querySelector('.fx-viewer').querySelector('button'));
    assert.equal(root.querySelector('.fx-viewer').hidden, true);
    await clock.advance(60000);
    assert.equal(stateCalls, 4);
  }, undefined, { view: { ...clock.view, ...images.view }, host: { ...images.host, copyText: value => copied.push(value) } });
  assert.deepEqual(images.revoked, ['blob:postcard']);
});

test('polling expires within sixty seconds and never exceeds twenty-four attempts', async () => {
  const state = gameState();
  const clock = fakeClock();
  let calls = 0;
  await mounted(async method => {
    if (method === 'state') { calls += 1; return structuredClone(state); }
    if (method === 'history') return { ok: true, items: state.history };
    const receipt = gameReceipt();
    recordReceipt(state, receipt);
    return { ok: true, receipt };
  }, async root => {
    await click(root.querySelector('.fx-primary'));
    await clock.advance(60000);
    assert.ok(calls >= 25 && calls <= 26, `initial + refresh + up to 24 polls: ${calls}`);
    assert.equal(clock.timers.size, 0);
    assert.match(root.textContent, /自动等待已结束/);
    const stopped = calls;
    await clock.advance(60000);
    assert.equal(calls, stopped);
  }, undefined, { view: clock.view });
});

for (const mode of ['text', 'dryRun', 'noDrawTool']) {
  test(`${mode} play does not schedule image polling`, async () => {
    const state = gameState();
    const clock = fakeClock();
    if (mode === 'noDrawTool') state.config.drawTool = '';
    await mounted(async method => {
      if (method === 'state') return structuredClone(state);
      if (method === 'history') return { ok: true, items: [] };
      const receipt = gameReceipt();
      if (mode === 'text') receipt.draw = null;
      if (mode === 'dryRun') receipt.dryRun = true;
      return { ok: true, receipt };
    }, async root => {
      await click(root.querySelector('.fx-primary'));
      assert.equal(clock.timers.size, 0);
      assert.equal(root.querySelector('.fx-receipt-body').querySelectorAll('.fx-image-box').length, 0);
    }, undefined, { view: clock.view });
  });
}

for (const lifecycle of ['abort', 'unmount']) {
  test(`${lifecycle} cancels polling and ignores an in-flight state response`, async () => {
    const state = gameState();
    const clock = fakeClock();
    let finish;
    let calls = 0;
    await mounted(async method => {
      if (method === 'state') {
        calls += 1;
        if (calls > 2) return new Promise(resolve => { finish = resolve; });
        return structuredClone(state);
      }
      if (method === 'history') return { ok: true, items: [] };
      const receipt = gameReceipt();
      recordReceipt(state, receipt);
      return { ok: true, receipt };
    }, async (root, { controller, cleanup }) => {
      await click(root.querySelector('.fx-primary'));
      await clock.advance(2500);
      assert.equal(typeof finish, 'function');
      await clock.advance(10000);
      assert.equal(calls, 3, 'slow requests cannot overlap');
      if (lifecycle === 'abort') controller.abort();
      else cleanup();
      assert.equal(clock.timers.size, 0);
      finish(structuredClone(state));
      await settle();
      assert.equal(root.childNodes.length, 0);
      await clock.advance(60000);
      assert.equal(calls, 3);
    }, undefined, { view: clock.view });
  });
}

test('a stale previous photo and a newer unrelated play are never used as this receipt photo', async () => {
  const state = gameState();
  recordReceipt(state, gameReceipt());
  state.last.image = 'old.png';
  state.history[0].image = 'old.png';
  const clock = fakeClock();
  const images = imageHost();
  await mounted(async method => {
    if (method === 'state') return structuredClone(state);
    if (method === 'history') return { ok: true, items: structuredClone(state.history) };
    return { ok: true, receipt: gameReceipt(2) };
  }, async root => {
    await click(root.querySelector('.fx-primary'));
    const receipt = root.querySelector('.fx-receipt-body');
    assert.equal(receipt.querySelectorAll('img').length, 0);
    const unrelated = gameReceipt(2);
    unrelated.caption = '另一个会话的同项目体验';
    recordReceipt(state, unrelated);
    state.last.image = 'other.png';
    await clock.advance(2500);
    assert.equal(receipt.querySelectorAll('img').length, 0);
    assert.equal(clock.timers.size, 2, 'unrelated image must not stop waiting');
  }, undefined, { view: { ...clock.view, ...images.view }, host: images.host });
});

test('new play replaces an old poll and rejects its late response; transient errors retry', async () => {
  const state = gameState();
  const clock = fakeClock();
  let count = 0;
  let hold = false;
  let finish;
  let failure = false;
  await mounted(async method => {
    if (method === 'state') {
      if (hold) { hold = false; return new Promise(resolve => { finish = resolve; }); }
      if (failure) { failure = false; throw new Error('temporary-offline'); }
      return structuredClone(state);
    }
    if (method === 'history') return { ok: true, items: structuredClone(state.history) };
    const receipt = gameReceipt(++count);
    recordReceipt(state, receipt);
    return { ok: true, receipt };
  }, async root => {
    await click(root.querySelector('.fx-primary'));
    hold = true;
    await clock.advance(2500);
    const stale = structuredClone(state);
    await click(root.querySelector('.fx-primary'));
    finish(stale);
    await settle();
    assert.match(root.querySelector('.fx-growth').textContent, /总游玩次数 2/);
    assert.match(root.querySelector('.fx-receipt-body').textContent, /第 2 朵云/);
    assert.equal(clock.timers.size, 2);
    failure = true;
    await clock.advance(2500);
    assert.match(root.textContent, /temporary-offline/);
    assert.equal(clock.timers.size, 2);
    await clock.advance(2500);
    assert.match(root.querySelector('.fx-growth').textContent, /总游玩次数 2/);
  }, undefined, { view: clock.view });
});

test('renders world map waypoints and expedition routes inside the panel', async () => {
  const state = gameState();
  state.sports[0].locations = [
    { id: 'loc-1', name: '雪域山谷', region: '阿尔卑斯', scenery: '云海翻涌', mapX: 52, mapY: 34 },
  ];
  state.expeditions = [
    {
      id: 'exp-1',
      name: '环太平洋逐浪线',
      desc: '海岸到山脊',
      badge: '🌊',
      active: false,
      completed: false,
      progress: 0,
      completedStopIds: [],
      stops: [{ sportId: 'badminton', locationId: 'loc-1', label: '雪域山谷' }],
    },
  ];
  await mounted(async method => {
    if (method === 'state') return structuredClone(state);
    if (method === 'history') return { ok: true, items: [] };
    return { ok: true };
  }, async root => {
    const points = root.querySelectorAll('.fx-map-point');
    assert.equal(points.length, 1);
    assert.match(root.querySelector('.fx-map-detail').textContent, /地图上有 1 处内置与自定义地标/);
    await click(points[0]);
    assert.match(points[0].getAttribute('class') ?? '', /\bfx-selected\b/);
    assert.match(root.querySelector('.fx-map-detail').textContent, /雪域山谷/);
    assert.match(root.textContent, /连环探险 · 远征路线/);
    assert.match(root.textContent, /环太平洋逐浪线/);
  });
});
