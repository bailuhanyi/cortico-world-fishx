import { createHash, randomUUID } from 'node:crypto';
import { lstat, mkdir, readFile, realpath, rm, stat, writeFile } from 'node:fs/promises';
import { basename, extname, isAbsolute, join, relative, resolve, sep } from 'node:path';
import builtinSports from './data/sports.json' with { type: 'json' };
import {
  abandonExpedition, addCustomSport, EXPEDITIONS, exportSportPack, getSeasonState, importSportPack, locationsForSport, PACK_ITEMS,
  reactTrip as saveTripReaction, removeCustomSport, removeLocation, loadRecent, loadState, recordImageForLatestPlay,
  recordPlay, saveSportPackImport, setSeasonOverride, startExpedition as saveExpeditionStart, upsertLocation, withPlayLock,
  saveImageBufferForLatestPlay, savePreset, deletePreset, localDate,
} from './state.js';
import { GEAR_POOL, WEATHER_POOL } from './prompt.js';
import { executeDirectDraw, loadDrawConfig, publicDrawConfig, saveDrawConfig, testDrawConnection } from './draw.js';

const resolutionWarnings = new WeakMap();
const IMAGE_LIMIT_BYTES = 12 * 1024 * 1024;
const IMAGE_EXTENSIONS = new Set(['.png', '.jpg', '.jpeg', '.gif', '.webp', '.bmp', '.avif']);
const TEXT_FIELDS = ['id', 'name', 'tag', 'scene', 'pose', 'light', 'safety'];
const nonemptyText = value => typeof value === 'string' && value.trim().length > 0;

const DOMAINS = ['air', 'water', 'snow', 'rock', 'park'];
const DOMAIN_TAGS = { air: '空中', water: '水上', snow: '雪地', rock: '岩壁', park: '场地' };
const EXPLORER = { id: 'explorer', name: '元气探索者', desc: '对青空下的一切新鲜运动都充满好奇' };
const PERSONALITIES = {
  air: { id: 'wind-chaser', name: '追风系少女', desc: '偏爱云端与高空御风的自由感' },
  water: { id: 'wave-rider', name: '踏浪冒险家', desc: '回到碧蓝水花里就格外舒展自在' },
  snow: { id: 'snow-brave', name: '雪山勇者', desc: '在银白冰雪间也能保持温暖心跳' },
  rock: { id: 'cliff-walker', name: '岩壁行者', desc: '喜欢用指尖与车轮一步步丈量山野' },
  park: { id: 'street-free', name: '街头自由派', desc: '擅长在弧线与腾空里找到轻松节奏' },
};

export const ACHIEVEMENT_CATALOG = Object.freeze([
  { id: 'first-flight', name: '初次起飞', desc: '完成第 1 次极限运动' },
  { id: 'streak-3', name: '三日连飞', desc: '连续打卡达到 3 天' },
  { id: 'all-rounder', name: '全能新星', desc: '5 大运动域全部达到 Lv.2' },
  { id: 'night-owl', name: '星夜行者', desc: '在星夜微光下完成 3 次运动' },
  { id: 'souvenir-hunter', name: '纪念品猎人', desc: '累计收集 6 种不同纪念品' },
  { id: 'album-half', name: '半程制霸', desc: '解锁 6 项运动图鉴' },
  { id: 'album-master', name: '青空制霸', desc: '解锁全部 18 项内置运动图鉴' },
  { id: 'daily-hero', name: '悬赏达人', desc: '累计完成 3 次每日挑战' },
  { id: 'four-seasons', name: '四季旅人', desc: '在四个自然季节都完成一次青空运动' },
  { id: 'location-explorer', name: '风景收藏家', desc: '打卡 10 个不同运动地点' },
  { id: 'expedition-pacific-wave', name: '环太平洋逐浪家', desc: '完成环太平洋逐浪线远征' },
  { id: 'expedition-alpine-frost', name: '阿尔卑斯雪域旅人', desc: '完成阿尔卑斯雪域三部曲远征' },
  { id: 'expedition-skyline-wind', name: '天际线追风者', desc: '完成风洞与天际线穿行远征' },
  { id: 'expedition-aurora-abyss', name: '极光冰海探险家', desc: '完成极光冰海探险线远征' },
].map(item => Object.freeze(item)));

const EXPEDITION_ACHIEVEMENTS = new Map(EXPEDITIONS.map(route => [route.id, `expedition-${route.id}`]));
const PACK_ITEM_BY_ID = new Map(PACK_ITEMS.map(item => [item.id, item]));

const MOOD_OPTIONS = Object.freeze([
  { id: 'breezy', label: '吹海风', note: '让海风捎来一点轻盈，慢慢收藏沿途风景。' },
  { id: 'energetic', label: '元气满满', note: '带着明亮的好心情，迎接今天的小冒险。' },
  { id: 'chill', label: '慵懒晒太阳', note: '放慢脚步，在暖暖日光里享受片刻悠闲。' },
  { id: 'curious', label: '好奇探险', note: '循着好奇心出发，看看下一站藏着什么惊喜。' },
].map(item => Object.freeze(item)));

function publicPersonality(profile, tendency = {}) {
  return { ...computePersonality(profile), tendency: { warmth: 0, courage: 0, joy: 0, ...tendency } };
}

export function getDailyChallenge(sports, now = new Date()) {
  const date = localDate(now);
  const seed = createHash('sha256').update(date).digest();
  const ordered = [...sports].sort((left, right) => left.id < right.id ? -1 : left.id > right.id ? 1 : 0);
  const sport = ordered[seed.readUInt32BE(0) % ordered.length];
  const weather = sport ? WEATHER_POOL[seed.readUInt32BE(4) % (WEATHER_POOL.length + 1)] : null;
  return { date, sportId: sport?.id ?? null, sportName: sport?.name ?? null, weatherId: weather?.id ?? null, weatherName: weather?.name ?? null };
}

export function computePersonality(profile = {}) {
  const scores = DOMAINS.map(domain => profile.domains?.[domain]?.xp ?? 0);
  if (!profile.totalPlays || scores.every(score => score === scores[0])) return { ...EXPLORER };
  return { ...PERSONALITIES[DOMAINS[scores.indexOf(Math.max(...scores))]] };
}

function dailyForChallenge(state, challenge) {
  return {
    date: challenge.date,
    sportId: challenge.sportId,
    weatherId: challenge.weatherId,
    completed: state.daily.date === challenge.date && state.daily.completed,
    completedCount: state.daily.completedCount,
  };
}

