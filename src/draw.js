import { randomUUID } from 'node:crypto';
import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const DEFAULTS = Object.freeze({
  mode: 'delegate', apiProtocol: 'openai-images', apiBaseUrl: '', apiKey: '', apiModel: '',
  apiSize: '1024x1024', comfyUrl: 'http://127.0.0.1:8188', comfyWorkflow: '',
  comfyNegative: 'lowres, bad anatomy, bad hands, text, watermark, error, blurry',
  localProtocol: 'comfyui', sdwebuiUrl: 'http://127.0.0.1:7860', sdwebuiSampler: 'DPM++ 2M',
  sdwebuiSteps: '24', sdwebuiCfg: '7', sdwebuiNegative: '',
});

export const DEFAULT_COMFY_WORKFLOW = Object.freeze({
  '3': { class_type: 'KSampler', inputs: { seed: '{{seed}}', steps: 20, cfg: 8, sampler_name: 'euler', scheduler: 'normal', denoise: 1, model: ['4', 0], positive: ['6', 0], negative: ['7', 0], latent_image: ['5', 0] } },
  '4': { class_type: 'CheckpointLoaderSimple', inputs: { ckpt_name: 'v1-5-pruned-emaonly.safetensors' } },
  '5': { class_type: 'EmptyLatentImage', inputs: { width: '{{width}}', height: '{{height}}', batch_size: 1 } },
  '6': { class_type: 'CLIPTextEncode', inputs: { text: '{{prompt}}', clip: ['4', 1] } },
  '7': { class_type: 'CLIPTextEncode', inputs: { text: '{{negative}}', clip: ['4', 1] } },
  '8': { class_type: 'VAEDecode', inputs: { samples: ['3', 0], vae: ['4', 2] } },
  '9': { class_type: 'SaveImage', inputs: { filename_prefix: 'fishx', images: ['8', 0] } },
});

const isRecord = value => value && typeof value === 'object' && !Array.isArray(value);
const asString = (value, fallback) => typeof value === 'string' ? value : fallback;
const configPath = dataDir => join(dataDir, 'fish-x', 'draw-config.json');

function normalizeConfig(value = {}) {
  const config = { ...DEFAULTS, ...(isRecord(value) ? value : {}) };
  delete config.delegateTool;
  if (!['delegate', 'api', 'local', 'none'].includes(config.mode)) config.mode = DEFAULTS.mode;
  if (!['openai-images', 'openai-chat', 'gemini'].includes(config.apiProtocol)) config.apiProtocol = DEFAULTS.apiProtocol;
  if (!['comfyui', 'sdwebui'].includes(config.localProtocol)) config.localProtocol = DEFAULTS.localProtocol;
  for (const key of Object.keys(DEFAULTS)) config[key] = asString(config[key], DEFAULTS[key]);
  return config;
}

export async function loadDrawConfig(dataDir) {
  try { return normalizeConfig(JSON.parse(await readFile(configPath(dataDir), 'utf8'))); }
  catch { return normalizeConfig(); }
}

export async function saveDrawConfig(dataDir, patch = {}) {
  const current = await loadDrawConfig(dataDir);
  const next = { ...current };
  if (isRecord(patch)) {
    for (const key of Object.keys(DEFAULTS)) {
      if (key === 'apiKey') continue;
      if (typeof patch[key] === 'string') next[key] = patch[key];
    }
    if (patch.clearApiKey === true) next.apiKey = '';
    else if (typeof patch.apiKey === 'string' && patch.apiKey.length > 0) next.apiKey = patch.apiKey;
  }
  const normalized = normalizeConfig(next);
  const directory = join(dataDir, 'fish-x');
  const destination = configPath(dataDir);
  const temporary = join(directory, `.draw-config-${process.pid}-${randomUUID()}.tmp`);
  await mkdir(directory, { recursive: true });
  try {
    await writeFile(temporary, `${JSON.stringify(normalized, null, 2)}\n`, { encoding: 'utf8', flag: 'wx' });
    await rename(temporary, destination);
  } finally { await rm(temporary, { force: true }).catch(() => {}); }
  return normalized;
}

