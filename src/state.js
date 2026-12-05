import { randomUUID } from 'node:crypto';
import { createHash } from 'node:crypto';
import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import builtinSports from './data/sports.json' with { type: 'json' };
import { GEAR_POOL, WEATHER_POOL } from './prompt.js';

const HISTORY_LIMIT = 50;
const pendingPlays = new Map();
const pendingWrites = new Map();
const DOMAINS = ['air', 'water', 'snow', 'rock', 'park'];
const builtinSouvenirById = new Map(builtinSports.flatMap(sport => sport.souvenirs
  .map(({ id, name, desc }) => [id, { name, desc }])));

export const EXPEDITIONS = Object.freeze([
  {
    id: 'pacific-wave', name: '环太平洋逐浪线', desc: '从太平洋岛屿海岸出发，循着浪花与海风一路向南。', badge: '🌊',
    stops: [
      { sportId: 'cliff-diving', locationId: 'cliff-diving-kauai', label: '考艾岛海岸' },
      { sportId: 'surfing', locationId: 'surfing-banzai-pipeline', label: '北岸班赛管浪' },
      { sportId: 'bungee', locationId: 'bungee-kawarau', label: '卡瓦劳大桥' },
    ],
  },
  {
    id: 'alpine-frost', name: '阿尔卑斯雪域三部曲', desc: '在阿尔卑斯雪峰间完成滑雪、冰瀑与山脊三站。', badge: '❄️',
    stops: [
      { sportId: 'downhill-ski', locationId: 'ski-zermatt', label: '采尔马特' },
      { sportId: 'ice-climbing', locationId: 'ice-climb-cogne', label: '科涅山谷' },
      { sportId: 'via-ferrata', locationId: 'ferrata-dolomites', label: '多洛米蒂山脉' },
    ],
  },
  {
    id: 'skyline-wind', name: '风洞与天际线穿行', desc: '从城市高塔一路追风，穿过山谷与北欧街区。', badge: '💨',
    stops: [
      { sportId: 'bungee', locationId: 'bungee-macau-tower', label: '澳门塔湾区天际线' },
      { sportId: 'paragliding', locationId: 'paraglide-interlaken', label: '因特拉肯山谷' },
      { sportId: 'bmx-freestyle', locationId: 'bmx-copenhagen', label: '哥本哈根街头' },
    ],
  },
  {
    id: 'aurora-abyss', name: '极光冰海探险线', desc: '沿北境河谷、冰瀑与雪原追寻极光下的蓝色回响。', badge: '🌌',
    stops: [
      { sportId: 'whitewater-kayaking', locationId: 'kayak-rau', label: '拉普兰河谷' },
      { sportId: 'ice-climbing', locationId: 'ice-climb-rjukan', label: '尤坎冰瀑谷' },
      { sportId: 'snowboarding', locationId: 'snowboard-niseko', label: '二世古雪原' },
    ],
  },
].map(route => Object.freeze({ ...route, stops: Object.freeze(route.stops.map(stop => Object.freeze(stop))) })));

export const PACK_ITEMS = Object.freeze([
  { id: 'sea-salt-candy', name: '海盐能量糖', desc: '活力补给，检定增加 2 点。', effects: { rollBonus: 2 }, bonusLine: '我把海盐糖纸叠成一朵小浪花，勇气也跟着回甘啦。' },
  { id: 'action-cam', name: '广角运动相机', desc: '纪念品发现率增加 15%，以广角记录风景。', effects: { souvenirBonus: 0.15 }, bonusLine: '相机里装下了整片风景，我想把这束光多看一遍。' },
  { id: 'waterproof-diary', name: '防水手账本', desc: '细腻记录灵感，本次熟练度额外增加 3 点。', effects: { xpBonus: 3 }, bonusLine: '我在防水手账上认真记下了这阵风的形状。' },
  { id: 'wind-goggles', name: '防风护目镜', desc: '薄雾或星夜时护航，检定增加 3 点。', effects: { lowVisibilityRollBonus: 3 }, bonusLine: '护目镜挡住了调皮的风，我看见你稳稳完成了这一段。' },
  { id: 'whale-charm', name: '幸运小鲸挂件', desc: '检定增加 1 点，纪念品发现率增加 10%，附赠鲸鱼彩蛋。', effects: { rollBonus: 1, souvenirBonus: 0.1 }, bonusLine: '小鲸挂件晃了一下——我听见海风在说今天有好运！' },
].map(item => Object.freeze({ ...item, effects: Object.freeze(item.effects) })));

const expeditionById = new Map(EXPEDITIONS.map(route => [route.id, route]));

function normalize(value) {
  return String(value ?? '').trim().toLocaleLowerCase();
}

function sportTokens(sport) {
  const values = [sport?.id, sport?.name];
  if (Array.isArray(sport?.aliases)) values.push(...sport.aliases);
  else if (typeof sport?.aliases === 'string') values.push(sport.aliases);
  return values.map(normalize).filter(Boolean);
}

function statePath(dataDir) {
  return join(dataDir, 'fish-x', 'state.json');
}