function expeditionList(state, sports) {
  const sportsById = new Map(sports.map(sport => [sport.id, sport]));
  return EXPEDITIONS.map(route => ({
    ...route,
    active: state.expeditions.activeId === route.id,
    completed: state.expeditions.completedIds.includes(route.id),
    progress: state.expeditions.activeId === route.id ? state.expeditions.progress.length
      : state.expeditions.completedIds.includes(route.id) ? route.stops.length : 0,
    completedStopIds: state.expeditions.activeId === route.id ? [...state.expeditions.progress]
      : state.expeditions.completedIds.includes(route.id) ? route.stops.map(stop => stop.locationId) : [],
    nextStop: state.expeditions.activeId === route.id ? route.stops[state.expeditions.progress.length] ?? null : null,
    stops: route.stops.map(stop => {
      const sport = sportsById.get(stop.sportId);
      const location = sport?.locations?.find(item => item.id === stop.locationId) ?? null;
      return { ...stop, sport: sport ? { id: sport.id, name: sport.name } : null, location };
    }),
  }));
}

function progressionView(state, sports) {
  const challenge = getDailyChallenge(sports);
  return {
    dailyChallenge: { ...challenge, ...dailyForChallenge(state, challenge) },
    streak: state.streak,
    achievements: state.achievements,
    achievementCatalog: ACHIEVEMENT_CATALOG.map(item => ({ ...item })),
    personality: publicPersonality(state.profile, state.personalityTendency),
    seasonState: getSeasonState(state.seasonOverride),
    visitedLocations: state.visitedLocations,
    customLocations: state.customLocations,
    expeditions: expeditionList(state, sports),
    expeditionProgress: { ...state.expeditions, progress: [...state.expeditions.progress], completedIds: [...state.expeditions.completedIds] },
    personalityTendency: state.personalityTendency,
    packItems: PACK_ITEMS.map(item => structuredClone(item)),
  };
}

function nextStreak(streak, now) {
  const today = localDate(now);
  const yesterday = new Date(now);
  yesterday.setDate(yesterday.getDate() - 1);
  const current = streak.lastDate === today ? streak.current
    : streak.lastDate === localDate(yesterday) ? streak.current + 1 : 1;
  return { current, best: Math.max(streak.best, current), lastDate: today };
}

function newlyUnlocked(state, now) {
  const albumIds = new Set(Object.keys(state.album).filter(id => state.album[id]?.count > 0));
  const conditions = {
    'first-flight': state.profile.totalPlays >= 1,
    'streak-3': state.streak.current >= 3,
    'all-rounder': DOMAINS.every(domain => state.profile.domains[domain].level >= 2),
    'night-owl': state.nightPlays >= 3,
    'souvenir-hunter': Object.values(state.souvenirs).filter(item => item?.count > 0).length >= 6,
    'album-half': albumIds.size >= 6,
    'album-master': builtinSports.every(sport => albumIds.has(sport.id)),
    'daily-hero': state.daily.completedCount >= 3,
    'four-seasons': ['spring', 'summer', 'autumn', 'winter'].every(season => state.seasonsVisited?.includes(season)),
    'location-explorer': Object.keys(state.visitedLocations ?? {}).length >= 10,
    ...Object.fromEntries([...EXPEDITION_ACHIEVEMENTS].map(([routeId, achievementId]) => [
      achievementId, state.expeditions?.completedIds?.includes(routeId) === true,
    ])),
  };
  return ACHIEVEMENT_CATALOG.filter(item => conditions[item.id] && !Object.hasOwn(state.achievements, item.id))
    .map(item => ({ ...item, unlockedAt: now.toISOString() }));
}

function validSports(value) {
  if (!Array.isArray(value) || value.length === 0) return false;
  const ids = new Set();
  return value.every(sport => {
    if (!sport || typeof sport !== 'object' || Array.isArray(sport)) return false;
    if (!TEXT_FIELDS.every(key => nonemptyText(sport[key]))) return false;
    const id = normalize(sport.id);
    if (ids.has(id)) return false;
    ids.add(id);
    return Array.isArray(sport.aliases) && sport.aliases.every(nonemptyText)
      && (nonemptyText(sport.props) || (Array.isArray(sport.props) && sport.props.every(nonemptyText)))
      && Array.isArray(sport.captions)
      && sport.captions.length >= 3 && sport.captions.length <= 5
      && sport.captions.every(nonemptyText)
      && new Set(sport.captions).size === sport.captions.length;
  });
}

function getBuiltinSports(override) {
  return override === undefined ? structuredClone(builtinSports) : override;
}

export function resolveSports(config = {}, builtinOverride) {
  const builtin = getBuiltinSports(builtinOverride);
  const configured = config?.fishxSports;
  if (configured == null || (typeof configured === 'string' && configured.trim() === '')) {
    resolutionWarnings.set(builtin, null);
    return { sports: builtin, warning: null };
  }

  try {
    const parsed = JSON.parse(configured);
    if (!validSports(parsed)) throw new TypeError('fishxSports must be a valid sports array');
    resolutionWarnings.set(parsed, null);
    return { sports: parsed, warning: null };
  } catch {
    const warning = 'fishxSports 配置无效，已回退到内置运动列表。';
    resolutionWarnings.set(builtin, warning);
    return { sports: builtin, warning };
  }
}

function normalize(value) {
  return String(value ?? '').normalize('NFC').trim().toLocaleLowerCase();
}

function sportTokens(sport) {
  const values = [sport?.id, sport?.name];
  if (Array.isArray(sport?.aliases)) values.push(...sport.aliases);
  else if (typeof sport?.aliases === 'string') values.push(sport.aliases);
  return values.map(normalize).filter(Boolean);
}

export function effectiveSports(env, state) {
  const sports = (Array.isArray(env.sports) ? env.sports : []).map(({ isCustom, ...sport }) => ({
    ...sport,
    locations: locationsForSport(sport, state),
  }));
  const reserved = [...builtinSports, ...sports];
  const reservedTokens = new Set(reserved.flatMap(sportTokens));
  for (const sport of state.customSports ?? []) {
    const tokens = sportTokens(sport);
    if (!validSports([sport]) || !DOMAINS.includes(sport.domain)
      || tokens.some(token => reservedTokens.has(token))) continue;
    tokens.forEach(token => reservedTokens.add(token));
    sports.push({ ...sport, locations: locationsForSport(sport, state), isCustom: true });
  }
  return sports;
}