export function publicDrawConfig(config = {}) {
  const normalized = normalizeConfig(config);
  const { apiKey, ...safe } = normalized;
  const prefix = apiKey?.startsWith('sk-') ? 'sk-' : apiKey?.slice(0, 2);
  return { ...safe, hasApiKey: Boolean(apiKey), apiKeyMasked: apiKey ? `${prefix}***${apiKey.slice(-4)}` : '' };
}

function fillTemplate(value, vars, found) {
  if (typeof value === 'string') {
    if (value === '{{seed}}' || value === '{{width}}' || value === '{{height}}') {
      const key = value.slice(2, -2);
      found.add(key);
      return vars[key];
    }
    return value.replace(/\{\{(prompt|negative|seed|width|height)\}\}/gu, (_, key) => {
      found.add(key);
      return String(vars[key]);
    });
  }
  if (Array.isArray(value)) return value.map(item => fillTemplate(item, vars, found));
  if (isRecord(value)) return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, fillTemplate(item, vars, found)]));
  return value;
}

export function injectComfyWorkflow(workflowInput, { prompt = '', negative = '', seed = Math.floor(Math.random() * 0xffffffff), width = 1024, height = 1024 } = {}) {
  const parsed = workflowInput == null || workflowInput === '' ? DEFAULT_COMFY_WORKFLOW
    : typeof workflowInput === 'string' ? JSON.parse(workflowInput) : workflowInput;
  if (!isRecord(parsed)) throw new TypeError('ComfyUI workflow must be an object');
  const workflow = structuredClone(parsed);
  const found = new Set();
  const injected = fillTemplate(workflow, { prompt, negative, seed, width, height }, found);
  if (!found.has('prompt')) {
    const nodes = Object.values(injected);
    const samplers = nodes.filter(node => ['KSampler', 'KSamplerAdvanced'].includes(node?.class_type));
    const getNode = connection => Array.isArray(connection) ? injected[String(connection[0])] : null;
    for (const sampler of samplers) {
      if (sampler.inputs) {
        if ('seed' in sampler.inputs) sampler.inputs.seed = seed;
        else sampler.inputs.noise_seed = seed;
        const positive = getNode(sampler.inputs.positive);
        const negativeNode = getNode(sampler.inputs.negative);
        if (positive?.class_type === 'CLIPTextEncode') positive.inputs.text = prompt;
        if (negativeNode?.class_type === 'CLIPTextEncode') negativeNode.inputs.text = negative;
        const latent = getNode(sampler.inputs.latent_image);
        if (latent?.class_type === 'EmptyLatentImage') {
          if ('width' in latent.inputs) latent.inputs.width = width;
          if ('height' in latent.inputs) latent.inputs.height = height;
        }
      }
      break;
    }
  }
  return injected;
}

function cleanBase(url) { return String(url ?? '').trim().replace(/\/+$/u, ''); }
function timeoutSignal(timeoutMs) { return AbortSignal.timeout(Number.isFinite(timeoutMs) ? Math.max(1, timeoutMs) : 120000); }
function decodeBase64(value) { return Buffer.from(value, 'base64'); }
function contentExtension(type = '') {
  const mime = type.split(';')[0].trim().toLowerCase();
  return ({ 'image/jpeg': '.jpg', 'image/jpg': '.jpg', 'image/webp': '.webp', 'image/gif': '.gif', 'image/avif': '.avif', 'image/bmp': '.bmp' })[mime] ?? '.png';
}
async function responseJson(response) {
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response.json();
}
async function downloadImage(url, fetchImpl, timeoutMs, headers = {}) {
  const response = await fetchImpl(url, { headers, signal: timeoutSignal(timeoutMs) });
  if (!response.ok) throw new Error(`image download HTTP ${response.status}`);
  const buffer = Buffer.from(await response.arrayBuffer());
  if (!buffer.length) throw new Error('empty image response');
  const contentType = response.headers?.get?.('content-type') || 'image/png';
  return { ok: true, buffer, contentType, extension: contentExtension(contentType) };
}
function imageFromData(data, contentType = 'image/png') {
  const buffer = decodeBase64(data);
  if (!buffer.length) throw new Error('empty image response');
  return { ok: true, buffer, contentType, extension: contentExtension(contentType) };
}

