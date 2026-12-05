import { fileURLToPath } from 'node:url';
import { fishxAttachImage, fishxGo, fishxInvoke, fishxList, resolveSports } from './tools.js';

export const ID = 'fishx';
export const LABEL = '青空极限运动';

/** 运行提示的绝对路径：Coo 的 prefix 层按这个路径读模板。 */
const ENV_PROMPT = fileURLToPath(new URL('./ENV_PROMPT.md', import.meta.url));

export const DEFAULTS = Object.freeze({
  enabled: false,
  fishxRef: '',
  fishxCard: '',
  fishxStyle: '',
  fishxNoRepeat: 3,
  fishxSend: true,
  fishxSports: '',
  fishxDrawTool: '',
  fishxAutoOuting: false,
  fishxAutoOutingHours: 8,
});

const TOOL_DECLS = Object.freeze([
  {
    name: 'fishx_go',
    description: '随机或指定游玩并返回动态回执，可预览。',
    parameters: {
      type: 'object',
      properties: {
        sport: { type: 'string', description: '指定运动；省略则随机。' },
        excludeRecent: { type: 'number', description: '随机时跳过最近游玩的运动数。' },
        dryRun: { type: 'boolean', description: '仅预览，不保存进度。' },
        weather: { type: 'string', description: '指定天气时段 id；省略则随机。' },
        gear: { type: 'string', description: '指定已解锁装备 id；省略则随机。' },
        locationId: { type: 'string', description: '指定地点 id；省略则随机。' },
        expeditionId: { type: 'string', description: '沿已启动的远征路线前往下一站。' },
        packItemId: { type: 'string', description: '随身小物 id；可从 state 的 packItems 目录选择。' },
      },
      required: [],
      additionalProperties: false,
    },
    // tags 只能用 read / write / speak / act / flow / snapshot；'companion' 不在契约里。
    tags: ['read', 'write'],
  },
  {
    name: 'fishx_attach_image',
    description: '关联已生成的本地图片以供面板显示，不生成或发送图片。',
    parameters: {
      type: 'object',
      properties: {
        path: { type: 'string', description: '已生成图片的本地绝对路径。' },
      },
      required: ['path'],
      additionalProperties: false,
    },
    tags: ['read', 'write'],
  },
  {
    name: 'fishx_list',
    description: '查看运动清单、详情、历史或成长图鉴。',
    parameters: {
      type: 'object',
      properties: {
        view: { type: 'string', enum: ['all', 'sport', 'history', 'album'], description: '视图类型，默认 all。' },
        id: { type: 'string', description: 'sport 视图的运动 id。' },
        all: { type: 'boolean', description: 'history 视图是否返回全部记录。' },
      },
      required: [],
      additionalProperties: false,
    },
    tags: ['read', 'snapshot'],
  },
]);

const TOOL_SUMMARIES = {
  fishx_go: {
    zh: '随机或指定游玩并返回动态回执，支持预览。',
    en: 'Play a random or specified sport and return a story receipt, with preview support.',
  },
  fishx_attach_image: {
    zh: '关联已生成的本地图片供面板显示。',
    en: 'Attach a generated local image for panel display.',
  },
  fishx_list: {
    zh: '查看运动清单、详情、历史或成长图鉴。',
    en: 'Browse sports, details, history, or the progression album.',
  },
};

const describeTools = () => TOOL_DECLS.map(({ name, description, parameters, tags }) => ({
  name,
  description,
  parameters,
  tags: [...tags],
  summary: TOOL_SUMMARIES[name],
}));