function customSport(params) {
  if (!nonemptyText(params.name) || [...params.name.trim()].length > 30
    || /[\u0000-\u001f\u007f-\u009f]/u.test(params.name)) {
    throw new TypeError('运动名称必填、不能包含控制字符且不能超过 30 字');
  }
  const name = params.name.trim();
  const domain = params.domain === undefined ? 'park' : params.domain;
  if (!DOMAINS.includes(domain)) throw new TypeError('运动域必须是 air、water、snow、rock 或 park');
  const optionalText = (key, fallback) => {
    if (params[key] !== undefined && typeof params[key] !== 'string') throw new TypeError(`${key} 必须是文本`);
    return params[key]?.trim() || fallback;
  };
  const id = `custom-${randomUUID()}`;
  const captions = params.captions ?? [
    optionalText('caption', `今天的${name}体验，把勇气轻轻放进口袋。`),
    '我和微风商量好了，慢慢来也是很棒的进步。',
    '小鲸尾偷偷晃了一下，看来它也喜欢今天的冒险。',
  ];
  if (!Array.isArray(captions) || captions.length !== 3 || !captions.every(nonemptyText)
    || new Set(captions.map(item => item.trim())).size !== 3) throw new TypeError('captions 必须包含 3 条不同的非空文本');
  const props = params.props === undefined || params.props === ''
    ? '深海蓝白专业运动服、小蓝鲸徽记、适合该运动的专业护具与安全装备'
    : params.props;
  if (!(nonemptyText(props) || Array.isArray(props) && props.length > 0 && props.every(nonemptyText))) throw new TypeError('props 必须是非空文本或道具列表');
  const souvenirs = params.souvenirs ?? [
    { name: `${name}纪念章`, desc: '记录一次安全又开心的青空体验。' },
    { name: `${name}小鲸贴纸`, desc: '把今日的小小进步贴进手账。' },
  ];
  if (!Array.isArray(souvenirs) || souvenirs.length !== 2
    || !souvenirs.every(item => item && nonemptyText(item.name) && nonemptyText(item.desc))) throw new TypeError('souvenirs 必须包含 2 个名称和描述完整的纪念品');
  return {
    id, name, aliases: [], domain,
    tag: optionalText('tag', DOMAIN_TAGS[domain]),
    scene: optionalText('scene', `淡治愈清透日系画面中，小蓝鲸少女在专业指导下于开阔的正规运动区域体验${name}。`),
    pose: optionalText('pose', '少女保持自然舒展、平稳受控的姿态，完整人类四肢清晰，腰后小鲸尾轻轻晃动。'),
    props,
    light: optionalText('light', '清透柔和的晨光，低饱和青蓝与温暖白色交织。'),
    safety: optionalText('safety', '穿戴规范安全装备，在专业指导与适宜环境下进行；仅呈现安全受控的艺术定格，不提供危险动作步骤，不出现受伤、血腥或失控坠落。'),
    captions: captions.map(item => item.trim()),
    souvenirs: souvenirs.map((item, index) => ({ id: `${id}-souvenir-${index + 1}`, name: item.name.trim(), desc: item.desc.trim() })),
    isCustom: true,
  };
}

function matchesSport(sport, value) {
  const wanted = normalize(value);
  if (!wanted) return false;
  const names = [sport.id, sport.name];
  if (Array.isArray(sport.aliases)) names.push(...sport.aliases);
  else if (typeof sport.aliases === 'string') names.push(sport.aliases);
  return names.some(name => normalize(name) === wanted);
}

function randomIndex(length) {
  return Math.min(length - 1, Math.floor(Math.random() * length));
}

function shuffled(items) {
  const result = [...items];
  for (let index = result.length - 1; index > 0; index -= 1) {
    const other = randomIndex(index + 1);
    [result[index], result[other]] = [result[other], result[index]];
  }
  return result;
}

function failure(error) {
  return { ok: false, error: error instanceof Error ? error.message : String(error) };
}

async function getPromptHelpers(env) {
  const injected = {};
  if (typeof env.buildPrompt === 'function') injected.buildPrompt = env.buildPrompt;
  if (typeof env.pickCaption === 'function') injected.pickCaption = env.pickCaption;
  if (!injected.buildPrompt || !injected.pickCaption) {
    const helpers = await import('./prompt.js');
    return { ...helpers, ...injected };
  }
  return injected;
}

function invokeFailure(error) {
  return { ok: false, error: error instanceof Error ? error.message : String(error) };
}

function mimeForExtension(extension) {
  return ({
    '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
    '.gif': 'image/gif', '.webp': 'image/webp', '.bmp': 'image/bmp', '.avif': 'image/avif',
  })[extension.toLowerCase()];
}

function imageDirectory(dataDir) {
  return resolve(dataDir, 'fish-x', 'images');
}

function withinDirectory(directory, target) {
  const rel = relative(directory, target);
  return rel === '' || (!rel.startsWith(`..${sep}`) && rel !== '..' && !isAbsolute(rel));
}

function historyDetails(entry) {
  return Object.fromEntries(['tripId', 'weather', 'outcome', 'gear', 'souvenir', 'location', 'packItem', 'companionNote', 'userReaction', 'expedition', 'mood']
    .filter(key => typeof entry[key] === 'string'
      || (entry[key] !== null && typeof entry[key] === 'object' && !Array.isArray(entry[key])))
    .map(key => [key, entry[key]]));
}