async function directApi(drawConfig, prompt, fetchImpl, timeoutMs) {
  const base = cleanBase(drawConfig.apiBaseUrl);
  const key = drawConfig.apiKey;
  if (!base || !key) throw new Error('apiBaseUrl and apiKey are required');
  const model = drawConfig.apiModel || (drawConfig.apiProtocol === 'gemini' ? 'gemini-2.0-flash-preview-image-generation' : 'gpt-image-1');
  const headers = { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' };
  if (drawConfig.apiProtocol === 'openai-images') {
    const response = await fetchImpl(`${base}/v1/images/generations`, { method: 'POST', headers, signal: timeoutSignal(timeoutMs), body: JSON.stringify({ model, prompt, n: 1, size: drawConfig.apiSize || '1024x1024', response_format: 'b64_json' }) });
    const json = await responseJson(response);
    const item = json.data?.[0];
    if (item?.b64_json) return imageFromData(item.b64_json);
    if (item?.url) return downloadImage(item.url, fetchImpl, timeoutMs);
    throw new Error('image API returned no image');
  }
  if (drawConfig.apiProtocol === 'openai-chat') {
    const response = await fetchImpl(`${base}/v1/chat/completions`, { method: 'POST', headers, signal: timeoutSignal(timeoutMs), body: JSON.stringify({ model, messages: [{ role: 'user', content: prompt }] }) });
    const json = await responseJson(response);
    const message = json.choices?.[0]?.message ?? {};
    const parts = [message.content, message.images].flat(Infinity);
    for (const part of parts) {
      const text = typeof part === 'string' ? part : part?.text ?? part?.image_url?.url ?? part?.url ?? '';
      const data = text.match(/data:(image\/[^;,]+);base64,([A-Za-z0-9+/=]+)/u);
      if (data) return imageFromData(data[2], data[1]);
      const markdown = text.match(/!\[[^\]]*\]\((https?:\/\/[^\s)]+)\)/u);
      const url = markdown?.[1] ?? (/^https?:\/\//u.test(text) ? text : null);
      if (url) return downloadImage(url, fetchImpl, timeoutMs);
    }
    throw new Error('chat response contained no image');
  }
  const endpoint = `${base}/v1beta/models/${encodeURIComponent(model)}:generateContent`;
  const response = await fetchImpl(endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key }, signal: timeoutSignal(timeoutMs), body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }], generationConfig: { responseModalities: ['IMAGE', 'TEXT'] } }) });
  const json = await responseJson(response);
  for (const part of json.candidates?.flatMap(candidate => candidate.content?.parts ?? []) ?? []) {
    const data = part.inlineData ?? part.inline_data;
    if (data?.data) return imageFromData(data.data, data.mimeType ?? data.mime_type ?? 'image/png');
  }
  throw new Error('Gemini response contained no image');
}

function parseImageSize(size) {
  const match = size.trim().match(/^(\d+)\s*[xX]\s*(\d+)$/u);
  const width = Number(match?.[1]);
  const height = Number(match?.[2]);
  return Number.isSafeInteger(width) && width > 0 && Number.isSafeInteger(height) && height > 0
    ? { width, height } : { width: 1024, height: 1024 };
}

