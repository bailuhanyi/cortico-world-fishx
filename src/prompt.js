export const DEFAULT_STYLE = '统一淡治愈清透日系插画风：呼应「心里有风，眼里有光」，柔和晨光、澄澈青蓝与暖色低饱和、干净细腻线条；人物头身比与手脚肢体结构准确自然，所有画面保持同一套色彩、光线方向与线条密度，治愈明亮而不写实血腥。';

export const DEFAULT_CARD = '日系清透二次元插画风少女，拥有完整修长的人类双手与双腿双脚（自然头身比，手脚结构准确）：蓬松微卷的深海宝蓝渐变冰蓝色长发垂至腰臀，脑后横向编有一圈麻花辫并在正后方系一枚天蓝色蝴蝶结；头部两侧仅长有一对蓝白渐变鲸鳍耳替代人耳（无多余耳朵），耳侧长发自然垂落；清澈明亮的宝石蓝大眼睛，白皙脸颊透淡粉红晕，干净清甜的自然微笑；尾巴根部清晰连接在尾椎后腰正中，顺着脊柱与双腿方向自然延伸的深海蓝渐变浅白分叉小鲸尾。进行极限运动时，身穿贴合当前项目的深海军蓝×纯白配色专业运动服与护具（可点缀喷水小蓝鲸徽章细节），头盔与护目镜佩戴自然且露出海蓝卷发与小鲸鳍耳。';

export const DEFAULT_ANCHOR = DEFAULT_CARD;

const NEGATIVE = '不画多余肢体或畸形手脚；不画受伤、血腥、坠落惨状；不画真实品牌 logo；不画可被模仿的危险动作细节；不出现文字水印。';

export const WEATHER_POOL = Object.freeze([
  { id: 'sunny-morning', name: '澄澈晨光', description: '清透的晨光与明亮天色' },
  { id: 'golden-sunset', name: '黄金日落', description: '温暖的黄金日落与柔和轮廓光' },
  { id: 'misty-breeze', name: '薄雾微风', description: '轻柔薄雾和舒适微风' },
  { id: 'starry-twilight', name: '星夜微光', description: '安全可见的星夜微光与宁静蓝调' },
]);

export const GEAR_POOL = Object.freeze([
  { id: 'basic-suit', name: '专业运动服', description: '穿着贴合项目的专业运动服与基础护具' },
  { id: 'action-cam', name: '运动相机', description: '运动相机第一人称微仰拍，带出自然的临场感' },
  { id: 'drone-wide', name: '广角航拍', description: '广角航拍构图，舒展呈现人物与开阔环境' },
  { id: 'aurora-paint', name: '荧光涂装护具', description: '佩戴点缀柔和荧光涂装的安全护具' },
]);

const OUTCOME_DETAILS = Object.freeze({
  great: '检定表现惊艳，动作舒展自信，神情明亮专注',
  steady: '检定表现平稳，动作从容协调，神情轻松笃定',
  funny: '检定出现可爱小插曲，以轻松表情和稳妥姿势安全收住',
});

function selectedPoolItem(value, pool) {
  if (typeof value === 'string') return pool.find(item => item.id === value);
  if (value && typeof value === 'object' && typeof value.id === 'string') {
    return pool.find(item => item.id === value.id) ?? value;
  }
  return undefined;
}

export function buildPrompt(sport, opts = {}) {
  const ref = typeof opts.ref === 'string' ? opts.ref.trim() : '';
  const card = typeof opts.card === 'string' && opts.card.trim() ? opts.card.trim() : DEFAULT_CARD;
  const anchor = ref
    ? `角色以参考正名『${ref}』为准，由出图执行方解析；人型外观与运动穿搭设定：${card}`
    : card;
  const propsText = Array.isArray(sport.props) ? sport.props.join('、') : sport.props;
  const weather = selectedPoolItem(opts.weather, WEATHER_POOL);
  const gear = selectedPoolItem(opts.gear, GEAR_POOL);
  const outcome = OUTCOME_DETAILS[opts.outcome];
  const location = opts.location && [opts.location.name, opts.location.region, opts.location.scenery].every(value => typeof value === 'string' && value.trim())
    ? `地点与风景：${opts.location.name.trim()}（${opts.location.region.trim()}）— ${opts.location.scenery.trim()}`
    : '';
  const season = opts.season?.active === true && typeof opts.season.name === 'string'
    ? `季节限定氛围：${opts.season.name}，${opts.season.weather ?? ''}${opts.season.festival ? `；${opts.season.festival.name}：${opts.season.festival.scenery}` : ''}`
    : '';
  const sceneDetails = [
    location,
    season,
    weather ? `天气时段：${weather.description}` : '',
    outcome ? `动作检定：${outcome}` : '',
    gear ? `装备与镜头：${gear.description}` : '',
  ].filter(Boolean).join('；');
  const scene = `${sport.scene} ${sport.pose} 道具：${propsText} 光线氛围：${sport.light}${sceneDetails ? `；${sceneDetails}` : ''}`;
  const style = `画风：${typeof opts.style === 'string' && opts.style.trim() ? opts.style.trim() : DEFAULT_STYLE}`;
  const safety = `安全向与负面向：${sport.safety} ${NEGATIVE}`;
  return `角色锚：${anchor}\n\n运动场景：${scene}\n\n${style}\n\n${safety}`;
}

export function pickCaption(sport, used = [], rng = Math.random) {
  const captions = Array.isArray(sport?.captions) ? sport.captions : [];
  if (captions.length === 0) return '';
  const available = captions.filter((caption) => !used.includes(caption));
  const choices = available.length ? available : captions;
  const value = Number(rng());
  const index = Math.min(choices.length - 1, Math.max(0, Math.floor((Number.isFinite(value) ? value : 0) * choices.length)));
  return choices[index];
}