const CONFIG_LABELS = {
  zh: {
    title: '青空极限运动',
    fishxRef: '参考角色正名',
    fishxRefDesc: '默认留空（直接使用人型角色卡文生图）；填入生图库角色正名后原样作为 characters 传给执行方，并叠加人型角色卡的运动穿搭约束。不校验素材库。',
    fishxCard: '人型角色卡设定',
    fishxCardDesc: '默认留空使用内置三视图小蓝鲸少女角色卡（深海蓝渐变冰蓝长卷发、鲸鳍耳、完整人类四肢+腰后小鲸尾、深蓝白专业运动服）；非空时覆盖内置角色卡。',
    fishxStyle: '画风',
    fishxStyleDesc: '留空使用内置淡治愈清透日系插画画风；非空用这里的描述。',
    fishxNoRepeat: '随机时避开最近几项',
    fishxNoRepeatDesc: '0 表示不避重；默认 3。排除后没有剩余项目时回退整个运动池。',
    fishxSend: '出图委派时要求发送',
    fishxSendDesc: '只表达发送意图，不保证目标工具支持或真的发出去。',
    fishxSports: '自定义运动清单（JSON）',
    fishxSportsDesc: '整体覆盖内置 18 项；面板添加的运动另行合并并保存在本地。非法内容回退内置列表并在回执里附警告。',
    fishxDrawTool: '出图工具名',
    fishxDrawToolDesc: '纯文字模式请留空；如需委派外部生图工具，请显式填写当前会话可用的工具名。若需使用直连 API 或本地 ComfyUI/SD WebUI，请在面板「🎨 出图设置」中配置。',
    fishxAutoOuting: '自主出行与定时推送',
    fishxAutoOutingDesc: '默认关闭；开启后定时随机游玩，并向主对话寄回明信片。',
    fishxAutoOutingHours: '自主出行间隔（小时）',
    fishxAutoOutingHoursDesc: '整数小时，至少 1 小时，默认 8 小时。',
  },
  en: {
    title: 'Azure Sky Extreme Sports',
    fishxRef: 'Reference character name',
    fishxRefDesc: 'Empty uses the humanoid character card text anchor. A value is passed through as characters alongside the card; the library is not checked.',
    fishxCard: 'Humanoid character card',
    fishxCardDesc: 'Empty uses the built-in humanoid blue-whale girl character sheet (deep-blue gradient curls, fin ears, human limbs + small whale tail, navy/white sport gear). Non-empty overrides the built-in card.',
    fishxStyle: 'Style',
    fishxStyleDesc: 'Empty uses the built-in soft healing anime illustration style.',
    fishxNoRepeat: 'Skip the last N sports when picking',
    fishxNoRepeatDesc: '0 disables the skip; default 3. Falls back to the whole pool when nothing is left.',
    fishxSend: 'Ask the draw tool to send',
    fishxSendDesc: 'An intent only; the target tool may not support it or may not send.',
    fishxSports: 'Custom sports list (JSON)',
    fishxSportsDesc: 'Replaces the built-in eighteen entirely; sports added in the panel are merged separately and saved locally. Invalid content falls back to the built-in list with a receipt warning.',
    fishxDrawTool: 'Draw tool name',
    fishxDrawToolDesc: 'Leave empty for text-only mode. To delegate image generation, explicitly enter a tool name available in the current session. For a direct API or local ComfyUI/SD WebUI, configure the “🎨 出图设置” panel.',
    fishxAutoOuting: 'Automatic outings and scheduled postcards',
    fishxAutoOutingDesc: 'Off by default. Enable to play a random sport periodically and send a postcard to the main conversation.',
    fishxAutoOutingHours: 'Automatic outing interval (hours)',
    fishxAutoOutingHoursDesc: 'Whole hours, at least 1; defaults to 8.',
  },
};

/** 配置组的可写路径必须落在 `worlds.fishx.` 段内，且 defaults() 里要有同名项。 */
export function configGroup(language = 'zh') {
  const t = CONFIG_LABELS[language === 'en' ? 'en' : 'zh'];
  const K = `worlds.${ID}`;
  const text = (key, title, description) => ({ [`${K}.${key}`]: { type: 'string', title, description } });
  const bool = (key, title, description) => ({ [`${K}.${key}`]: { type: 'boolean', title, description } });
  return {
    id: `world:${ID}`,
    owner: `world:${ID}`,
    schema: {
      type: 'object',
      title: t.title,
      properties: {
        ...text('fishxRef', t.fishxRef, t.fishxRefDesc),
        [`${K}.fishxCard`]: {
          type: 'string', title: t.fishxCard, description: t.fishxCardDesc, multiline: true,
        },
        ...text('fishxStyle', t.fishxStyle, t.fishxStyleDesc),
        [`${K}.fishxNoRepeat`]: {
          type: 'integer', title: t.fishxNoRepeat, description: t.fishxNoRepeatDesc,
          minimum: 0, 'x-suffix': ' 项',
        },
        ...bool('fishxSend', t.fishxSend, t.fishxSendDesc),
        [`${K}.fishxSports`]: {
          type: 'string', title: t.fishxSports, description: t.fishxSportsDesc, multiline: true,
        },
        ...text('fishxDrawTool', t.fishxDrawTool, t.fishxDrawToolDesc),
        ...bool('fishxAutoOuting', t.fishxAutoOuting, t.fishxAutoOutingDesc),
        [`${K}.fishxAutoOutingHours`]: {
          type: 'integer', title: t.fishxAutoOutingHours, description: t.fishxAutoOutingHoursDesc,
          minimum: 1,
        },
      },
    },
  };
}

function getConfig(ctx) {
  const cfg = ctx?.cfg ?? {};
  return cfg.worlds?.[ID] ?? cfg;
}

class FishxWorld {
  constructor(ctx) {
    // Core 按实例 id 归属工具与事件，装配层按定义 id 找槽位：两者必须相等。
    this.id = ID;
    this.dataDir = ctx.dataDir;
    this.config = getConfig(ctx);
    this.host = null;
    this.autoOutingTimer = null;
    this.autoOutingTask = null;
    const { sports, warning } = resolveSports(this.config);
    this.sports = sports;
    this.sportsWarning = warning;
  }