function emptyState() {
  return {
    schemaVersion: 3,
    recent: [],
    dailyCounts: {},
    dailyCountsStart: null,
    presets: [],
    captionRounds: {},
    images: {},
    customSports: [],
    customLocations: {},
    visitedLocations: {},
    seasonOverride: 'auto',
    seasonsVisited: [],
    profile: {
      totalPlays: 0,
      domains: Object.fromEntries(DOMAINS.map(domain => [domain, { xp: 0, level: 1 }])),
    },
    album: {},
    souvenirs: {},
    unlockedGear: ['basic-suit'],
    streak: { current: 0, best: 0, lastDate: null },
    daily: { date: null, sportId: null, weatherId: null, completed: false, completedCount: 0 },
    achievements: {},
    nightPlays: 0,
    expeditions: { activeId: null, progress: [], completedIds: [] },
    personalityTendency: { warmth: 0, courage: 0, joy: 0 },
  };
}

const SEASONS = Object.freeze({
  spring: { name: '樱风晴空季', months: [3, 4, 5], weather: '柔和春风与透亮晴空', recommendedDomains: ['air', 'park'] },
  summer: { name: '碧海逐浪季', months: [6, 7, 8], weather: '清凉海风与粼粼日光', recommendedDomains: ['water', 'air'] },
  autumn: { name: '枫谷穿行季', months: [9, 10, 11], weather: '温暖斜阳与澄澈秋风', recommendedDomains: ['rock', 'park'] },
  winter: { name: '极光雪原季', months: [12, 1, 2], weather: '清冽雪光与温柔极光', recommendedDomains: ['snow', 'air'] },
});

const FESTIVALS = Object.freeze([
  { id: 'new-year', name: '跨年与元旦', start: '12-30', end: '01-03', scenery: '青空边缘亮起温柔的新年灯火' },
  { id: 'spring-festival', name: '新春游园', start: '01-25', end: '02-12', scenery: '红灯笼与春日花枝点亮轻快游园气氛' },
  { id: 'qixi', name: '仲夏星夜', start: '08-07', end: '08-14', scenery: '银河般的星光映在安静的夏夜天幕' },
  { id: 'mid-autumn', name: '中秋月夜', start: '09-15', end: '09-25', scenery: '圆月清辉洒在柔和的山海之间' },
  { id: 'winter-holiday', name: '冬至与圣诞', start: '12-20', end: '12-26', scenery: '雪色灯火与暖金色窗光相映' },
]);

export function getSeasonState(override = 'auto', now = new Date()) {
  const normalizedOverride = ['auto', 'off', ...Object.keys(SEASONS)].includes(override) ? override : 'auto';
  const month = now.getMonth() + 1;
  const id = normalizedOverride === 'off'
    ? null
    : normalizedOverride === 'auto'
      ? Object.keys(SEASONS).find(season => SEASONS[season].months.includes(month))
      : normalizedOverride;
  const date = `${String(month).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  const festival = FESTIVALS.find(item => item.start <= item.end
    ? date >= item.start && date <= item.end
    : date >= item.start || date <= item.end) ?? null;
  return {
    active: id !== null,
    id,
    name: id ? SEASONS[id].name : null,
    weather: id ? SEASONS[id].weather : null,
    recommendedDomains: id ? [...SEASONS[id].recommendedDomains] : [],
    festival: festival ? { id: festival.id, name: festival.name, scenery: festival.scenery } : null,
  };
}

const safeText = (value, maxLength) => typeof value === 'string'
  ? value.replace(/[\u0000-\u001f\u007f-\u009f]/gu, '').trim().slice(0, maxLength)
  : '';

export function cleanLocation(value) {
  if (!isRecord(value)) return null;
  const id = safeText(value.id, 64);
  const name = safeText(value.name, 100);
  const region = safeText(value.region, 80);
  const scenery = safeText(value.scenery, 500);
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/u.test(id) || !name || !region || !scenery) return null;
  const mapCoordinate = key => value[key] === null ? null
    : Number.isFinite(value[key]) && value[key] >= 0 && value[key] <= 100 ? value[key] : undefined;
  const mapX = mapCoordinate('mapX');
  const mapY = mapCoordinate('mapY');
  return {
    id, name, region, scenery,
    ...(mapX !== undefined ? { mapX } : {}),
    ...(mapY !== undefined ? { mapY } : {}),
  };
}

function cleanCustomLocations(value) {
  if (!isRecord(value)) return {};
  return Object.fromEntries(Object.entries(value)
    .filter(([sportId, locations]) => typeof sportId === 'string' && sportId.trim() && Array.isArray(locations))
    .map(([sportId, locations]) => [sportId, locations.map(location => (
      isRecord(location) && location.deleted === true && /^[a-z0-9]+(?:-[a-z0-9]+)*$/u.test(location.id)
        ? { id: location.id, deleted: true }
        : cleanLocation(location)
    )).filter(Boolean)]));
}

function cleanVisitedLocations(value) {
  if (!isRecord(value)) return {};
  return Object.fromEntries(Object.entries(value).filter(([id, entry]) => (
    /^[a-z0-9]+(?:-[a-z0-9]+)*$/u.test(id) && isRecord(entry)
    && typeof entry.sportId === 'string' && typeof entry.name === 'string'
    && typeof entry.region === 'string' && typeof entry.scenery === 'string'
  )).map(([id, entry]) => [id, {
    id,
    name: safeText(entry.name, 100),
    region: safeText(entry.region, 80),
    scenery: safeText(entry.scenery, 500),
    ...(Number.isFinite(entry.mapX) && entry.mapX >= 0 && entry.mapX <= 100 ? { mapX: entry.mapX } : {}),
    ...(Number.isFinite(entry.mapY) && entry.mapY >= 0 && entry.mapY <= 100 ? { mapY: entry.mapY } : {}),
    sportId: safeText(entry.sportId, 80),
    sportName: safeText(entry.sportName, 100),
    count: Math.max(1, nonnegativeInteger(entry.count)),
    firstAt: typeof entry.firstAt === 'string' ? entry.firstAt : null,
    lastAt: typeof entry.lastAt === 'string' ? entry.lastAt : null,
  }]));
}

function cleanExpeditions(value) {
  const source = isRecord(value) ? value : {};
  const activeId = typeof source.activeId === 'string' && expeditionById.has(source.activeId) ? source.activeId : null;
  const route = activeId ? expeditionById.get(activeId) : null;
  // Only an ordered prefix can describe a completed chain of stops.
  const progress = [];
  for (const stop of route?.stops ?? []) {
    if (source.progress?.[progress.length] !== stop.locationId) break;
    progress.push(stop.locationId);
  }
  const completedIds = Array.isArray(source.completedIds)
    ? [...new Set(source.completedIds.filter(id => typeof id === 'string' && expeditionById.has(id)))]
    : [];
  return { activeId, progress, completedIds };
}

function cleanPersonalityTendency(value) {
  const source = isRecord(value) ? value : {};
  return {
    warmth: nonnegativeInteger(source.warmth),
    courage: nonnegativeInteger(source.courage),
    joy: nonnegativeInteger(source.joy),
  };
}

export function locationsForSport(sport, state = {}) {
  const locations = new Map((Array.isArray(sport?.locations) ? sport.locations : [])
    .map(cleanLocation).filter(Boolean).map(location => [location.id, location]));
  for (const location of state.customLocations?.[sport?.id] ?? []) {
    if (location?.deleted === true && typeof location.id === 'string') {
      locations.delete(location.id);
      continue;
    }
    const cleaned = cleanLocation(location);
    if (cleaned) locations.set(cleaned.id, cleaned);
  }
  return [...locations.values()];
}

function isRecord(value) {
  return value && typeof value === 'object' && !Array.isArray(value);
}

function nonnegativeInteger(value) {
  return Number.isSafeInteger(value) && value >= 0 ? value : 0;
}

function cleanDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/u.test(value)) return null;
  const date = new Date(`${value}T12:00:00Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value ? value : null;
}