function positiveNumber(value, fallback, maximum, integer = false) {
  const parsed = Number(value);
  const positive = Number.isFinite(parsed) && parsed > 0 ? parsed : Number(fallback);
  return Math.min(maximum, Math.max(1, integer ? Math.floor(positive) : positive));
}

async function directSdWebui(drawConfig, prompt, fetchImpl, timeoutMs) {
  const base = cleanBase(drawConfig.sdwebuiUrl);
  if (!base) throw new Error('sdwebuiUrl is required');
  try {
    const response = await fetchImpl(`${base}/sdapi/v1/txt2img`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: timeoutSignal(timeoutMs),
      body: JSON.stringify({
        prompt, negative_prompt: drawConfig.sdwebuiNegative || drawConfig.comfyNegative,
        ...parseImageSize(drawConfig.apiSize),
        steps: positiveNumber(drawConfig.sdwebuiSteps, DEFAULTS.sdwebuiSteps, 150, true),
        cfg_scale: positiveNumber(drawConfig.sdwebuiCfg, DEFAULTS.sdwebuiCfg, 30),
        sampler_name: drawConfig.sdwebuiSampler || DEFAULTS.sdwebuiSampler, batch_size: 1,
      }),
    });
    const json = await responseJson(response);
    const image = Array.isArray(json?.images) ? json.images[0] : null;
    if (typeof image !== 'string' || !image.trim()) throw new Error('response contained no image');
    const encoded = image.trim().replace(/^data:image\/[^;,]+;base64,/iu, '').replace(/\s/gu, '');
    if (!/^[A-Za-z0-9+/]+={0,2}$/u.test(encoded) || encoded.length % 4 === 1
      || (encoded.includes('=') && encoded.length % 4 !== 0)
      || decodeBase64(encoded).toString('base64').replace(/=+$/u, '') !== encoded.replace(/=+$/u, '')) {
      throw new Error('response contained invalid base64 image');
    }
    return { ...imageFromData(encoded), mode: 'local', provider: 'sdwebui' };
  } catch (error) {
    if (error?.name === 'TimeoutError' || error?.name === 'AbortError') throw new Error('SD WebUI generation timed out');
    throw new Error(`SD WebUI: ${error instanceof Error ? error.message : String(error)}`);
  }
}

async function directComfy(drawConfig, prompt, negative, fetchImpl, timeoutMs) {
  const base = cleanBase(drawConfig.comfyUrl);
  if (!base) throw new Error('comfyUrl is required');
  const clientId = randomUUID();
  const workflow = injectComfyWorkflow(drawConfig.comfyWorkflow, { prompt, negative, seed: Math.floor(Math.random() * 0xffffffff) });
  const submitted = await responseJson(await fetchImpl(`${base}/prompt`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: timeoutSignal(timeoutMs), body: JSON.stringify({ prompt: workflow, client_id: clientId }) }));
  if (!submitted.prompt_id) throw new Error(submitted.error?.message ?? 'ComfyUI returned no prompt id');
  const deadline = Date.now() + (Number.isFinite(timeoutMs) ? timeoutMs : 120000);
  while (Date.now() < deadline) {
    const historyResponse = await fetchImpl(`${base}/history/${encodeURIComponent(submitted.prompt_id)}`, { signal: timeoutSignal(Math.min(10000, Math.max(1, deadline - Date.now()))) });
    const history = await responseJson(historyResponse);
    const job = history[submitted.prompt_id] ?? history;
    const image = Object.values(job?.outputs ?? {}).flatMap(output => output?.images ?? [])[0];
    if (image?.filename) {
      const params = new URLSearchParams({ filename: image.filename, subfolder: image.subfolder ?? '', type: image.type ?? 'output' });
      return downloadImage(`${base}/view?${params}`, fetchImpl, Math.max(1, deadline - Date.now()));
    }
    await new Promise(resolve => setTimeout(resolve, 750));
  }
  throw new Error('ComfyUI generation timed out');
}