  tools() {
    const env = { dataDir: this.dataDir, config: this.config, sports: this.sports, sportsWarning: this.sportsWarning };
    return [
      {
        ...TOOL_DECLS[0],
        parameters: structuredClone(TOOL_DECLS[0].parameters),
        handler: async (params = {}) => toToolOutcome(await fishxGo(params, env)),
      },
      {
        ...TOOL_DECLS[1],
        parameters: structuredClone(TOOL_DECLS[1].parameters),
        handler: async (params = {}) => {
          const result = await fishxAttachImage(params, env);
          return result.ok
            ? { text: JSON.stringify(result) }
            : { text: JSON.stringify(result), failed: true };
        },
      },
      {
        ...TOOL_DECLS[2],
        parameters: structuredClone(TOOL_DECLS[2].parameters),
        handler: async (params = {}) => toToolOutcome(await fishxList(params, env)),
      },
    ];
  }

  /** 模板没有占位符；返回空对象 = 保留模板全文，返回 null 才会整段省略。 */
  envPromptVars() {
    return {};
  }

  webUi(language = 'zh') {
    const env = {
      dataDir: this.dataDir,
      config: this.config,
      sports: this.sports,
      sportsWarning: this.sportsWarning,
      pushEvent: (...args) => this.host?.pushEvent?.(...args),
      logger: this.host?.logger,
    };
    return {
      panels: [{
        id: 'play',
        title: language === 'en' ? 'Play Once' : '玩一次',
        getMethods: ['state', 'history', 'image'],
      }],
      invoke: async (panelId, method, args = []) => {
        if (panelId !== 'play') return { ok: false, error: `未知面板：${String(panelId)}` };
        return fishxInvoke(method, args, env);
      },
      config: [configGroup(language)],
      promptDocs: [{
        key: `worlds.${ID}.env`,
        title: LABEL,
        description: '青空极限运动的运行说明：什么时候调用、出图怎么委派、没有工具时怎么降级。',
        path: ENV_PROMPT,
        role: 'envPrompt',
      }],
    };
  }

  async start(host) {
    if (this.autoOutingTimer !== null) clearInterval(this.autoOutingTimer);
    this.autoOutingTimer = null;
    this.host = host ?? null;
    if (this.config.fishxAutoOuting !== true || typeof host?.pushEvent !== 'function') return;
    const configuredHours = Number(this.config.fishxAutoOutingHours ?? DEFAULTS.fishxAutoOutingHours);
    const hours = Number.isFinite(configuredHours) ? Math.max(1, Math.floor(configuredHours)) : DEFAULTS.fishxAutoOutingHours;
    const intervalMs = Math.min(2_147_483_647, hours * 60 * 60 * 1000);
    const timer = setInterval(() => {
      if (this.autoOutingTimer !== timer || this.autoOutingTask) return;
      this.autoOutingTask = (async () => {
        try {
          const result = await fishxInvoke('play', [], {
            dataDir: this.dataDir,
            config: this.config,
            sports: this.sports,
            sportsWarning: this.sportsWarning,
            auto: true,
            logger: host.logger,
            pushEvent: (...args) => this.autoOutingTimer === timer ? host.pushEvent(...args) : undefined,
          });
          if (!result.ok) throw new Error(result.error);
        } catch (error) {
          try { host.logger?.warn?.('Unable to complete automatic Fishx outing', error); } catch {}
        } finally {
          this.autoOutingTask = null;
        }
      })();
      return this.autoOutingTask;
    }, intervalMs);
    this.autoOutingTimer = timer;
    timer.unref?.();
  }

  async stop() {
    if (this.autoOutingTimer !== null) clearInterval(this.autoOutingTimer);
    this.autoOutingTimer = null;
    this.host = null;
    await this.autoOutingTask;
  }
}

/**
 * Core 的工具回执只认字符串或 `{ text: string }`。
 * 插件自己的回执对象原封不动塞进 text，模型才看得到 sport / draw / note；
 * `ok: false` 时补 failed，让宿主标成失败而不是成功。
 */
function toToolOutcome(receipt) {
  const text = JSON.stringify(receipt);
  return receipt?.ok === false ? { text, failed: true } : { text };
}

export const fishxDefinition = {
  id: ID,
  label: LABEL,
  defaults: () => structuredClone(DEFAULTS),
  preflight: () => {
    if (typeof structuredClone !== 'function') throw new Error('青空极限运动需要 Node 22+ 的 structuredClone。');
  },
  // Keep construction pure: resolving the in-memory config must not touch disk or start work.
  create: (ctx) => new FishxWorld(ctx),
  describe: {
    tools: describeTools(),
    events: [{
      type: 'fishx.play',
      description: 'A play started from the Fishx World web panel or an optional automatic outing (auto: true), including its caption, dynamic story context, daily completion, streak, new achievements, personality, and optional drawing instructions.',
    }],
  },
};

export { FishxWorld, TOOL_DECLS as FISHX_TOOL_DECLS, ID as FISHX_WORLD_ID };
export default fishxDefinition;