export function localDate(now) {
  return `${String(now.getFullYear()).padStart(4, '0')}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

function cleanDailyCounts(value, recent) {
  const dailyCounts = {};
  if (value.dailyCounts === undefined) {
    for (const entry of recent) {
      const date = new Date(entry.at);
      if (!Number.isFinite(date.getTime())) continue;
      const day = cleanDate(localDate(date));
      if (day) dailyCounts[day] = (dailyCounts[day] ?? 0) + 1;
    }
  } else if (isRecord(value.dailyCounts)) {
    for (const [day, count] of Object.entries(value.dailyCounts)) {
      if (cleanDate(day) && Number.isSafeInteger(count) && count > 0) dailyCounts[day] = count;
    }
  }
  const earliest = Object.keys(dailyCounts).sort()[0] ?? null;
  const storedStart = value.dailyCounts === undefined ? null : cleanDate(value.dailyCountsStart);
  return { dailyCounts, dailyCountsStart: storedStart && (!earliest || storedStart < earliest) ? storedStart : earliest };
}

function validatePreset(value) {
  if (!isRecord(value) || typeof value.id !== 'string' || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/u.test(value.id)
    || value.id.length > 64 || typeof value.name !== 'string' || !value.name.trim()
    || [...value.name.trim()].length > 24 || /[\u0000-\u001f\u007f-\u009f]/u.test(value.name)) {
    throw new TypeError('预设 id 或名称无效，名称须为 1–24 字');
  }
  const preset = { id: value.id, name: value.name.trim() };
  for (const [key, pool] of [['weather', WEATHER_POOL], ['gear', GEAR_POOL], ['packItemId', PACK_ITEMS]]) {
    const selected = value[key] === undefined ? '' : value[key];
    if (selected !== '' && !pool.some(item => item.id === selected)) throw new TypeError(`预设 ${key} 无效`);
    preset[key] = selected;
  }
  return preset;
}

function cleanPresets(value) {
  const presets = new Map();
  for (const entry of Array.isArray(value) ? value : []) {
    try {
      const preset = validatePreset(entry);
      if (!presets.has(preset.id) && presets.size < 6) presets.set(preset.id, preset);
    } catch {}
  }
  return [...presets.values()];
}

function cleanProgress(value) {
  const streak = isRecord(value.streak) ? value.streak : {};
  const daily = isRecord(value.daily) ? value.daily : {};
  const current = nonnegativeInteger(streak.current);
  return {
    streak: { current, best: Math.max(current, nonnegativeInteger(streak.best)), lastDate: cleanDate(streak.lastDate) },
    daily: {
      date: cleanDate(daily.date),
      sportId: typeof daily.sportId === 'string' ? daily.sportId : null,
      weatherId: typeof daily.weatherId === 'string' ? daily.weatherId : null,
      completed: daily.completed === true,
      completedCount: nonnegativeInteger(daily.completedCount),
    },
    achievements: isRecord(value.achievements) ? value.achievements : {},
    nightPlays: nonnegativeInteger(value.nightPlays),
  };
}

function cleanProfile(value) {
  const initial = emptyState().profile;
  const profile = isRecord(value) ? value : {};
  const domains = isRecord(profile.domains) ? profile.domains : {};
  return {
    totalPlays: Number.isSafeInteger(profile.totalPlays) && profile.totalPlays >= 0 ? profile.totalPlays : 0,
    domains: Object.fromEntries(DOMAINS.map(domain => {
      const entry = isRecord(domains[domain]) ? domains[domain] : {};
      return [domain, {
        xp: Number.isSafeInteger(entry.xp) && entry.xp >= 0 ? entry.xp : 0,
        level: Number.isSafeInteger(entry.level) && entry.level >= 1 ? Math.min(10, entry.level) : initial.domains[domain].level,
      }];
    })),
  };
}

function repairSouvenir(value) {
  if (!isRecord(value)) return false;
  const builtin = builtinSouvenirById.get(value.id);
  if (!builtin || !['name', 'desc'].some(key => (
    typeof value[key] !== 'string' || !value[key].trim() || /\?{2,}|\uFFFD/u.test(value[key])
  ))) return false;
  Object.assign(value, builtin);
  return true;
}

export async function loadState(dataDir) {
  return withLock(pendingWrites, dataDir, () => readState(dataDir));
}

async function readState(dataDir) {
  let state;
  let repaired = false;
  try {
    const parsed = JSON.parse(await readFile(statePath(dataDir), 'utf8'));
    if (!isRecord(parsed) || parsed.schemaVersion !== 3 || !Array.isArray(parsed.recent)) return emptyState();
    const snapshots = [
      ...parsed.recent.map(entry => entry?.souvenir),
      parsed.last?.souvenir,
      ...Object.values(isRecord(parsed.souvenirs) ? parsed.souvenirs : {}),
    ];
    for (const souvenir of snapshots) {
      if (repairSouvenir(souvenir)) repaired = true;
    }
    const recent = parsed.recent
      .filter(entry => entry && typeof entry.id === 'string' && typeof entry.at === 'string')
      .map((entry, index) => Object.fromEntries([
        ['id', entry.id],
        ['at', entry.at],
        ['sportId', typeof entry.sportId === 'string' ? entry.sportId : entry.id],
        ['tripId', typeof entry.tripId === 'string' && entry.tripId ? entry.tripId
          : `legacy-${createHash('sha256').update(JSON.stringify([entry.id, entry.at, entry.caption, index])).digest('hex').slice(0, 24)}`],
        ...['sportName', 'caption', 'prompt', 'image', 'weather', 'outcome', 'domain', 'domainLevel', 'leveledUp', 'souvenir', 'gear', 'location', 'storyContext', 'totalPlays', 'sportCount', 'packItem', 'companionNote', 'userReaction', 'expedition', 'mood']
          .filter(key => entry[key] !== undefined)
          .map(key => [key, entry[key]]),
      ]))
      .slice(-HISTORY_LIMIT);
    const rounds = parsed.captionRounds;
    const captionRounds = rounds && typeof rounds === 'object' && !Array.isArray(rounds)
      ? Object.fromEntries(Object.entries(rounds)
        .filter(([, used]) => Array.isArray(used) && used.every(caption => typeof caption === 'string')))
      : {};
    const storedImages = parsed.images;
    const images = storedImages && typeof storedImages === 'object' && !Array.isArray(storedImages)
      ? Object.fromEntries(Object.entries(storedImages).filter(([sha256, image]) => (
        /^[a-f0-9]{64}$/i.test(sha256)
        && image && typeof image === 'object' && !Array.isArray(image)
        && typeof image.name === 'string'
        && image.name.toLowerCase().startsWith(`${sha256.slice(0, 16).toLowerCase()}.`)
        && Number.isSafeInteger(image.bytes) && image.bytes >= 0
      )).map(([sha256, image]) => [sha256.toLowerCase(), {
        name: image.name,
        bytes: image.bytes,
        sha256: typeof image.sha256 === 'string' ? image.sha256.toLowerCase() : sha256.toLowerCase(),
      }]))
      : {};
    state = {
      schemaVersion: 3,
      recent,
      ...cleanDailyCounts(parsed, recent),
      presets: cleanPresets(parsed.presets),
      ...(isRecord(parsed.last) ? { last: parsed.last } : {}),
      captionRounds,
      images,
      customSports: Array.isArray(parsed.customSports) ? parsed.customSports.filter(isRecord) : [],
      customLocations: cleanCustomLocations(parsed.customLocations),
      visitedLocations: cleanVisitedLocations(parsed.visitedLocations),
      seasonOverride: ['auto', 'off', ...Object.keys(SEASONS)].includes(parsed.seasonOverride) ? parsed.seasonOverride : 'auto',
      seasonsVisited: Array.isArray(parsed.seasonsVisited)
        ? [...new Set(parsed.seasonsVisited.filter(season => Object.hasOwn(SEASONS, season)))]
        : [],
      profile: cleanProfile(parsed.profile),
      album: isRecord(parsed.album) ? parsed.album : {},
      souvenirs: isRecord(parsed.souvenirs) ? parsed.souvenirs : {},
      unlockedGear: Array.isArray(parsed.unlockedGear)
        ? [...new Set(parsed.unlockedGear.filter(item => typeof item === 'string'))]
        : ['basic-suit'],
      expeditions: cleanExpeditions(parsed.expeditions),
      personalityTendency: cleanPersonalityTendency(parsed.personalityTendency),
      ...cleanProgress(parsed),
    };
  } catch {
    return emptyState();
  }
  if (repaired) await persistState(dataDir, state);
  return state;
}

export async function loadRecent(dataDir) {
  return (await loadState(dataDir)).recent.map(entry => ({ ...entry }));
}

export function exportSportPack(state = {}, options = {}) {
  if (options.sportIds != null && (!Array.isArray(options.sportIds)
    || options.sportIds.some(id => typeof id !== 'string'))) throw new TypeError('sportIds 必须是运动 id 数组');
  const selected = options.sportIds == null ? null : new Set(options.sportIds);
  return {
    format: 'cortico-fishx-sport-pack',
    version: 1,
    exportedAt: new Date().toISOString(),
    customSports: structuredClone((Array.isArray(state.customSports) ? state.customSports : [])
      .filter(sport => selected === null || selected.has(sport.id))),
    customLocations: structuredClone(Object.fromEntries(Object.entries(cleanCustomLocations(state.customLocations))
      .filter(([sportId]) => selected === null || selected.has(sportId)))),
  };
}

function cleanPackSport(value) {
  if (!isRecord(value)) return null;
  const sport = structuredClone(value);
  const textLimits = { id: 80, name: 30, tag: 40, scene: 500, pose: 500, light: 300, safety: 500 };
  for (const [key, maxLength] of Object.entries(textLimits)) sport[key] = safeText(sport[key], maxLength);
  sport.aliases = Array.isArray(sport.aliases) ? sport.aliases.map(item => safeText(item, 60)) : [];
  sport.captions = Array.isArray(sport.captions) ? sport.captions.map(item => safeText(item, 180)) : [];
  if (typeof sport.props === 'string') sport.props = safeText(sport.props, 300);
  else if (Array.isArray(sport.props)) sport.props = sport.props.map(item => safeText(item, 100));
  if (Array.isArray(sport.souvenirs)) sport.souvenirs = sport.souvenirs.map(item => ({
    id: safeText(item?.id, 100), name: safeText(item?.name, 80), desc: safeText(item?.desc, 200),
  }));
  sport.locations = Array.isArray(sport.locations) ? sport.locations.map(cleanLocation).filter(Boolean) : [];
  if (!sport.id.startsWith('custom-') || !sport.name || !DOMAINS.includes(sport.domain)
    || !sport.tag || !sport.scene || !sport.pose || !sport.light || !sport.safety
    || !sport.aliases.every(Boolean) || sport.captions.length < 3 || sport.captions.length > 5
    || sport.captions.some(caption => !caption) || new Set(sport.captions).size !== sport.captions.length
    || !(typeof sport.props === 'string' && sport.props || Array.isArray(sport.props) && sport.props.length && sport.props.every(Boolean))
    || !Array.isArray(sport.souvenirs) || sport.souvenirs.length !== 2
    || sport.souvenirs.some(item => !item.id || !item.name || !item.desc)) return null;
  return sport;
}

function packFailure(error) {
  return {
    ok: false,
    error,
    importedSports: 0,
    overwrittenSports: 0,
    skippedSports: 0,
    importedLocations: 0,
    overwrittenLocations: 0,
    skippedLocations: 0,
  };
}

export function importSportPack(state, pack, options = {}) {
  const mode = options.conflictMode ?? 'skip';
  if (!isRecord(state) || !isRecord(pack) || pack.format !== 'cortico-fishx-sport-pack' || pack.version !== 1
    || !Array.isArray(pack.customSports) || !isRecord(pack.customLocations)
    || !['skip', 'overwrite'].includes(mode)) return packFailure('运动包格式或冲突模式无效');
  const sports = pack.customSports.map(cleanPackSport);
  if (sports.some(sport => !sport) || new Set(sports.map(sport => sport.id)).size !== sports.length) {
    return packFailure('运动包包含无效或重复的自建运动');
  }
  const locations = {};
  for (const [sportId, list] of Object.entries(pack.customLocations)) {
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/u.test(sportId) || !Array.isArray(list)) return packFailure('运动包地点字段无效');
    const cleaned = list.map(location => isRecord(location) && location.deleted === true
      && /^[a-z0-9]+(?:-[a-z0-9]+)*$/u.test(location.id)
      ? { id: location.id, deleted: true }
      : cleanLocation(location));
    if (cleaned.some(location => !location) || new Set(cleaned.map(location => location.id)).size !== cleaned.length) {
      return packFailure(`运动包地点无效：${sportId}`);
    }
    locations[sportId] = cleaned;
  }

  state.customSports = Array.isArray(state.customSports) ? state.customSports : [];
  state.customLocations = cleanCustomLocations(state.customLocations);
  const result = {
    ok: true, importedSports: 0, overwrittenSports: 0, skippedSports: 0,
    importedLocations: 0, overwrittenLocations: 0, skippedLocations: 0,
  };
  for (const sport of sports) {
    const sameId = state.customSports.findIndex(item => item.id === sport.id);
    const sameName = state.customSports.some((item, index) => index !== sameId && normalize(item.name) === normalize(sport.name));
    if (sameName || sameId >= 0 && mode === 'skip') { result.skippedSports += 1; continue; }
    if (sameId >= 0) { state.customSports[sameId] = sport; result.overwrittenSports += 1; }
    else { state.customSports.push(sport); result.importedSports += 1; }
  }
  for (const [sportId, incoming] of Object.entries(locations)) {
    const current = state.customLocations[sportId] ?? [];
    const merged = [...current];
    for (const location of incoming) {
      const sameId = merged.findIndex(item => item.id === location.id);
      const sameName = merged.some((item, index) => index !== sameId && normalize(item.name) === normalize(location.name));
      if (sameName || sameId >= 0 && mode === 'skip') { result.skippedLocations += 1; continue; }
      if (sameId >= 0) { merged[sameId] = location; result.overwrittenLocations += 1; }
      else { merged.push(location); result.importedLocations += 1; }
    }
    state.customLocations[sportId] = merged;
  }
  return result;
}

// Serialize selection and persistence together so simultaneous chat requests share a round.
function withLock(queue, dataDir, action) {
  const path = resolve(statePath(dataDir));
  const key = process.platform === 'win32' ? path.toLowerCase() : path;
  const previous = queue.get(key) ?? Promise.resolve();
  const current = previous.catch(() => {}).then(action);
  queue.set(key, current);
  return current.finally(() => {
    if (queue.get(key) === current) queue.delete(key);
  });
}

export function withPlayLock(dataDir, action) {
  return withLock(pendingPlays, dataDir, action);
}

export function recordPlay(dataDir, id, caption, metadata = {}) {
  if (metadata.dryRun === true) return loadRecent(dataDir);
  return withLock(pendingWrites, dataDir, () => writePlay(dataDir, id, caption, metadata));
}

export function savePreset(dataDir, value) {
  return withLock(pendingWrites, dataDir, async () => {
    const preset = validatePreset(isRecord(value) ? { ...value, id: value.id ?? randomUUID() } : value);
    const state = await readState(dataDir);
    const index = state.presets.findIndex(item => item.id === preset.id);
    if (index >= 0) state.presets[index] = preset;
    else {
      if (state.presets.length >= 6) throw new RangeError('最多保存 6 组行囊预设');
      state.presets.push(preset);
    }
    await persistState(dataDir, state);
    return structuredClone(state.presets);
  });
}

export function deletePreset(dataDir, id) {
  return withLock(pendingWrites, dataDir, async () => {
    if (typeof id !== 'string' || !id.trim()) throw new TypeError('预设 id 必须是非空文本');
    const state = await readState(dataDir);
    const index = state.presets.findIndex(item => item.id === id);
    if (index < 0) return structuredClone(state.presets);
    state.presets.splice(index, 1);
    await persistState(dataDir, state);
    return structuredClone(state.presets);
  });
}

export function recordImageForLatestPlay(dataDir, image) {
  return withLock(pendingWrites, dataDir, () => writeImageForLatestPlay(dataDir, image));
}

export function saveImageBufferForLatestPlay(dataDir, { buffer, extension, sourceLabel } = {}) {
  return withLock(pendingWrites, dataDir, () => writeImageBufferForLatestPlay(dataDir, { buffer, extension, sourceLabel }));
}

export function addCustomSport(dataDir, sport) {
  const entry = structuredClone(sport);
  return withLock(pendingWrites, dataDir, async () => {
    if (!isRecord(entry) || typeof entry.id !== 'string' || !entry.id.startsWith('custom-')
      || typeof entry.name !== 'string' || !entry.name.trim() || [...entry.name.trim()].length > 30
      || !DOMAINS.includes(entry.domain)) {
      throw new TypeError('自定义运动的 id 或名称无效');
    }
    const state = await readState(dataDir);
    const existingTokens = new Set([...builtinSports, ...state.customSports].flatMap(sportTokens));
    if (sportTokens(entry).some(token => existingTokens.has(token))) {
      throw new Error('运动 id、名称或别名已存在');
    }
    state.customSports.push(entry);
    await persistState(dataDir, state);
    return entry;
  });
}

export function upsertLocation(dataDir, sportId, value) {
  return withLock(pendingWrites, dataDir, async () => {
    const location = cleanLocation(value);
    if (typeof sportId !== 'string' || !sportId.trim() || !location) throw new TypeError('运动 id 或地点信息无效');
    const state = await readState(dataDir);
    const locations = state.customLocations[sportId] ?? [];
    const index = locations.findIndex(item => item.id === location.id);
    if (index >= 0) locations[index] = location;
    else locations.push(location);
    state.customLocations[sportId] = locations;
    await persistState(dataDir, state);
    return location;
  });
}

export function removeLocation(dataDir, sportId, id, builtinLocation = false) {
  return withLock(pendingWrites, dataDir, async () => {
    if (typeof sportId !== 'string' || !sportId.trim() || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/u.test(String(id ?? ''))) {
      throw new TypeError('运动 id 或地点 id 无效');
    }
    const state = await readState(dataDir);
    const locations = state.customLocations[sportId] ?? [];
    const index = locations.findIndex(item => item.id === id);
    if (index >= 0) locations.splice(index, 1);
    if (builtinLocation || index >= 0 && locations.some(item => item.id === id && item.deleted)) {
      locations.push({ id, deleted: true });
    }
    state.customLocations[sportId] = locations;
    await persistState(dataDir, state);
    return id;
  });
}

export function setSeasonOverride(dataDir, value) {
  return withLock(pendingWrites, dataDir, async () => {
    if (!['auto', 'off', ...Object.keys(SEASONS)].includes(value)) throw new TypeError('季节设置无效');
    const state = await readState(dataDir);
    state.seasonOverride = value;
    await persistState(dataDir, state);
    return value;
  });
}

export function startExpedition(dataDir, expeditionId) {
  return withLock(pendingWrites, dataDir, async () => {
    const route = expeditionById.get(expeditionId);
    if (!route) throw new TypeError('远征路线不存在');
    const state = await readState(dataDir);
    if (state.expeditions.activeId === route.id) return state.expeditions;
    if (state.expeditions.completedIds.includes(route.id)) throw new Error('这条远征路线已经完成');
    state.expeditions = { ...state.expeditions, activeId: route.id, progress: [] };
    await persistState(dataDir, state);
    return state.expeditions;
  });
}

export function abandonExpedition(dataDir) {
  return withLock(pendingWrites, dataDir, async () => {
    const state = await readState(dataDir);
    state.expeditions = { ...state.expeditions, activeId: null, progress: [] };
    await persistState(dataDir, state);
    return state.expeditions;
  });
}

export function reactTrip(dataDir, tripId, reaction) {
  return withLock(pendingWrites, dataDir, async () => {
    if (typeof tripId !== 'string' || !tripId.trim()) throw new TypeError('tripId 必须是非空文本');
    if (!['praise', 'encourage', 'highfive'].includes(reaction)) throw new TypeError('reaction 无效');
    const state = await readState(dataDir);
    const index = state.recent.findIndex(entry => entry.tripId === tripId);
    if (index < 0) throw new Error('未找到指定的运动记录');
    if (state.recent[index].userReaction) throw new Error('这条运动记录已经互动过');
    const updated = { ...state.recent[index], userReaction: reaction };
    state.recent[index] = updated;
    const tendencyKey = { praise: 'warmth', encourage: 'courage', highfive: 'joy' }[reaction];
    state.personalityTendency = {
      ...state.personalityTendency,
      [tendencyKey]: state.personalityTendency[tendencyKey] + 1,
    };
    await persistState(dataDir, state);
    return { trip: updated, personalityTendency: state.personalityTendency };
  });
}

export function saveSportPackImport(dataDir, pack, options = {}) {
  return withLock(pendingWrites, dataDir, async () => {
    const state = await readState(dataDir);
    const result = importSportPack(state, pack, options);
    if (result.ok) await persistState(dataDir, state);
    return result;
  });
}

export function removeCustomSport(dataDir, id) {
  return withLock(pendingWrites, dataDir, async () => {
    const state = await readState(dataDir);
    if (builtinSports.some(sport => sport.id === id)) throw new Error('内置运动不可删除');
    const index = state.customSports.findIndex(sport => sport.id === id);
    if (index < 0) throw new Error('未找到该自定义运动');
    state.customSports.splice(index, 1);
    await persistState(dataDir, state);
    return id;
  });
}

async function persistState(dataDir, state) {
  const directory = join(dataDir, 'fish-x');
  const destination = statePath(dataDir);
  await mkdir(directory, { recursive: true });
  const temporary = join(directory, `.state-${process.pid}-${randomUUID()}.tmp`);
  try {
    await writeFile(temporary, `${JSON.stringify(state, null, 2)}\n`, { encoding: 'utf8', flag: 'wx' });
    await rename(temporary, destination);
  } finally {
    await rm(temporary, { force: true }).catch(() => {});
  }
}

async function writePlay(dataDir, id, caption, metadata = {}) {
  const state = await readState(dataDir);
  const sportId = String(metadata.sportId ?? id);
  const at = metadata.at ?? new Date().toISOString();
  const day = cleanDate(localDate(new Date(at)));
  if (!day) throw new TypeError('运动记录时间无效');
  state.dailyCounts[day] = (state.dailyCounts[day] ?? 0) + 1;
  if (!state.dailyCountsStart || day < state.dailyCountsStart) state.dailyCountsStart = day;
  const recentEntry = {
    id: sportId,
    sportId,
    tripId: typeof metadata.tripId === 'string' ? metadata.tripId : randomUUID(),
    at,
    ...(typeof metadata.sportName === 'string' ? { sportName: metadata.sportName } : {}),
    ...(typeof caption === 'string' ? { caption } : {}),
    ...(typeof metadata.prompt === 'string' ? { prompt: metadata.prompt } : {}),
    ...Object.fromEntries(['weather', 'outcome', 'domain', 'domainLevel', 'leveledUp', 'souvenir', 'gear', 'location', 'storyContext', 'totalPlays', 'sportCount', 'packItem', 'companionNote', 'expedition', 'mood']
      .filter(key => metadata[key] !== undefined)
      .map(key => [key, metadata[key]])),
  };
  state.recent.push(recentEntry);
  state.last = { ...recentEntry };
  if (typeof caption === 'string') {
    const used = Object.hasOwn(state.captionRounds, sportId) ? state.captionRounds[sportId] : [];
    const nextRound = used.includes(caption) ? [caption] : [...used, caption];
    state.captionRounds = { ...state.captionRounds, [sportId]: nextRound };
  }
  const previousAlbum = state.album[sportId] ?? {};
  const outcomeRank = { funny: 0, steady: 1, great: 2 };
  const previousOutcome = previousAlbum.bestOutcome;
  const bestOutcome = metadata.outcome && (outcomeRank[metadata.outcome] ?? -1) > (outcomeRank[previousOutcome] ?? -1)
    ? metadata.outcome
    : previousOutcome;
  state.album = {
    ...state.album,
    [sportId]: {
      ...previousAlbum,
      count: (Number.isSafeInteger(previousAlbum.count) && previousAlbum.count > 0 ? previousAlbum.count : 0) + 1,
      ...(bestOutcome ? { bestOutcome } : {}),
      firstPlayedAt: previousAlbum.firstPlayedAt ?? at,
      lastPlayedAt: at,
    },
  };
  if (metadata.souvenir && typeof metadata.souvenir.id === 'string') {
    const previousSouvenir = state.souvenirs[metadata.souvenir.id] ?? {};
    state.souvenirs = {
      ...state.souvenirs,
      [metadata.souvenir.id]: {
        id: metadata.souvenir.id,
        name: metadata.souvenir.name,
        sportId,
        desc: metadata.souvenir.desc,
        ...(metadata.souvenir.seasonal ? { seasonal: metadata.souvenir.seasonal } : {}),
        count: (Number.isSafeInteger(previousSouvenir.count) && previousSouvenir.count > 0 ? previousSouvenir.count : 0) + 1,
        firstAt: previousSouvenir.firstAt ?? at,
      },
    };
  }
  if (metadata.location && typeof metadata.location.id === 'string') {
    const location = cleanLocation(metadata.location);
    if (location) {
      const previousLocation = state.visitedLocations[location.id] ?? {};
      state.visitedLocations = {
        ...state.visitedLocations,
        [location.id]: {
          ...location,
          sportId,
          sportName: typeof metadata.sportName === 'string' ? metadata.sportName : sportId,
          count: (Number.isSafeInteger(previousLocation.count) && previousLocation.count > 0 ? previousLocation.count : 0) + 1,
          firstAt: previousLocation.firstAt ?? at,
          lastAt: at,
        },
      };
    }
  }
  state.profile = metadata.profile ? cleanProfile(metadata.profile) : {
    ...state.profile,
    totalPlays: state.profile.totalPlays + 1,
  };
  if (Array.isArray(metadata.unlockedGear)) state.unlockedGear = [...new Set(metadata.unlockedGear)];
  const next = {
    ...state,
    ...cleanProgress({ ...state, ...metadata }),
    expeditions: cleanExpeditions(metadata.expeditions ?? state.expeditions),
    personalityTendency: cleanPersonalityTendency(state.personalityTendency),
    seasonsVisited: [...new Set([...(state.seasonsVisited ?? []), ...(Array.isArray(metadata.seasonsVisited) ? metadata.seasonsVisited : [])])],
    recent: state.recent.slice(-HISTORY_LIMIT),
  };
  await persistState(dataDir, next);
  return next.recent;
}

async function writeImageForLatestPlay(dataDir, image) {
  const state = await readState(dataDir);
  const latestIndex = state.recent.length - 1;
  if (latestIndex < 0) throw new Error('没有最近一次运动记录，无法关联图片');
  if (!image || typeof image.name !== 'string' || !/^[a-f0-9]{16}\.(png|jpe?g|gif|webp|bmp|avif)$/i.test(image.name)) {
    throw new TypeError('图片记录无效');
  }
  if (!/^[a-f0-9]{64}$/i.test(String(image.sha256)) || !Number.isSafeInteger(image.bytes) || image.bytes < 0) {
    throw new TypeError('图片元数据无效');
  }
  const sha256 = String(image.sha256).toLowerCase();
  if (image.name.toLowerCase() !== image.name || !image.name.toLowerCase().startsWith(`${sha256.slice(0, 16)}.`)) {
    throw new TypeError('图片名称与 SHA-256 不匹配');
  }
  state.recent[latestIndex] = { ...state.recent[latestIndex], image: image.name };
  state.images = {
    ...state.images,
    [sha256]: { name: image.name, bytes: image.bytes, sha256 },
  };
  const sportId = state.recent[latestIndex].sportId;
  if (state.album[sportId]) state.album[sportId] = { ...state.album[sportId], lastImage: image.name };
  const next = {
    ...state,
    recent: state.recent.slice(-HISTORY_LIMIT),
  };
  await persistState(dataDir, next);
  return next.recent.at(-1);
}

async function writeImageBufferForLatestPlay(dataDir, { buffer, extension, sourceLabel } = {}) {
  const bytes = Buffer.isBuffer(buffer) ? buffer : buffer instanceof Uint8Array ? Buffer.from(buffer) : null;
  if (!bytes?.length || bytes.byteLength > 12 * 1024 * 1024) throw new TypeError('鍥剧墖蹇呴』闈炵┖涓斾笉瓒呰繃 12 MB');
  const ext = typeof extension === 'string' ? extension.toLowerCase().replace(/^\.?/u, '') : '';
  if (!['png', 'jpg', 'jpeg', 'gif', 'webp', 'bmp', 'avif'].includes(ext)) throw new TypeError('Invalid image extension');
  const sha256 = createHash('sha256').update(bytes).digest('hex');
  const name = `${sha256.slice(0, 16)}.${ext}`;
  const directory = join(dataDir, 'fish-x', 'images');
  await mkdir(directory, { recursive: true });
  const destination = join(directory, name);
  const temporary = join(directory, `.image-${process.pid}-${randomUUID()}.tmp`);
  try {
    try {
      await writeFile(temporary, bytes, { flag: 'wx' });
      await rename(temporary, destination);
    } catch (error) {
      if (error?.code !== 'EEXIST') throw error;
      const existing = await readFile(destination);
      if (createHash('sha256').update(existing).digest('hex') !== sha256) throw new Error('鍥剧墖鍝堝笇鍓嶇紑鍐茬獊');
    }
    await writeImageForLatestPlay(dataDir, { name, bytes: bytes.byteLength, sha256, ...(sourceLabel ? { sourceLabel } : {}) });
    return { name, sha256, bytes: bytes.byteLength };
  } catch (error) {
    throw error;
  } finally {
    await rm(temporary, { force: true }).catch(() => {});
  }
}