export async function executeDirectDraw({ drawConfig = {}, prompt = '', negative = '', fetchImpl = globalThis.fetch, timeoutMs = 120000 } = {}) {
  try {
    if (typeof fetchImpl !== 'function') throw new Error('fetch is unavailable');
    if (drawConfig.mode === 'api') return await directApi(normalizeConfig(drawConfig), prompt, fetchImpl, timeoutMs);
    if (drawConfig.mode === 'local') {
      const config = normalizeConfig(drawConfig);
      return config.localProtocol === 'sdwebui'
        ? await directSdWebui(config, prompt, fetchImpl, timeoutMs)
        : await directComfy(config, prompt, negative, fetchImpl, timeoutMs);
    }
    throw new Error('direct draw mode must be api or local');
  } catch (error) { return { ok: false, error: error instanceof Error ? error.message : String(error) }; }
}

export async function generateImage({ dataDir, config = {}, drawConfig = config, ...options } = {}) {
  if (typeof dataDir !== 'string' || !dataDir.trim()) throw new Error('dataDir is required');
  const normalized = normalizeConfig(drawConfig);
  const result = await executeDirectDraw({ ...options, drawConfig: normalized });
  if (!result.ok) throw new Error(result.error);
  const directory = resolve(dataDir, 'fish-x', 'images');
  const imagePath = join(directory, `${randomUUID()}${result.extension}`);
  await mkdir(directory, { recursive: true });
  await writeFile(imagePath, result.buffer, { flag: 'wx' });
  return {
    imageUrl: pathToFileURL(imagePath).href, imagePath, mode: normalized.mode,
    provider: normalized.mode === 'local' ? normalized.localProtocol : normalized.apiProtocol,
  };
}

export async function testDrawConnection({ drawConfig = {}, fetchImpl = globalThis.fetch } = {}) {
  try {
    const config = normalizeConfig(drawConfig);
    if (config.mode === 'delegate' || config.mode === 'none') return { ok: true, message: 'No direct connection required' };
    if (typeof fetchImpl !== 'function') throw new Error('fetch is unavailable');
    if (config.mode === 'local') {
      if (config.localProtocol === 'sdwebui') {
        const base = cleanBase(config.sdwebuiUrl);
        if (!base) throw new Error('sdwebuiUrl is required');
        const options = { method: 'GET', signal: timeoutSignal(10000) };
        const response = await fetchImpl(`${base}/sdapi/v1/sd-models`, options);
        if ([404, 405, 501].includes(response.status)) {
          const settings = await responseJson(await fetchImpl(`${base}/sdapi/v1/options`, options));
          if (!isRecord(settings)) throw new Error('SD WebUI returned invalid options');
          return { ok: true, message: 'SD WebUI connection successful (options endpoint; model count unavailable)' };
        }
        const models = await responseJson(response);
        if (!Array.isArray(models)) throw new Error('SD WebUI returned invalid model list');
        return { ok: true, message: `SD WebUI connection successful (${models.length} models available)`, modelCount: models.length };
      }
      const response = await fetchImpl(`${cleanBase(config.comfyUrl)}/system_stats`, { signal: timeoutSignal(10000) });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      return { ok: true, message: 'ComfyUI connection successful' };
    }
    if (!config.apiBaseUrl || !config.apiKey) throw new Error('apiBaseUrl and apiKey are required');
    const base = cleanBase(config.apiBaseUrl);
    const gemini = config.apiProtocol === 'gemini';
    const url = gemini ? `${base}/v1beta/models?key=${encodeURIComponent(config.apiKey)}` : `${base}/v1/models`;
    const headers = gemini ? {} : { Authorization: `Bearer ${config.apiKey}` };
    const response = await fetchImpl(url, { headers, signal: timeoutSignal(10000) });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return { ok: true, message: 'API connection successful' };
  } catch (error) { return { ok: false, message: error instanceof Error ? error.message : String(error) }; }
}
