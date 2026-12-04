import test from 'node:test';
import assert from 'node:assert/strict';
import sports from '../src/data/sports.json' with { type: 'json' };
import { buildPrompt, DEFAULT_ANCHOR, DEFAULT_CARD, DEFAULT_STYLE, GEAR_POOL, WEATHER_POOL, pickCaption } from '../src/prompt.js';

const sport = sports[0];

test('buildPrompt emits four sections in the required order with default humanoid card', () => {
  const prompt = buildPrompt(sport);
  const headings = ['角色锚：', '运动场景：', '画风：', '安全向与负面向：'];
  const positions = headings.map((heading) => prompt.indexOf(heading));
  assert.ok(positions.every((position) => position >= 0));
  assert.deepEqual([...positions].sort((a, b) => a - b), positions);
  assert.equal(DEFAULT_ANCHOR, DEFAULT_CARD);
  assert.ok(prompt.includes(DEFAULT_CARD));
  assert.ok(prompt.includes('人类双手与双腿双脚'));
  assert.ok(prompt.includes('头部两侧仅长有一对蓝白渐变鲸鳍耳替代人耳（无多余耳朵）'));
  assert.ok(prompt.includes('尾巴根部清晰连接在尾椎后腰正中，顺着脊柱与双腿方向自然延伸'));
  assert.ok(prompt.includes('干净清甜的自然微笑'));
  assert.equal(/小虎牙|呆毛|女仆裙|鱼头/u.test(prompt), false);
  assert.equal(prompt.includes('不画人手人脚'), false);
  assert.equal(prompt.includes('不拟人化'), false);
  assert.ok(prompt.includes(sport.scene) && prompt.includes(sport.pose) && prompt.includes(sport.props) && prompt.includes(sport.light));
  assert.ok(prompt.includes(DEFAULT_STYLE));
  assert.ok(prompt.includes(sport.safety));
  assert.ok(prompt.includes('不画多余肢体或畸形手脚') && prompt.includes('不画受伤') && prompt.includes('不画真实品牌 logo') && prompt.includes('不出现文字水印'));
  assert.equal(prompt.includes('negative_prompt'), false);
});

test('reference, custom card and style overrides compose cleanly without fish-body lock', () => {
  const refPrompt = buildPrompt(sport, { ref: '青', style: '水彩风格' });
  assert.ok(refPrompt.includes('角色以参考正名『青』为准，由出图执行方解析'));
  assert.ok(refPrompt.includes(DEFAULT_CARD));
  assert.equal(refPrompt.includes('必须保持鱼形'), false);
  assert.ok(refPrompt.includes('水彩风格'));
  assert.equal(refPrompt.includes(DEFAULT_STYLE), false);

  const customCardPrompt = buildPrompt(sport, { ref: '青', card: '自定义短发运动少女角色卡' });
  assert.ok(customCardPrompt.includes('自定义短发运动少女角色卡'));
  assert.equal(customCardPrompt.includes(DEFAULT_CARD), false);

  const blankRefPrompt = buildPrompt(sport, { ref: '  ', card: '   ' });
  assert.ok(blankRefPrompt.includes(DEFAULT_CARD));
});

test('sports with challenging poses use clean smiles and inherit the corrected character anchors', () => {
  for (const id of ['bungee', 'paragliding']) {
    const item = sports.find((candidate) => candidate.id === id);
    const prompt = buildPrompt(item);
    assert.ok(prompt.includes('干净清甜的自然微笑'));
    assert.equal(/小虎牙|呆毛|女仆裙|鱼头/u.test(prompt), false);
    assert.ok(prompt.includes('头部两侧仅长有一对蓝白渐变鲸鳍耳替代人耳（无多余耳朵）'));
    assert.ok(prompt.includes('尾巴根部清晰连接在尾椎后腰正中，顺着脊柱与双腿方向自然延伸'));
  }
});

test('pickCaption avoids used captions, then resets when exhausted', () => {
  const first = pickCaption(sport, [], () => 0);
  const second = pickCaption(sport, [first], () => 0);
  assert.notEqual(second, first);
  const reset = pickCaption(sport, sport.captions, () => 0);
  assert.equal(reset, sport.captions[0]);
});

test('dynamic weather, outcome, and gear blend into the scene without weakening safety', () => {
  const prompt = buildPrompt(sport, { weather: WEATHER_POOL[0], outcome: 'funny', gear: GEAR_POOL[1] });
  assert.ok(prompt.includes(WEATHER_POOL[0].description));
  assert.match(prompt, /可爱小插曲/u);
  assert.ok(prompt.includes(GEAR_POOL[1].description));
  assert.match(prompt, /不画受伤、血腥、坠落惨状/u);
});

test('selected location and seasonal atmosphere are included in the scene prompt', () => {
  const location = { id: 'cenote-yucatan', name: '墨西哥尤卡坦天然井 Cenote', region: '墨西哥', scenery: '天光落入清澈碧蓝的天然井，藤蔓沿石壁轻轻垂下。' };
  const season = { active: true, name: '碧海逐浪季', weather: '清凉海风与粼粼日光', festival: null };
  const prompt = buildPrompt(sport, { location, season });
  assert.ok(prompt.includes(`地点与风景：${location.name}（${location.region}）— ${location.scenery}`));
  assert.ok(prompt.includes('碧海逐浪季'));
});