function collectionCatalog(state) {
  const catalog = { sports: [], locations: [], souvenirs: [] };
  for (const sport of builtinSports) {
    const domainLabel = DOMAIN_TAGS[sport.domain];
    const seasons = ['spring', 'summer', 'autumn', 'winter'].map(id => getSeasonState(id))
      .filter(season => season.recommendedDomains.includes(sport.domain)).map(season => season.name);
    const seasonClue = seasons.length ? `可在${seasons.join('、')}体验当季风景。` : '';
    catalog.sports.push({
      id: sport.id, name: sport.name, domain: sport.domain,
      unlocked: (state.album[sport.id]?.count ?? 0) > 0,
      clue: `体验${domainLabel}域的${sport.name}即可点亮运动图鉴。${seasonClue}也可选择星夜微光出发。`,
    });
    for (const location of sport.locations ?? []) {
      const routes = EXPEDITIONS.filter(route => route.stops.some(stop => stop.sportId === sport.id && stop.locationId === location.id));
      catalog.locations.push({
        ...location, sportId: sport.id, sportName: sport.name, domain: sport.domain,
        unlocked: (state.visitedLocations[location.id]?.count ?? 0) > 0,
        expeditionIds: routes.map(route => route.id),
        clue: `在${domainLabel}域体验${sport.name}，前往${location.region}的${location.name}打卡。${seasonClue}${routes.length ? `也是${routes.map(route => route.name).join('、')}的远征站点。` : ''}`,
      });
    }
    for (const souvenir of sport.souvenirs ?? []) {
      catalog.souvenirs.push({
        ...souvenir, sportId: sport.id, sportName: sport.name, domain: sport.domain,
        unlocked: (state.souvenirs[souvenir.id]?.count ?? 0) > 0,
        clue: `体验${domainLabel}域的${sport.name}有机会发现；首次体验或完成每日挑战必得该运动的一件纪念品。开启季节氛围时会留下季节标记，星夜也可出发寻找。`,
      });
    }
  }
  return structuredClone(catalog);
}

export async function fishxState(env = {}) {
  try {
    const config = env.config ?? {};
    const state = await loadState(env.dataDir);
    const drawConfig = await loadDrawConfig(env.dataDir);
    const sports = effectiveSports(env, state);
    const history = state.recent.map(entry => ({
      ...historyDetails(entry),
      at: entry.at,
      sportId: entry.sportId ?? entry.id,
      sportName: entry.sportName ?? entry.sportId ?? entry.id,
      ...(typeof entry.image === 'string' ? { image: entry.image } : {}),
    }));
    const latest = state.recent.at(-1);
    const last = latest ? {
      ...historyDetails(latest),
      at: latest.at,
      sportId: latest.sportId ?? latest.id,
      sportName: latest.sportName ?? latest.sportId ?? latest.id,
      caption: latest.caption ?? '',
      prompt: latest.prompt ?? '',
      ...(typeof latest.image === 'string' ? { image: latest.image } : {}),
    } : null;
    return {
      ok: true,
      sports: sports.map(({ id, name, tag, domain, isCustom, locations }) => ({
        id,
        name,
        tag,
        domain: DOMAINS.includes(domain) ? domain : 'park',
        isCustom: Boolean(isCustom),
        locations: Array.isArray(locations) ? locations : [],
      })),
      config: {
        drawTool: config.fishxDrawTool == null ? '' : String(config.fishxDrawTool).trim(),
        send: config.fishxSend !== false,
        noRepeat: Number.isFinite(Number(config.fishxNoRepeat)) ? Math.max(0, Math.floor(Number(config.fishxNoRepeat))) : 3,
      },
      drawConfig: publicDrawConfig(drawConfig),
      history,
      last,
      dailyCounts: { ...state.dailyCounts },
      dailyCountsStart: state.dailyCountsStart,
      presets: structuredClone(state.presets),
      moodOptions: MOOD_OPTIONS.map(item => ({ ...item })),
      collectionCatalog: collectionCatalog(state),
      profile: state.profile,
      album: state.album,
      souvenirs: state.souvenirs,
      unlockedGear: state.unlockedGear,
      ...progressionView(state, sports),
    };
  } catch (error) { return invokeFailure(error); }
}

export async function fishxHistory(params = {}, env = {}) {
  try {
    const state = await loadState(env.dataDir);
    const requested = params.limit == null ? 50 : Number(params.limit);
    if (!Number.isInteger(requested) || requested < 0) return invokeFailure(new TypeError('limit 必须是非负整数'));
    const selected = requested === 0 ? [] : state.recent.slice(-Math.min(requested, 50));
    const items = selected.map(entry => ({
      ...historyDetails(entry),
      at: entry.at,
      sportId: entry.sportId ?? entry.id,
      sportName: entry.sportName ?? entry.sportId ?? entry.id,
      ...(typeof entry.caption === 'string' ? { caption: entry.caption } : {}),
      ...(typeof entry.image === 'string' ? { image: entry.image } : {}),
    }));
    return { ok: true, items };
  } catch (error) { return invokeFailure(error); }
}

export async function fishxImage(params = {}, env = {}) {
  try {
    const name = params.name;
    if (typeof name !== 'string' || basename(name) !== name || !/^[a-f0-9]{16}\.(png|jpe?g|gif|webp|bmp|avif)$/i.test(name)) {
      return invokeFailure(new TypeError('图片名称无效'));
    }
    const state = await loadState(env.dataDir);
    const record = Object.values(state.images).find(image => image.name === name);
    if (!record) return invokeFailure(new Error(`图片状态中不存在：${name}`));
    const directory = imageDirectory(env.dataDir);
    const directoryReal = await realpath(directory);
    const rootReal = await realpath(env.dataDir);
    const fishXReal = await realpath(resolve(rootReal, 'fish-x'));
    if (!withinDirectory(rootReal, fishXReal) || !withinDirectory(fishXReal, directoryReal)) {
      return invokeFailure(new Error('图片目录解析后不在本地 fish-x/images/ 目录内'));
    }
    const target = resolve(directory, name);
    if (!withinDirectory(resolve(directory), target)) return invokeFailure(new Error('图片路径越界'));
    const targetReal = await realpath(target);
    if (!withinDirectory(directoryReal, targetReal)) return invokeFailure(new Error('图片路径解析后越界'));
    const info = await stat(targetReal);
    if (!info.isFile()) return invokeFailure(new Error(`图片文件不存在或不是普通文件：${name}`));
    if (info.size !== record.bytes || info.size > IMAGE_LIMIT_BYTES) return invokeFailure(new Error(`图片文件大小与状态不符：${name}`));
    const bytes = await readFile(targetReal);
    const sha256 = createHash('sha256').update(bytes).digest('hex');
    if (sha256 !== record.sha256 || bytes.byteLength !== record.bytes) return invokeFailure(new Error(`图片文件校验失败：${name}`));
    return { $file: { path: targetReal, mime: mimeForExtension(extname(name)), bytes: bytes.byteLength, sha256 } };
  } catch (error) {
    if (error?.code === 'ENOENT') return invokeFailure(new Error('图片状态已记录，但图片文件缺失'));
    return invokeFailure(error);
  }
}

