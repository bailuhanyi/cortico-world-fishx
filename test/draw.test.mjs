import test from 'node:test';
import assert from 'node:assert/strict';
import { after } from 'node:test';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { executeDirectDraw, generateImage, injectComfyWorkflow, loadDrawConfig, publicDrawConfig, saveDrawConfig, testDrawConnection } from '../src/draw.js';
import { loadState, recordPlay, saveImageBufferForLatestPlay } from '../src/state.js';
import { fishxGo, fishxInvoke, fishxState } from '../src/tools.js';

const root = await mkdtemp(join(tmpdir(), 'fishx-draw-test-'));
const imageBytes = Buffer.from('test-image-content');
const response = (body, { status = 200, contentType = 'application/json' } = {}) => ({
  ok: status >= 200 && status < 300,
  status,
  headers: { get: key => key.toLowerCase() === 'content-type' ? contentType : null },
  json: async () => body,
  arrayBuffer: async () => Uint8Array.from(body).buffer,
});

try {
  test('missing and invalid saved modes default to none while valid existing modes are preserved', async () => {
    const dataDir = join(root, 'saved-modes');
    assert.equal((await loadDrawConfig(dataDir)).mode, 'none');
    await mkdir(join(dataDir, 'fish-x'), { recursive: true });
    for (const mode of [undefined, null, '', 'invalid', 'none', 'delegate', 'api', 'local']) {
      const serialized = JSON.stringify({ mode, apiModel: 'existing-model' });
      const path = join(dataDir, 'fish-x', 'draw-config.json');
      await writeFile(path, serialized);
      const loaded = await loadDrawConfig(dataDir);
      assert.equal(loaded.mode, ['none', 'delegate', 'api', 'local'].includes(mode) ? mode : 'none');
      assert.equal(loaded.apiModel, 'existing-model');
      assert.equal(await readFile(path, 'utf8'), serialized, 'loading must not rewrite existing settings');
    }
  });

  test('delegation requires both delegate mode and an explicitly configured non-empty tool name', async () => {
    const dataDir = join(root, 'delegation-conditions');
    const env = {
      dataDir,
      sports: [{ id: 'sport-a', name: 'Sport A', tag: 'tag', domain: 'air', props: [], captions: ['caption'], souvenirs: [] }],
      buildPrompt: async () => 'generated prompt',
      pickCaption: async () => 'caption',
      fetchImpl: async () => { throw new Error('preview must not fetch'); },
    };
    for (const mode of [undefined, 'none', 'delegate', 'api', 'local']) {
      if (mode !== undefined) await saveDrawConfig(dataDir, { mode });
      for (const tool of [undefined, null, '', '   ', ' custom_draw ']) {
        const config = tool === undefined ? {} : { fishxDrawTool: tool };
        const receipt = await fishxGo({ sport: 'sport-a', dryRun: true }, { ...env, config });
        assert.equal(receipt.ok, true);
        if (mode === 'delegate' && typeof tool === 'string' && tool.trim()) {
          assert.equal(receipt.draw.tool, 'custom_draw');
        } else {
          assert.equal(receipt.draw ?? null, null);
          assert.doesNotMatch(JSON.stringify(receipt), /imggen_draw|custom_draw/u);
        }
        const state = await fishxState({ ...env, config });
        assert.equal(state.config.drawTool, tool == null ? '' : tool.trim());
      }
    }
  });

  test('draw config persists while protecting API keys', async () => {
    const initial = await loadDrawConfig(root);
    assert.equal(initial.mode, 'none');
    assert.equal(initial.apiSize, '1024x1024');
    assert.equal('delegateTool' in initial, false);
    await saveDrawConfig(root, { mode: 'api', apiKey: 'sk-test1234', apiModel: 'image-model' });
    await saveDrawConfig(root, { apiKey: '' });
    const saved = await loadDrawConfig(root);
    assert.equal(saved.apiKey, 'sk-test1234');
    const publicConfig = publicDrawConfig(saved);
    assert.equal('delegateTool' in publicConfig, false);
    assert.equal(publicConfig.hasApiKey, true);
    assert.equal(publicConfig.apiKeyMasked, 'sk-***1234');
    assert.equal('apiKey' in publicConfig, false);
    await saveDrawConfig(root, { clearApiKey: true });
    assert.equal((await loadDrawConfig(root)).apiKey, '');
    const raw = await readFile(join(root, 'fish-x', 'draw-config.json'), 'utf8');
    assert.equal(JSON.parse(raw).mode, 'api');
  });

  test('ComfyUI templates replace tokens and infer standard graph inputs', () => {
    const templated = injectComfyWorkflow({ '1': { class_type: 'Any', inputs: { text: '{{prompt}}', seed: '{{seed}}', width: '{{width}}' } } }, {
      prompt: 'a rider', seed: 42, width: 640,
    });
    assert.deepEqual(templated['1'].inputs, { text: 'a rider', seed: 42, width: 640 });
    const graph = {
      '1': { class_type: 'KSampler', inputs: { seed: 1, positive: ['2', 0], negative: ['3', 0], latent_image: ['4', 0] } },
      '2': { class_type: 'CLIPTextEncode', inputs: { text: '' } },
      '3': { class_type: 'CLIPTextEncode', inputs: { text: '' } },
      '4': { class_type: 'EmptyLatentImage', inputs: { width: 512, height: 512 } },
    };
    const result = injectComfyWorkflow(graph, { prompt: 'positive prompt', negative: 'negative prompt', seed: 99, width: 768, height: 512 });
    assert.equal(result['1'].inputs.seed, 99);
    assert.equal(result['2'].inputs.text, 'positive prompt');
    assert.equal(result['3'].inputs.text, 'negative prompt');
    assert.equal(result['4'].inputs.width, 768);
  });

  test('SD WebUI config normalizes defaults and persists string settings without exposing keys', async () => {
    const dataDir = join(root, 'sdwebui-config');
    const defaults = await loadDrawConfig(dataDir);
    assert.equal(defaults.localProtocol, 'comfyui');
    assert.equal(defaults.sdwebuiUrl, 'http://127.0.0.1:7860');
    assert.equal(defaults.sdwebuiSampler, 'DPM++ 2M');
    assert.equal(defaults.sdwebuiSteps, '24');
    assert.equal(defaults.sdwebuiCfg, '7');
    assert.equal(defaults.sdwebuiNegative, '');
    const patch = {
      mode: 'local', localProtocol: 'sdwebui', sdwebuiUrl: 'http://localhost:7861/',
      sdwebuiSampler: 'Euler a', sdwebuiSteps: '32', sdwebuiCfg: '6.5', sdwebuiNegative: 'blur',
    };
    await saveDrawConfig(dataDir, { ...patch, apiKey: 'private-api-token' });
    const saved = await loadDrawConfig(dataDir);
    const raw = JSON.parse(await readFile(join(dataDir, 'fish-x', 'draw-config.json'), 'utf8'));
    for (const [key, value] of Object.entries(patch)) {
      assert.equal(saved[key], value);
      assert.equal(raw[key], value);
    }
    const safe = publicDrawConfig(saved);
    assert.equal(safe.localProtocol, 'sdwebui');
    assert.equal(safe.hasApiKey, true);
    assert.equal('apiKey' in safe, false);
    assert.equal(JSON.stringify(safe).includes('private-api-token'), false);
    assert.equal((await saveDrawConfig(dataDir, { localProtocol: 'invalid' })).localProtocol, 'comfyui');
    const invalid = publicDrawConfig({ localProtocol: null, sdwebuiSteps: 32, sdwebuiCfg: null });
    assert.equal(invalid.localProtocol, 'comfyui');
    assert.equal(invalid.sdwebuiSteps, '24');
    assert.equal(invalid.sdwebuiCfg, '7');
  });

  test('SD WebUI posts txt2img parameters and saves raw or data URL base64 as PNG', async () => {
    const pngBytes = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=', 'base64');
    for (const prefix of ['', 'data:image/png;base64,']) {
      const result = await generateImage({
        dataDir: join(root, 'sdwebui-output'), prompt: 'a flying fish',
        config: { mode: 'local', localProtocol: 'sdwebui', sdwebuiUrl: 'http://localhost:7860///', apiSize: '768x512', sdwebuiNegative: 'bad hands', sdwebuiSteps: '35', sdwebuiCfg: '6.5', sdwebuiSampler: 'Euler a' },
        fetchImpl: async (url, options) => {
          assert.equal(url, 'http://localhost:7860/sdapi/v1/txt2img');
          assert.equal(options.method, 'POST');
          assert.equal(options.headers['Content-Type'], 'application/json');
          assert.ok(options.signal instanceof AbortSignal);
          assert.deepEqual(JSON.parse(options.body), {
            prompt: 'a flying fish', negative_prompt: 'bad hands', width: 768, height: 512,
            steps: 35, cfg_scale: 6.5, sampler_name: 'Euler a', batch_size: 1,
          });
          return response({ images: [`${prefix}${pngBytes.toString('base64')}`] });
        },
      });
      assert.equal(result.mode, 'local');
      assert.equal(result.provider, 'sdwebui');
      assert.equal(result.imagePath.startsWith(join(root, 'sdwebui-output', 'fish-x', 'images')), true);
      assert.match(result.imagePath, /\.png$/u);
      assert.deepEqual(await readFile(result.imagePath), pngBytes);
      assert.deepEqual(await readFile(new URL(result.imageUrl)), pngBytes);
    }
  });

  test('SD WebUI defaults and clamps numeric parameters and falls back to comfyNegative', async () => {
    const cases = [
      [{}, 24, 7],
      [{ sdwebuiSteps: '999', sdwebuiCfg: '99' }, 150, 30],
      [{ sdwebuiSteps: '0.5', sdwebuiCfg: '0.2' }, 1, 1],
      [{ sdwebuiSteps: '12.9', sdwebuiCfg: '4.5' }, 12, 4.5],
      [{ sdwebuiSteps: '-1', sdwebuiCfg: '0' }, 24, 7],
      [{ sdwebuiSteps: 'nope', sdwebuiCfg: 'Infinity' }, 24, 7],
      [{ sdwebuiSteps: '', sdwebuiCfg: '' }, 24, 7],
    ];
    for (const [settings, steps, cfg] of cases) {
      const result = await executeDirectDraw({
        drawConfig: { mode: 'local', localProtocol: 'sdwebui', comfyNegative: 'fallback negative', apiSize: 'invalid', ...settings },
        fetchImpl: async (url, options) => {
          assert.equal(url, 'http://127.0.0.1:7860/sdapi/v1/txt2img');
          const body = JSON.parse(options.body);
          assert.equal(body.steps, steps);
          assert.equal(body.cfg_scale, cfg);
          assert.equal(body.width, 1024);
          assert.equal(body.height, 1024);
          assert.equal(body.sampler_name, 'DPM++ 2M');
          assert.equal(body.negative_prompt, 'fallback negative');
          return response({ images: [imageBytes.toString('base64')] });
        },
      });
      assert.equal(result.ok, true);
      assert.equal(result.provider, 'sdwebui');
      assert.equal(result.extension, '.png');
      assert.deepEqual(result.buffer, imageBytes);
    }
  });

  test('SD WebUI reports HTTP errors, missing images, invalid base64 and timeouts', async () => {
    const drawConfig = { mode: 'local', localProtocol: 'sdwebui' };
    for (const status of [400, 500]) {
      const fetchImpl = async () => response({}, { status });
      const failed = await executeDirectDraw({ drawConfig, fetchImpl });
      assert.deepEqual(failed, { ok: false, error: `SD WebUI: HTTP ${status}` });
      await assert.rejects(generateImage({ dataDir: root, drawConfig, fetchImpl }), new RegExp(`SD WebUI: HTTP ${status}`, 'u'));
    }
    for (const images of [undefined, [], [null], [''], ['   '], [42]]) {
      const failed = await executeDirectDraw({ drawConfig, fetchImpl: async () => response({ images }) });
      assert.equal(failed.ok, false);
      assert.match(failed.error, /SD WebUI.*no image/u);
    }
    for (const image of ['!!!', 'a', 'abc==', 'data:image/png;base64,', 'data:text/plain;base64,YQ==']) {
      const failed = await executeDirectDraw({ drawConfig, fetchImpl: async () => response({ images: [image] }) });
      assert.equal(failed.ok, false);
      assert.match(failed.error, /SD WebUI.*invalid base64/u);
    }
    const timedOut = await executeDirectDraw({
      drawConfig, timeoutMs: 5,
      fetchImpl: async (url, { signal }) => new Promise((resolve, reject) => {
        const keepAlive = setTimeout(() => reject(new Error('abort signal did not fire')), 1000);
        signal.addEventListener('abort', () => { clearTimeout(keepAlive); reject(signal.reason); }, { once: true });
      }),
    });
    assert.deepEqual(timedOut, { ok: false, error: 'SD WebUI generation timed out' });
  });

  test('SD WebUI connection reports model counts and falls back when sd-models is unavailable', async () => {
    const drawConfig = { mode: 'local', localProtocol: 'sdwebui', sdwebuiUrl: 'http://localhost:7860/' };
    for (const models of [[], [{ title: 'model-a' }, { title: 'model-b' }]]) {
      const result = await testDrawConnection({ drawConfig, fetchImpl: async (url, options) => {
        assert.equal(url, 'http://localhost:7860/sdapi/v1/sd-models');
        assert.equal(options.method, 'GET');
        assert.ok(options.signal instanceof AbortSignal);
        return response(models);
      } });
      assert.equal(result.ok, true);
      assert.equal(result.modelCount, models.length);
      assert.match(result.message, new RegExp(`${models.length} models available`, 'u'));
    }
    const calls = [];
    const fallback = await testDrawConnection({ drawConfig, fetchImpl: async url => {
      calls.push(url);
      return url.endsWith('/sd-models') ? response({}, { status: 404 }) : response({ sd_model_checkpoint: 'model-a' });
    } });
    assert.equal(fallback.ok, true);
    assert.match(fallback.message, /model count unavailable/u);
    assert.deepEqual(calls, ['http://localhost:7860/sdapi/v1/sd-models', 'http://localhost:7860/sdapi/v1/options']);
    for (const fetchImpl of [
      async () => response({}, { status: 503 }),
      async () => { throw new Error('connection refused'); },
      async () => response({}),
      async url => response({}, { status: url.endsWith('/sd-models') ? 404 : 500 }),
    ]) {
      const failed = await testDrawConnection({ drawConfig, fetchImpl });
      assert.equal(failed.ok, false);
      assert.match(failed.message, /HTTP 503|connection refused|invalid model list|HTTP 500/u);
    }
  });

  test('SD WebUI integrates with the existing play image persistence', async () => {
    const dataDir = join(root, 'sdwebui-integration');
    await saveDrawConfig(dataDir, { mode: 'local', localProtocol: 'sdwebui' });
    const generated = await fishxGo({ sport: 'sport-a' }, {
      dataDir, config: {},
      sports: [{ id: 'sport-a', name: 'Sport A', tag: 'tag', domain: 'air', props: [], captions: ['caption'], souvenirs: [] }],
      buildPrompt: async () => 'generated prompt', pickCaption: async () => 'caption',
      fetchImpl: async () => response({ images: [imageBytes.toString('base64')] }),
    });
    assert.equal(generated.drawMode, 'local');
    assert.equal(generated.generatedImage.bytes, imageBytes.length);
    assert.equal((await loadState(dataDir)).recent.at(-1).image, generated.generatedImage.name);
    assert.deepEqual(await readFile(join(dataDir, 'fish-x', 'images', generated.generatedImage.name)), imageBytes);
  });

  test('default local protocol still generates with ComfyUI', async () => {
    const calls = [];
    const result = await executeDirectDraw({ drawConfig: { mode: 'local' }, fetchImpl: async url => {
      calls.push(url);
      if (url.endsWith('/prompt')) return response({ prompt_id: 'job-1' });
      if (url.endsWith('/history/job-1')) return response({ 'job-1': { outputs: { '9': { images: [{ filename: 'result.png' }] } } } });
      return response(imageBytes, { contentType: 'image/png' });
    } });
    assert.equal(result.ok, true);
    assert.deepEqual(result.buffer, imageBytes);
    assert.deepEqual(calls, ['http://127.0.0.1:8188/prompt', 'http://127.0.0.1:8188/history/job-1', 'http://127.0.0.1:8188/view?filename=result.png&subfolder=&type=output']);
  });

  test('delegate and none connection checks never fetch', async () => {
    for (const mode of ['delegate', 'none']) {
      const result = await testDrawConnection({ drawConfig: { mode, localProtocol: 'sdwebui' }, fetchImpl: async () => { throw new Error('should not fetch'); } });
      assert.deepEqual(result, { ok: true, message: 'No direct connection required' });
    }
  });

  test('OpenAI image API decodes generated bytes and direct errors are returned', async () => {
    const calls = [];
    const fetchImpl = async (url, options) => {
      calls.push({ url, options });
      return response({ data: [{ b64_json: imageBytes.toString('base64') }] });
    };
    const result = await executeDirectDraw({ drawConfig: { mode: 'api', apiBaseUrl: 'https://example.test', apiKey: 'secret', apiModel: 'model' }, prompt: 'prompt', fetchImpl });
    assert.equal(result.ok, true);
    assert.deepEqual(result.buffer, imageBytes);
    assert.equal(calls[0].url, 'https://example.test/v1/images/generations');
    assert.equal(JSON.parse(calls[0].options.body).prompt, 'prompt');
    const failed = await executeDirectDraw({ drawConfig: { mode: 'api' }, prompt: 'prompt', fetchImpl });
    assert.equal(failed.ok, false);
    assert.match(failed.error, /apiBaseUrl and apiKey/);
  });

  test('delegate mode always uses the plugin draw tool setting', async () => {
    const dataDir = join(root, 'delegate');
    await saveDrawConfig(dataDir, { mode: 'delegate', delegateTool: 'stale-modal-tool' });
    const result = await fishxGo({ sport: 'sport-a', dryRun: true }, {
      dataDir,
      config: { fishxDrawTool: 'custom_draw' },
      sports: [{ id: 'sport-a', name: 'Sport A', tag: 'tag', domain: 'air', props: [], captions: ['caption'], souvenirs: [] }],
      buildPrompt: async () => 'generated prompt',
      pickCaption: async () => 'caption',
    });
    assert.equal(result.draw.tool, 'custom_draw');
    assert.equal('delegateTool' in await loadDrawConfig(dataDir), false);
  });

  test('connection test routes and catches failed requests', async () => {
    let requested;
    const ok = await testDrawConnection({ drawConfig: { mode: 'local', comfyUrl: 'http://localhost:8188/' }, fetchImpl: async url => { requested = url; return response({}); } });
    assert.deepEqual(ok, { ok: true, message: 'ComfyUI connection successful' });
    assert.equal(requested, 'http://localhost:8188/system_stats');
    const bad = await testDrawConnection({ drawConfig: { mode: 'api', apiBaseUrl: 'https://example.test', apiKey: 'key' }, fetchImpl: async () => response({}, { status: 401 }) });
    assert.equal(bad.ok, false);
    assert.equal(bad.message, 'HTTP 401');
  });

  test('binary image saves and binds to latest play; API state never exposes key', async () => {
    const dataDir = join(root, 'integration');
    await recordPlay(dataDir, 'sport-a', 'caption', { sportName: 'Sport A', sportId: 'sport-a' });
    const saved = await saveImageBufferForLatestPlay(dataDir, { buffer: imageBytes, extension: '.png', sourceLabel: 'api' });
    const state = await loadState(dataDir);
    assert.equal(state.recent.at(-1).image, saved.name);
    assert.equal(state.album['sport-a'].lastImage, saved.name);
    assert.equal(state.images[saved.sha256].bytes, imageBytes.length);

    const env = { dataDir, config: {}, sports: [], fetchImpl: async () => { throw new Error('should not fetch'); } };
    await saveDrawConfig(dataDir, { apiKey: 'secret-token' });
    const view = await fishxState(env);
    assert.equal(view.drawConfig.hasApiKey, true);
    assert.equal(JSON.stringify(view).includes('secret-token'), false);
    const receipt = await fishxInvoke('saveDrawConfig', [{ apiKey: '' }], env);
    assert.equal(receipt.drawConfig.hasApiKey, true);
    await saveDrawConfig(dataDir, { mode: 'api', apiBaseUrl: 'https://example.test', apiKey: 'sk-test1234' });
    const generated = await fishxGo({ sport: 'sport-a' }, {
      ...env,
      sports: [{ id: 'sport-a', name: 'Sport A', tag: 'tag', domain: 'air', props: [], captions: ['caption'], souvenirs: [] }],
      buildPrompt: async () => 'generated prompt',
      pickCaption: async () => 'caption',
      fetchImpl: async () => response({ data: [{ b64_json: imageBytes.toString('base64') }] }),
    });
    assert.equal(generated.drawMode, 'api');
    assert.equal(generated.generatedImage.bytes, imageBytes.length);
    assert.equal(generated.draw, null);
    assert.equal((await loadState(dataDir)).recent.at(-1).image, generated.generatedImage.name);
  });
} finally {
  after(async () => { await rm(root, { recursive: true, force: true }); });
}