export async function fishxAttachImage(params = {}, env = {}) {
  let destination;
  let created = false;
  try {
    const source = params?.path;
    if (typeof source !== 'string' || !isAbsolute(source)) return invokeFailure(new TypeError('path 必须是已生成图片的本地绝对路径'));
    const sourceInfo = await stat(source);
    if (!sourceInfo.isFile()) return invokeFailure(new TypeError('path 必须指向图片文件'));
    const extension = extname(source).toLowerCase();
    if (!IMAGE_EXTENSIONS.has(extension)) return invokeFailure(new TypeError('不支持的图片扩展名'));
    if (sourceInfo.size > IMAGE_LIMIT_BYTES) return invokeFailure(new Error('图片超过 12 MB 限制'));

    const sourceBytes = await readFile(source);
    if (sourceBytes.byteLength > IMAGE_LIMIT_BYTES) return invokeFailure(new Error('图片超过 12 MB 限制'));
    if (sourceBytes.byteLength !== sourceInfo.size) return invokeFailure(new Error('读取期间图片文件发生变化'));
    const sha256 = createHash('sha256').update(sourceBytes).digest('hex');
    let imageName = `${sha256.slice(0, 16)}${extension}`;

    const current = await loadState(env.dataDir);
    if (current.recent.length === 0) return invokeFailure(new Error('没有最近一次运动记录，无法关联图片'));
    const existingRecord = current.images[sha256];
    const storedName = existingRecord?.name;
    if (typeof storedName === 'string'
      && basename(storedName) === storedName
      && /^[a-f0-9]{16}\.(png|jpe?g|gif|webp|bmp|avif)$/i.test(storedName)) {
      imageName = storedName;
    }

    const rootReal = await realpath(env.dataDir);
    const fishXReal = await realpath(resolve(rootReal, 'fish-x'));
    if (!withinDirectory(rootReal, fishXReal)) return invokeFailure(new Error('fish-x 数据目录解析后越界'));
    const directory = imageDirectory(rootReal);
    await mkdir(directory, { recursive: true });
    const directoryReal = await realpath(directory);
    if (!withinDirectory(fishXReal, directoryReal)) {
      return invokeFailure(new Error('图片目录解析后不在本地 fish-x/images/ 目录内'));
    }
    destination = resolve(directory, imageName);
    if (!withinDirectory(resolve(directory), destination)) return invokeFailure(new Error('图片目标路径越界'));
    const existingInfo = await lstat(destination).catch(error => {
      if (error?.code === 'ENOENT') return null;
      throw error;
    });
    if (existingInfo && (!existingInfo.isFile() || existingInfo.size > IMAGE_LIMIT_BYTES)) {
      return invokeFailure(new Error('已有目标不是有效的图片文件'));
    }
    const existing = existingInfo ? await readFile(destination) : null;
    if (existing) {
      const existingHash = createHash('sha256').update(existing).digest('hex');
      if (existingHash !== sha256) return invokeFailure(new Error('图片哈希前缀冲突'));
    } else {
      await writeFile(destination, sourceBytes, { flag: 'wx' });
      created = true;
    }
    const destinationReal = await realpath(destination);
    if (!withinDirectory(directoryReal, destinationReal)) {
      if (created) await rm(destination, { force: true });
      return invokeFailure(new Error('图片目标解析后越界'));
    }
    try {
      await recordImageForLatestPlay(env.dataDir, { name: imageName, bytes: sourceBytes.byteLength, sha256 });
    } catch (error) {
      if (created) await rm(destination, { force: true }).catch(() => {});
      throw error;
    }
    return { ok: true, image: imageName, bytes: sourceBytes.byteLength };
  } catch (error) {
    if (created && destination) await rm(destination, { force: true }).catch(() => {});
    return invokeFailure(error);
  }
}

export async function fishxInvoke(method, args = [], env = {}) {
  const name = String(method ?? '');
  if (!Array.isArray(args) || args.length > 1) return invokeFailure(new TypeError('args 必须是至多包含一个参数对象的数组'));
  const params = args[0] ?? {};
  if (typeof params !== 'object' || Array.isArray(params)) return invokeFailure(new TypeError('方法参数必须是对象'));
  if (name === 'savePreset' || name === 'deletePreset') {
    try {
      return await withPlayLock(env.dataDir, async () => ({
        ok: true,
        presets: name === 'savePreset'
          ? await savePreset(env.dataDir, params.preset ?? params)
          : await deletePreset(env.dataDir, params.id),
      }));
    } catch (error) { return invokeFailure(error); }
  }
  if (name === 'startExpedition' || name === 'abandonExpedition') {
    try {
      return await withPlayLock(env.dataDir, async () => {
        const expeditions = name === 'startExpedition'
          ? await saveExpeditionStart(env.dataDir, params.expeditionId)
          : await abandonExpedition(env.dataDir);
        return { ok: true, expeditionProgress: expeditions };
      });
    } catch (error) { return invokeFailure(error); }
  }
  if (name === 'reactTrip') {
    try {
      return await withPlayLock(env.dataDir, async () => {
        const result = await saveTripReaction(env.dataDir, params.tripId, params.reaction);
        const state = await loadState(env.dataDir);
        return { ok: true, ...result, personality: publicPersonality(state.profile, state.personalityTendency) };
      });
    } catch (error) { return invokeFailure(error); }
  }
  if (name === 'addSport' || name === 'removeSport') {
    try {
      return await withPlayLock(env.dataDir, async () => {
        if (name === 'addSport') {
          const sport = customSport(params);
          const state = await loadState(env.dataDir);
          const existingTokens = new Set(effectiveSports(env, state).flatMap(sportTokens));
          if (sportTokens(sport).some(token => existingTokens.has(token))) {
            throw new Error('运动 id、名称或别名已存在');
          }
          return { ok: true, sport: await addCustomSport(env.dataDir, sport) };
        }
        if (!nonemptyText(params.id)) throw new TypeError('id 必须是非空文本');
        if ((env.sports ?? []).some(sport => sport.id === params.id)) throw new Error('内置或配置运动不可删除');
        return { ok: true, id: await removeCustomSport(env.dataDir, params.id) };
      });
    } catch (error) { return invokeFailure(error); }
  }
  if (name === 'setSeason') {
    try {
      const seasonOverride = await setSeasonOverride(env.dataDir, params.seasonOverride ?? params.value);
      return { ok: true, seasonOverride, seasonState: getSeasonState(seasonOverride) };
    } catch (error) { return invokeFailure(error); }
  }
  if (name === 'upsertLocation') {
    try {
      const sportId = params.sportId;
      const sport = effectiveSports(env, await loadState(env.dataDir)).find(item => item.id === sportId);
      if (!sport) throw new Error('未找到该运动');
      return { ok: true, location: await upsertLocation(env.dataDir, sportId, params.location ?? params) };
    } catch (error) { return invokeFailure(error); }
  }
  if (name === 'removeLocation') {
    try {
      const sportId = params.sportId;
      const id = params.locationId ?? params.id;
      const state = await loadState(env.dataDir);
      const sport = effectiveSports(env, state).find(item => item.id === sportId);
      if (!sport) throw new Error('未找到该运动');
      const builtinLocation = (sport.locations ?? []).some(item => item.id === id);
      return { ok: true, id: await removeLocation(env.dataDir, sportId, id, builtinLocation) };
    } catch (error) { return invokeFailure(error); }
  }
  if (name === 'exportSports') {
    try { return { ok: true, pack: exportSportPack(await loadState(env.dataDir), { sportIds: params.sportIds }) }; }
    catch (error) { return invokeFailure(error); }
  }
  if (name === 'importSports') {
    try { return await saveSportPackImport(env.dataDir, params.pack, { conflictMode: params.conflictMode }); }
    catch (error) { return invokeFailure(error); }
  }
  if (name === 'saveDrawConfig') {
    try { return { ok: true, drawConfig: publicDrawConfig(await saveDrawConfig(env.dataDir, params)) }; }
    catch (error) { return invokeFailure(error); }
  }
  if (name === 'testDrawConnection') {
    const saved = await loadDrawConfig(env.dataDir);
    const drawConfig = {
      ...saved,
      ...Object.fromEntries(Object.entries(params).filter(([key, val]) => key !== 'apiKey' && key !== 'clearApiKey' && typeof val === 'string')),
      ...(params.clearApiKey === true ? { apiKey: '' } : typeof params.apiKey === 'string' && params.apiKey.length > 0 ? { apiKey: params.apiKey } : {}),
    };
    return testDrawConnection({ drawConfig, fetchImpl: env.fetchImpl });
  }
  if (name === 'play') {
    const result = await fishxGo(params, env);
    if (!result.ok) return invokeFailure(result.error);
    if (params.dryRun !== true && typeof env.pushEvent === 'function') {
      const sport = result.sport;
      const draw = result.draw;
      const drawInstructions = result.generatedImage
        ? `直出图片：${result.generatedImage.name}`
        : result.drawError
          ? `直出失败：${result.drawError}；按文字交付`
          : draw
        ? [
          `draw.tool: ${draw.tool}`,
          `draw.send: ${draw.send}`,
          ...(Array.isArray(draw.characters) ? [`draw.characters: ${JSON.stringify(draw.characters)}`] : []),
          `draw.prompt: ${draw.prompt}`,
          '按当前工具规则出图；成功后将本地路径交给 fishx_attach_image。',
        ].join('\n')
        : '纯文字模式';
      const text = [
        env.auto === true
          ? '青空自主出行 · 偷偷出去玩了一趟，给你带回明信片'
          : '青空极限运动 · 玩一次',
        `运动：${sport.name}（${sport.id}）`,
        `caption：${result.caption}`,
        `当下手账上下文：${JSON.stringify(result.storyContext)}`,
        `成长：${result.storyContext.dailyCompleted ? '今日青空挑战完成（双倍 XP、必掉纪念品）；' : ''}连续打卡 ${result.storyContext.streak} 天；成就 ${result.storyContext.newAchievements.map(item => item.name).join('、') || '无'}；性格 ${result.storyContext.personality.name}`,
        drawInstructions,
      ].join('\n');
      try {
        await env.pushEvent({
          type: 'fishx.play',
          ts: new Date().toISOString(),
          source: 'fishx',
          origin: 'external',
          ...(env.auto === true ? { auto: true } : {}),
          text,
        }, { trigger: 'flush' });
      } catch (error) {
        try { env.logger?.warn?.('Unable to push fishx.play event', error); } catch {}
      }
    }
    return {
      ok: true,
      receipt: {
        tripId: result.tripId ?? null,
        sport: result.sport,
        caption: result.caption,
        packItem: result.packItem,
        companionNote: result.companionNote ?? companionNoteFor(result.sport, result.storyContext.location, result.storyContext.weather, result.storyContext.outcome, null),
        expedition: result.expedition ?? null,
        storyContext: result.storyContext,
        draw: result.draw ? { tool: result.draw.tool, send: result.draw.send, prompt: result.draw.prompt } : null,
        ...(result.drawMode ? { drawMode: result.drawMode } : {}),
        ...(result.generatedImage ? { generatedImage: result.generatedImage } : {}),
        ...(result.drawError ? { drawError: result.drawError } : {}),
      },
    };
  }
  if (name === 'state') return fishxState(env);
  if (name === 'history') return fishxHistory(params, env);
  if (name === 'image') return fishxImage(params, env);
  return invokeFailure(new Error(`未知方法：${name}`));
}

export async function fishxGo(params = {}, env = {}) {
  try {
    return await withPlayLock(env.dataDir, () => play(params, env));
  } catch (error) {
    return failure(error);
  }
}

function advanceExpedition(current, sportId, locationId, dryRun) {
  const route = EXPEDITIONS.find(item => item.id === current.activeId);
  const stop = route?.stops[current.progress.length];
  const advanced = !dryRun && stop?.sportId === sportId && stop?.locationId === locationId;
  const completed = Boolean(advanced && current.progress.length + 1 === route.stops.length);
  const progress = advanced ? [...current.progress, locationId] : [...current.progress];
  const completionBonus = completed && !current.completedIds.includes(route.id);
  return {
    state: completed
      ? { activeId: null, progress: [], completedIds: [...new Set([...current.completedIds, route.id])] }
      : { ...current, progress },
    trip: route ? { id: route.id, advanced: Boolean(advanced), completed, progress: progress.length, completionBonus } : null,
    completionBonus,
  };
}

function companionNoteFor(sport, location, weather, outcome, packItem) {
  const feeling = {
    great: '我今天发挥得好棒，尾巴都忍不住翘起来啦',
    steady: '我稳稳地完成了这一段，想把这份安心寄给你',
    funny: '我闹了个小小笑话，不过安全收住啦，下次还想和你一起试试',
  }[outcome];
  return `给你：在${location?.name ?? '青空运动场'}的${weather.name}里，我体验了${sport.name}。${feeling}。${packItem ? `随身带着${packItem.name}，${packItem.bonusLine}` : '我把沿途的风装进口袋，留一点给你。'}`;
}

async function play(params, env) {
  try {
    const config = env.config ?? {};
    const drawConfig = await loadDrawConfig(env.dataDir);
    const state = await loadState(env.dataDir);
    const sports = effectiveSports(env, state);
    if (sports.length === 0) return { ok: false, error: '暂无可用运动' };
    const selectedMood = params.mood == null || params.mood === '' ? null : MOOD_OPTIONS.find(item => item.id === params.mood);
    if (params.mood != null && params.mood !== '' && !selectedMood) throw new TypeError('心情标签无效');
    const selectedPackItem = params.packItemId == null || params.packItemId === '' ? null : PACK_ITEM_BY_ID.get(params.packItemId);
    if (params.packItemId != null && params.packItemId !== '' && !selectedPackItem) throw new TypeError('行囊小物不存在');
    const packItem = selectedPackItem ? structuredClone(selectedPackItem) : null;
    if (params.expeditionId !== undefined) {
      const route = EXPEDITIONS.find(item => item.id === params.expeditionId);
      if (!route || state.expeditions.activeId !== route.id) throw new Error('请先启动指定的远征路线');
      const stop = route.stops[state.expeditions.progress.length];
      if (!stop) throw new Error('远征已无下一站');
      params = { ...params, sport: stop.sportId, locationId: stop.locationId };
    }

    const now = new Date();
    const challenge = getDailyChallenge(sports, now);
    const daily = dailyForChallenge(state, challenge);
    const requested = params.sport ?? params.id;
    let sport;
    if (requested != null && String(requested).trim() !== '') {
      sport = sports.find(item => matchesSport(item, requested));
      if (!sport) return { ok: false, error: '未找到该运动', available: sports.map(item => item.id) };
    } else {
      const recentCount = params.excludeRecent ?? config.fishxNoRepeat ?? 3;
      const parsedCount = Number(recentCount);
      const count = Number.isFinite(parsedCount) ? Math.max(0, Math.floor(parsedCount)) : 3;
      const recent = count === 0 ? [] : state.recent.slice(-count);
      const recentIds = new Set(recent.map(item => item.id));
      const candidates = sports.filter(item => !recentIds.has(item.id));
      sport = candidates.length > 0
        ? candidates[randomIndex(candidates.length)]
        : shuffled(sports)[0];
    }

    const { buildPrompt, pickCaption } = await getPromptHelpers(env);
    const ref = config.fishxRef;
    const used = Object.hasOwn(state.captionRounds, sport.id) ? state.captionRounds[sport.id] : [];
    const caption = await pickCaption(sport, used);
    const weather = WEATHER_POOL.find(item => item.id === params.weather)
      ?? WEATHER_POOL[randomIndex(WEATHER_POOL.length)];
    const availableGear = GEAR_POOL.filter(item => state.unlockedGear.includes(item.id));
    const gear = availableGear.find(item => item.id === params.gear)
      ?? availableGear[randomIndex(availableGear.length)]
      ?? GEAR_POOL[0];
    const dailyCompleted = params.dryRun !== true && !daily.completed && sport.id === challenge.sportId
      && (challenge.weatherId === null || weather.id === challenge.weatherId);
    if (dailyCompleted) {
      daily.completed = true;
      daily.completedCount += 1;
    }
    const streak = params.dryRun === true ? state.streak : nextStreak(state.streak, now);
    const nightPlays = state.nightPlays + (weather.id === 'starry-twilight' ? 1 : 0);
    const domain = DOMAINS.includes(sport.domain) ? sport.domain : 'park';
    const currentDomain = state.profile.domains[domain];
    const packRollBonus = (packItem?.effects.rollBonus ?? 0)
      + (['misty-breeze', 'starry-twilight'].includes(weather.id) ? packItem?.effects.lowVisibilityRollBonus ?? 0 : 0);
    const roll = 1 + randomIndex(20) + currentDomain.level + packRollBonus;
    const outcome = roll >= 18 ? 'great' : roll >= 9 ? 'steady' : 'funny';
    const locations = sport.locations;
    const requestedLocationId = params.locationId ?? params.location;
    const location = requestedLocationId
      ? locations.find(item => item.id === requestedLocationId)
      : locations.length ? locations[randomIndex(locations.length)] : null;
    if (requestedLocationId && !location) return { ok: false, error: '未找到该运动的地点', available: locations.map(item => item.id) };
    const expedition = advanceExpedition(state.expeditions, sport.id, location?.id, params.dryRun === true);
    const seasonState = getSeasonState(state.seasonOverride, now);
    const seasonalBonus = seasonState.active && seasonState.recommendedDomains.includes(domain)
      && (params.locationId !== undefined || params.location !== undefined) ? 10 : 0;
    const baseXp = ({ great: 25, steady: 20, funny: 15 })[outcome];
    // Completion adds one extra base award; daily rewards and item bonuses remain independent.
    const expeditionBonusXp = expedition.completionBonus ? baseXp : 0;
    const domainXp = currentDomain.xp + baseXp * (dailyCompleted ? 2 : 1)
      + seasonalBonus + (packItem?.effects.xpBonus ?? 0) + expeditionBonusXp;
    const nextLevel = Math.min(10, 1 + Math.floor(domainXp / 50));
    const leveledUp = nextLevel > currentDomain.level;
    const profile = {
      totalPlays: state.profile.totalPlays + 1,
      domains: { ...state.profile.domains, [domain]: { xp: domainXp, level: nextLevel } },
    };
    const totalPlays = profile.totalPlays;
    const sportCount = (state.album[sport.id]?.count ?? 0) + 1;
    let unlockedGear = [...state.unlockedGear];
    if (totalPlays >= 3) unlockedGear.push('action-cam');
    if (totalPlays >= 6 || Object.values(profile.domains).some(item => item.level >= 2)) unlockedGear.push('drone-wide');
    if (totalPlays >= 10) unlockedGear.push('aurora-paint');
    unlockedGear = [...new Set(unlockedGear)];
    let souvenir = null;
    const souvenirs = Array.isArray(sport.souvenirs) ? sport.souvenirs : [];
    if (souvenirs.length && (dailyCompleted || sportCount === 1 || Math.random() < Math.min(1,
      ({ great: 1, steady: 0.65, funny: 0.45 })[outcome] + (packItem?.effects.souvenirBonus ?? 0)))) {
      souvenir = souvenirs[randomIndex(souvenirs.length)];
    }
    if (seasonState.active && souvenir) {
      souvenir = { ...souvenir, seasonal: seasonState.id };
    }
    if (dailyCompleted && !souvenir) {
      souvenir = { id: `${sport.id}-daily-memento`, name: `${sport.name}纪念章`, desc: '完成今日青空挑战的纪念' };
    }
    const seasonsVisited = params.dryRun === true || !seasonState.active
      ? state.seasonsVisited
      : [...new Set([...state.seasonsVisited, seasonState.id])];
    const newAchievements = params.dryRun === true ? [] : newlyUnlocked({
      ...state,
      profile, streak, daily, nightPlays,
      expeditions: expedition.state,
      seasonsVisited,
      visitedLocations: location ? { ...state.visitedLocations, [location.id]: { ...location, count: (state.visitedLocations[location.id]?.count ?? 0) + 1 } } : state.visitedLocations,
      album: { ...state.album, [sport.id]: { count: sportCount } },
      souvenirs: souvenir ? { ...state.souvenirs, [souvenir.id]: { count: 1 } } : state.souvenirs,
    }, now);
    const achievements = { ...state.achievements, ...Object.fromEntries(newAchievements.map(item => [item.id, item])) };
    const personality = publicPersonality(params.dryRun === true ? state.profile : profile, state.personalityTendency);
    const companionNote = companionNoteFor(sport, location, weather, outcome, packItem);
    const storyContext = {
      weather, outcome, domain, domainLevel: nextLevel, leveledUp, souvenir, gear, totalPlays, sportCount,
      dailyCompleted, streak: streak.current, newAchievements, personality,
      ...(selectedMood ? { mood: { ...selectedMood } } : {}),
      ...(params.dryRun !== true ? { packItem, companionNote, expedition: expedition.trip, expeditionBonusXp } : {}),
      ...(location ? { location } : {}),
    };
    const basePrompt = await buildPrompt(sport, { ref, card: config.fishxCard, style: config.fishxStyle, weather, outcome, gear, location, season: seasonState });
    const packScene = packItem?.id === 'action-cam' ? '以广角镜头突出开阔风景、沿途光影与运动瞬间。'
      : packItem?.id === 'waterproof-diary' ? '细腻刻画沿途光影与自然纹理，如手账般记录灵感。' : '';
    const prompt = `${basePrompt}${packItem ? `\n\n随身小物：${packItem.name}。${packScene}` : ''}`;
    const noteParts = [
      '回执不代表图已生成；无出图工具时只发 caption。',
    ];
    const drawTool = (config.fishxDrawTool == null ? '' : String(config.fishxDrawTool)).trim();
    const receipt = {
      ok: true,
      ...(params.dryRun !== true ? { tripId: randomUUID() } : {}),
      sport: { id: sport.id, name: sport.name, tag: sport.tag },
      caption,
      ...(params.dryRun !== true ? { packItem, companionNote, expedition: expedition.trip } : {}),
      storyContext,
    };
    if (drawConfig.mode !== 'delegate') receipt.draw = null;

    if (drawConfig.mode === 'delegate' && drawTool) {
      receipt.draw = {
        tool: drawTool,
        send: config.fishxSend !== false,
        prompt,
        outfits: [gear.name],
        props: Array.isArray(sport.props) ? sport.props : String(sport.props ?? '').split(/[、,，]/u).map(item => item.trim()).filter(Boolean),
        situation: `天气：${weather.name}；检定结果：${({ great: '惊艳舒展', steady: '平稳从容', funny: '可爱小插曲但安全稳妥' })[outcome]}`,
      };
      if (typeof ref === 'string' && ref.trim()) receipt.draw.characters = [ref];
    } else {
      noteParts.push('当前为纯文字模式。');
    }

    const warning = env.sportsWarning ?? env.warning ?? resolutionWarnings.get(env.sports);
    if (warning) noteParts.push(String(warning));
    receipt.note = noteParts.join(' ');
    if (drawConfig.mode === 'api' || drawConfig.mode === 'local') receipt.drawMode = drawConfig.mode;

    if (params.dryRun === true) receipt.dryRun = true;
    else await recordPlay(env.dataDir, sport.id, caption, {
      tripId: receipt.tripId,
      sportId: sport.id,
      sportName: sport.name,
      prompt,
      storyContext,
      location,
      ...storyContext,
      ...(selectedMood ? { mood: selectedMood.id } : {}),
      profile,
      unlockedGear,
      at: now.toISOString(),
      streak,
      daily,
      achievements,
      nightPlays,
      seasonsVisited,
      expeditions: expedition.state,
    });

    if (params.dryRun !== true && (drawConfig.mode === 'api' || drawConfig.mode === 'local')) {
      const generated = await executeDirectDraw({ drawConfig, prompt, negative: drawConfig.comfyNegative, fetchImpl: env.fetchImpl });
      if (generated.ok) {
        try {
          receipt.generatedImage = await saveImageBufferForLatestPlay(env.dataDir, {
            buffer: generated.buffer, extension: generated.extension, sourceLabel: drawConfig.mode,
          });
        } catch (error) { receipt.drawError = error instanceof Error ? error.message : String(error); }
      } else receipt.drawError = generated.error;
    }

    return receipt;
  } catch (error) {
    return failure(error);
  }
}

export async function fishxList(params = {}, env = {}) {
  try {
    const state = await loadState(env.dataDir);
    const sports = effectiveSports(env, state);
    const view = params.view ?? 'all';

    if (view === 'all') {
      return {
        ok: true,
        sports: sports.map(({ id, name, tag, aliases }) => ({
          id,
          name,
          tag,
          aliases: aliases ?? [],
        })),
      };
    }

    if (view === 'sport') {
      const requested = params.id ?? params.sport;
      const sport = sports.find(item => matchesSport(item, requested));
      if (!sport) return { ok: false, error: '未找到该运动', available: sports.map(item => item.id) };
      return { ok: true, sport };
    }

    if (view === 'history') {
      const recent = await loadRecent(env.dataDir);
      return { ok: true, history: params.all === true ? recent : recent.slice(-10) };
    }

    if (view === 'album') {
      return { ok: true, profile: state.profile, album: state.album, souvenirs: state.souvenirs, unlockedGear: state.unlockedGear, ...progressionView(state, sports) };
    }

    return { ok: false, error: '未知视图' };
  } catch (error) {
    return failure(error);
  }
}
