// 第五轮（docs/10）：金句开场、MD3 按钮与单选清单、多维度小测、开场变色与类别图示、首页甜饮甜食、
// 随机每日卡、计时页前几轮段落、日历周一开头、删除范围
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const store = require('../miniprogram/utils/store');
const { at } = require('./helpers');

store.useBackend(store.memoryBackend());
const R = require('../miniprogram/utils/records');
const A = require('../miniprogram/data/assessment');
const C = require('../miniprogram/data/cards');
const CL = require('../miniprogram/utils/collection');
const TH = require('../miniprogram/utils/theme');
const WK = require('../miniprogram/utils/week');
const T = require('../miniprogram/utils/time');

const MP = path.join(__dirname, '..', 'miniprogram');
const read = (rel) => fs.readFileSync(path.join(MP, rel), 'utf8');
const strip = (t) => t.replace(/<!--[\s\S]*?-->/g, '').replace(/\/\/[^\n]*/g, '');
const OOBE = read('pages/oobe/oobe.wxml');

function screen(node) {
  const m = OOBE.match(new RegExp("<view wx:if=\"\\{\\{node === '" + node + "'[\\s\\S]*?(?=\\n  <!-- |\\n</view>\\s*$)"));
  assert.ok(m, '找不到 ' + node);
  return m[0];
}

// ---------- 颜色工具（WCAG 2.x 相对亮度、CIELAB ΔE76） ----------
function rgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => v / 255);
}
function lin(c) {
  return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}
function luminance(hex) {
  const [r, g, b] = rgb(hex).map(lin);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function contrast(a, b) {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}
function lab(hex) {
  const [r, g, b] = rgb(hex).map(lin);
  const X = (0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047;
  const Y = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  const Z = (0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883;
  const f = (t) => (t > 216 / 24389 ? Math.cbrt(t) : (24389 / 27 * t + 16) / 116);
  return [116 * f(Y) - 16, 500 * (f(X) - f(Y)), 200 * (f(Y) - f(Z))];
}
function deltaE(a, b) {
  const p = lab(a);
  const q = lab(b);
  return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
}
function themeVars(cls) {
  const css = read('styles/themes.wxss');
  const m = css.match(new RegExp('\\.' + cls + ' \\{([\\s\\S]*?)\\}'));
  assert.ok(m, '找不到 .' + cls);
  const out = {};
  m[1].replace(/--md-sys-color-([a-z-]+): (#[0-9a-f]{6});/g, (_, k, v) => { out[k] = v; });
  return out;
}

// ---------- 开场 ----------
test('开场的标题来自抽到的版本（第七轮：A 是金句、B 是尼安德特人的案例）；N0 只有一个标题；考古的事实也在卡册（H1，附出处）', () => {
  const n0 = screen('N0');
  assert.ok(n0.indexOf('<view class="t-display-small"><text wx:for="{{opening.lines}}"') >= 0);
  assert.equal((n0.match(/t-display-|t-headline-/g) || []).length, 1, 'N0 只有一个标题');
  assert.ok(C.CARDS.H1.title.indexOf('5.9 万年前') >= 0 && C.CARDS.H1.sources.indexOf('ZUBOVA26') >= 0, '考古的事实在卡册并附出处');
});

test('开场正文没有健康事实（第六轮的两个版本都是打招呼）；结果页末句在白名单；「不是诊断」只说一次', () => {
  assert.ok(screen('N0').indexOf('{{opening.body}}') >= 0, '正文来自 data/opening.js');
  const r = screen('N4R');
  assert.ok(r.indexOf('口腔疾病早期大多没有明显症状，建议每年至少做 1～2 次口腔检查') >= 0, 'NHC26-8');
  assert.equal((strip(OOBE).match(/不是诊断/g) || []).length, 1, '「不是诊断」只说一次');
});

test('开场底部按钮：MD3 中号（56dp 高、左右 24dp）；灰色阶段用 filled（第六轮 Q19），之后推进用 tonal；避开底部安全区', () => {
  const buttons = OOBE.match(/<button [^>]*>/g) || [];
  assert.ok(buttons.length >= 10);
  buttons.forEach((b) => assert.ok(/btn-m\b/.test(b) || /btn-text\b/.test(b), '按钮不是 MD3 中号或文字按钮：' + b));
  assert.ok(/button\.btn\.btn-m \{ height: 56px; padding: 0 24px;/.test(read('app.wxss')), 'M 尺寸 56dp');
  assert.ok(/\.actions \{[^}]*env\(safe-area-inset-bottom\)/.test(read('pages/oobe/oobe.wxss')), '按钮区要加上底部安全区');
  assert.ok(OOBE.indexOf('<top-app-bar') >= 0, '顶部留出胶囊按钮的高度（components/top-app-bar）');
  ['N0', 'N1', 'N1K', 'N2'].forEach((n) => assert.ok(/btn btn-filled btn-m/.test(screen(n)) && !/btn btn-tonal btn-m/.test(screen(n)), n + ' 还是灰色阶段，主要按钮用 filled'));
  assert.ok(screen('N3').indexOf("{{themeClass === 'tk-oobe-gray' ? 'btn-filled' : 'btn-tonal'}}") >= 0, 'N3 还没有计分答案时用 filled，有颜色了用 tonal');
  assert.ok(/btn btn-tonal btn-m/.test(screen('N4R')), 'N4R 推进用 tonal');
});

test('答案用 MD3 单选清单（radio）；「不想回答」是最后一个选项；题目后面不加说明；第七轮：不预先选好，选了才出现「下一步」', () => {
  const n3 = screen('N3');
  assert.ok(n3.indexOf('md-radio') >= 0 && n3.indexOf('md-cb') < 0, '单选用 radio，不用复选框');
  assert.ok(/aria-role="radiogroup"/.test(n3));
  assert.equal((n3.match(/不想回答/g) || []).length, 2, '一般题和作息题各有一个「不想回答」选项');
  assert.ok(n3.indexOf('为什么') < 0 && n3.indexOf('question.hint') < 0 && n3.indexOf('awareness') < 0, '题目后面不加说明');
  assert.ok(n3.indexOf('{{question.text}}') >= 0);
  assert.ok(n3.indexOf('<button wx:if="{{isTimes || selected !== -1}}"') >= 0 && n3.indexOf('btn-off') < 0, '选了答案才出现「下一步」，不先放停用的按钮');
  const js = read('pages/oobe/oobe.js');
  const qd = js.slice(js.indexOf('questionData(i) {'), js.indexOf('colorFor(node) {'));
  assert.ok(qd.indexOf('selected: -1') >= 0 && qd.indexOf('this.answers[') < 0, '不预先选好（调整牙齿卫生状况也一样）');
});

test('小测多维度：糖分（量、次数、时长）、睡前、刷牙、牙缝、含氟、熬夜、作息、年龄段；题目集中在 data/assessment.js', () => {
  const ids = A.QUESTIONS.map((q) => q.id).concat([A.LATE.id, A.TIMES.id, A.AGE.id]);
  assert.deepEqual(A.FLOW.slice().sort(), ids.slice().sort(), 'FLOW 涵盖所有题目');
  assert.equal(A.FLOW.length, 10, '题数（待确认）');
  const cats = A.QUESTIONS.map((q) => q.cat);
  ['sugar', 'night', 'clean'].forEach((c) => assert.ok(cats.indexOf(c) >= 0, c));
  assert.ok(A.byId('S1').text.indexOf('杯') >= 0, '量：杯');
  assert.ok(/喝完/.test(A.byId('S2').text), '时长：怎么喝完');
  assert.ok(A.byId('S3').text.indexOf('几次') >= 0, '次数');
  assert.ok(A.byId('C2').options.some((o) => o.label.indexOf('牙线') >= 0), '牙缝');
  assert.deepEqual(A.PRIORITY.slice().sort(), A.QUESTIONS.map((q) => q.id).sort(), '每道计分题都在建议顺序里');
  Object.keys(A.CATEGORIES).forEach((k) => assert.ok(A.CATEGORIES[k].icon, k));
  A.FLOW.forEach((id) => assert.ok(A.CATEGORIES[A.byId(id).cat], id + ' 的类别没有图示'));
});

test('用生活里的单位，不问克数，界面不出现「游离糖」；选项没有对错的语气', () => {
  const all = A.QUESTIONS.concat([A.LATE, A.TIMES, A.AGE]);
  all.forEach((q) => {
    const t = q.text + (q.options || []).map((o) => o.label).join('');
    ['克', '游离糖', '添加糖', '精制糖'].forEach((w) => assert.ok(t.indexOf(w) < 0, q.id + ' 出现「' + w + '」'));
    ['不好', '太差', '糟糕', '应该', '不健康', '危险'].forEach((w) => assert.ok(t.indexOf(w) < 0, q.id + ' 选项有评判语气：' + w));
  });
  A.QUESTIONS.forEach((q) => assert.deepEqual(q.options.map((o) => o.score), [0, 1, 2], q.id));
});

test('等级：没有答案是中性灰；「不想回答」不计分、颜色不变；门槛 <0.25 良好、≤0.5 值得留意、其余需要多照顾（暂定）', () => {
  assert.equal(A.stateOf({}), 'gray');
  assert.equal(A.stateOf({ S1: 'none', N1: -2 }), 'gray', '「不想回答」颜色不变');
  assert.equal(A.levelOf({ S1: 0 }), 'good');
  assert.equal(A.levelOf({ S1: 0, S3: 1 }), 'watch', '1 ÷ 4 = 0.25');
  assert.equal(A.levelOf({ S1: 1 }), 'watch');
  assert.equal(A.levelOf({ S1: 2, S3: 1 }), 'risk');
  assert.equal(A.levelOf({ S1: 0, S2: 2 }), 'good', '几乎不喝甜饮，就不问怎么喝（S2 不算）');
  assert.equal(A.levelOf({ R1: 3, Y1: 0 }), null, '熬夜和年龄段不计分');
});

test('熬夜不计分，只在建议的最后多一条；年龄段只用来调整「你知道吗」的顺序', () => {
  const r = A.evaluate({ S1: 0, R1: 2 });
  assert.equal(r.level, 'good');
  assert.deepEqual(r.tips.map((t) => t.id), ['R1']);
  assert.equal(r.step, A.LATE.tip);
  assert.equal(A.evaluate({ S1: 0, R1: 0 }).step, A.KEEP_GOING);
  assert.equal(A.over35({ Y1: 3 }), true);
  assert.equal(A.over35({ Y1: 2 }), false);
  assert.equal(A.over35({ Y1: 'none' }), false);
  assert.ok(strip(OOBE).indexOf('35 岁') < 0, '界面上不贴年龄标签');
});

test('结果页不写等级：没有等级文字、分数，也没有勾、叉、警告图示；「其他建议」不重复第一条', () => {
  const r = strip(screen('N4R'));
  ['良好', '值得警惕', '值得留意', '有威胁', '需要多照顾', '等级', '分数', '得分'].forEach((w) => assert.ok(r.indexOf(w) < 0, '结果页出现「' + w + '」'));
  const icons = Object.keys(A.RESULT_ICONS).map((k) => A.RESULT_ICONS[k]);
  icons.forEach((i) => assert.ok(!/check|close|cancel|warning|error|priority/.test(i), i));
  assert.ok(read('pages/oobe/oobe.js').indexOf('r.tips.slice(1)') >= 0);
  assert.ok(r.indexOf('看看其他建议') >= 0 && r.indexOf('看看全部建议') < 0);
});

// ---------- 类别图示与颜色 ----------
test('类别图示：Material Symbols（自行托管）、Cookie4Sided 底图、逆时针 15 度；第六轮照 SampleLayout01 放大、半透明、在内容后面', () => {
  const sym = read('styles/symbols.wxss');
  const names = Object.keys(A.CATEGORIES).map((k) => A.CATEGORIES[k].icon)
    .concat(Object.keys(A.RESULT_ICONS).map((k) => A.RESULT_ICONS[k]));
  names.forEach((n) => assert.ok(sym.indexOf('.ms-' + n + ' ') >= 0 || sym.indexOf('.ms-' + n + '{') >= 0 || sym.indexOf('.ms-' + n + ',') >= 0, '缺图示 ' + n));
  assert.ok(sym.indexOf('.shape-cookie4') >= 0, 'Cookie4Sided 底图');
  assert.ok(!/googleapis|gstatic|url\(\s*['"]?https?:|@import/.test(sym), '不从外部服务器载入图示（只有内嵌的 data URI）');
  const css = read('pages/oobe/oobe.wxss');
  const cat = css.match(/\.cat \{[^}]*\}/)[0];
  ['position: fixed', 'rotate(-15deg)', 'opacity: 0.4', 'pointer-events: none', 'z-index: 0', 'width: 320px'].forEach((w) => assert.ok(cat.indexOf(w) >= 0, '.cat 少了 ' + w));
  assert.ok(/\.screen \{ position: relative; z-index: 1; \}/.test(css), '题目、选项、按钮都在图示上面');
  assert.ok(/<view wx:if="\{\{catIcon\}\}" class="cat cat-k\{\{catKey\}\}" aria-hidden="true">/.test(OOBE), '图示在页面这一层，对读屏隐藏');
  assert.equal((OOBE.match(/class="cat /g) || []).length, 1, '只有一个图示');
});

test('开场四种状态色：SchemeFidelity；黄绿、茶棕和首页同一个种子色；三种状态分得出来，文字对比 ≥ 4.5:1', () => {
  const gen = fs.readFileSync(path.join(__dirname, '..', 'tools', 'gen-themes.mjs'), 'utf8');
  assert.ok(gen.indexOf('new SchemeFidelity(') >= 0);
  const seed = (id) => (gen.match(new RegExp("id: '" + id + "'[^}]*hex: '(#[0-9A-F]{6})'")) || [])[1];
  assert.equal(seed('good'), seed('s2'), '黄绿＝首页两轮的种子色');
  assert.equal(seed('risk'), seed('s0'), '茶棕＝首页初始的种子色');
  const v = {};
  ['gray', 'good', 'watch', 'risk'].forEach((s) => { v[s] = themeVars('tk-oobe-' + s); });
  Object.keys(v).forEach((s) => {
    const c = v[s];
    assert.ok(contrast(c['on-surface'], c.surface) >= 4.5, s + ' 正文');
    assert.ok(contrast(c['on-primary-container'], c['primary-container']) >= 4.5, s + ' 图示与底图');
    assert.ok(contrast(c['on-secondary-container'], c['secondary-container']) >= 4.5, s + ' 选中的选项');
    assert.ok(contrast(c['on-primary'], c.primary) >= 4.5, s + ' 实心按钮');
    assert.ok(contrast(c.primary, c.surface) >= 3, s + ' 进度条、单选圆点（非文字 3:1）');
  });
  [['good', 'watch'], ['watch', 'risk'], ['good', 'risk'], ['gray', 'good']].forEach(([a, b]) => {
    assert.ok(deltaE(v[a]['primary-container'], v[b]['primary-container']) > 20, a + ' 和 ' + b + ' 的底图色太像');
  });
});

// ---------- 首页：甜饮和甜食 ----------
test('甜饮和甜食：第一次记之前说明一次为什么（第六轮，不再另外要同意）；点一下记一笔；一天的起点和刷牙一样', () => {
  store.clearAll();
  R.saveProfile({ startKey: '2026-12-01', wake: '07:30', bed: '23:30', deck: 2 });
  assert.equal(R.sugarIntroSeen(), false);
  R.markSugarIntro(at(2026, 12, 4, 15, 0));
  assert.equal(R.sugarIntroSeen(), true);
  store.clearAll();
  store.set('sugarConsent', 1); // 第五轮单独同意过的人，也算看过说明
  assert.equal(R.sugarIntroSeen(), true);
  store.clearAll();
  R.saveProfile({ startKey: '2026-12-01', wake: '07:30', bed: '23:30', deck: 2 });
  R.addSugar('drink', at(2026, 12, 4, 15, 0));
  R.addSugar('sweet', at(2026, 12, 4, 16, 0));
  R.addSugar('drink', at(2026, 12, 5, 4, 0)); // 凌晨 4 点还算 12/4（一天从 05:30 开始）
  assert.deepEqual(R.sugarCounts('2026-12-04'), { drink: 2, sweet: 1 });
  assert.deepEqual(R.sugarCounts('2026-12-05'), { drink: 0, sweet: 0 });
});

test('睡前刷完牙后才记的甜饮／甜食＝「刷完牙又吃了」：不用再答一次；撤销会还原；不改主题色和水波', () => {
  store.clearAll();
  R.saveProfile({ startKey: '2026-12-01', wake: '07:30', bed: '23:30', deck: 2 });
  const key = '2026-12-04';
  R.addBrush(at(2026, 12, 4, 7, 45), 125);
  R.addBrush(at(2026, 12, 4, 22, 40), 125);
  assert.ok(R.statusOf(key).bedtime);
  R.answerWater(key, true, at(2026, 12, 4, 22, 43));
  const themeBefore = TH.stateOf(R.statusOf(key));
  const weekBefore = WK.level(key, '2026-12-01');
  const e = R.addSugar('sweet', at(2026, 12, 4, 23, 5));
  assert.equal(R.nights()[key].intake, 'other', '自动记成刷完又吃了');
  assert.equal(R.needsWater(key), false, '不会再问一次「只喝白开水吗」');
  assert.equal(TH.stateOf(R.statusOf(key)), themeBefore, '主题色不变');
  assert.equal(WK.level(key, '2026-12-01'), weekBefore, '水波不变');
  assert.equal(R.removeSugar(e), true);
  assert.equal(R.nights()[key].intake, 'water_only', '撤销后还原');
  assert.deepEqual(R.sugarCounts(key), { drink: 0, sweet: 0 });
  // 睡前刷牙之前记的，不算进「刷完牙又吃了」
  store.clearAll();
  R.saveProfile({ startKey: '2026-12-01', wake: '07:30', bed: '23:30', deck: 2 });
  R.addSugar('drink', at(2026, 12, 4, 20, 0));
  assert.equal(R.nights()[key], undefined);
});

test('首页的饮食卡：中性的计数，不用勾、叉、警告色；不加提醒；第一次记的说明讲「为什么」，同意过的人不再看到存放说明', () => {
  const home = read('pages/home/home.wxml');
  const diet = home.match(/<view class="card card-outlined diet">[\s\S]*?\n {4}<\/view>/)[0];
  ['ms-check', 'ms-close', 'ms-warning', 'ms-error', 'c-error', 'error'].forEach((w) => assert.ok(diet.indexOf(w) < 0, diet));
  const js = read('pages/home/home.js');
  assert.equal((js.match(/subscribe\(/g) || []).length, 1, '只有原本的「提醒次数用完」');
  assert.ok(js.indexOf("'今天：甜饮 ' + sc.drink + ' 杯，甜食 ' + sc.sweet + ' 次'") >= 0);
  assert.ok(home.indexOf('同意并记下') < 0, '不再第二次要同意（开场 N2 已经同意）');
  assert.ok(home.indexOf('为什么要记甜的？') >= 0 && home.indexOf('记下这一笔') >= 0);
  assert.ok(/<view wx:if="\{\{introConsent\}\}"/.test(home), '存放说明只给开场没同意过的人');
  assert.ok(read('pages/oobe/oobe.wxml').indexOf('答案和之后记下的甜饮、甜食，只存在这台手机的微信里，不会上传') >= 0, 'N2 的同意涵盖甜饮甜食记录');
});

test('每日卡随机：同一天固定；只从还没收进卡册的卡里抽；第六轮起 H1 也在里面（开始时不再直接收进卡册）', () => {
  store.clearAll();
  R.ensureStart(at(2026, 12, 1, 8, 0));
  assert.equal(store.get('randomSince', ''), '2026-12-01');
  const first = CL.cardFor(at(2026, 12, 1, 9, 0)).id;
  assert.equal(CL.cardFor(at(2026, 12, 1, 22, 0)).id, first, '同一天是同一张');
  assert.equal(CL.collected(at(2026, 12, 1, 9, 0)).H1, undefined, '新开始的人，H1 要抽到并完成三轮才收进来');
  const seen = [];
  for (let d = 0; d < C.ORDER.length; d++) {
    const key = T.addDays('2026-12-01', d);
    const [y, m, dd] = key.split('-').map(Number);
    const id = CL.cardFor(at(y, m, dd, 9, 0)).id;
    assert.ok(seen.indexOf(id) < 0, key + ' 抽到已经收进卡册的 ' + id);
    seen.push(id);
    R.addBrush(at(y, m, dd, 7, 45), 125);
    R.addBrush(at(y, m, dd, 12, 40), 125);
    R.addBrush(at(y, m, dd, 22, 40), 125);
  }
  assert.ok(seen.indexOf('H1') >= 0, 'H1 有抽到');
  const got = CL.collected(at(2026, 12, 17, 9, 0));
  assert.equal(Object.keys(got).length, C.ORDER.length, '16 天三轮都完成：收齐 16 张');
  assert.ok(C.ORDER.indexOf(CL.cardFor(at(2026, 12, 17, 9, 0)).id) >= 0, '收齐后进入复习');
});

test('开场里的第一次刷牙：计时页先定下开始那天，还没开始时抽的卡不存', () => {
  store.clearAll();
  CL.cardFor(at(2026, 12, 1, 7, 40));
  assert.equal(store.get('cardPlan', null), null, '还没开始时抽的卡不存');
  const js = read('pages/brush/brush.js');
  const onLoad = js.slice(js.indexOf('onLoad(query)'), js.indexOf('onReady()'));
  assert.ok(onLoad.indexOf('R.ensureStart(now)') >= 0 && onLoad.indexOf('R.ensureStart(now)') < onLoad.indexOf('this.unlockFor('), '计时页一打开就定下开始那天');
});

test('没完成的卡之后还可能再抽到；35 岁以上先抽照顾牙缝和定期检查的卡（T3、D1）', () => {
  store.clearAll();
  R.ensureStart(at(2026, 12, 1, 8, 0));
  store.set('assessment', { answers: { Y1: 3 }, at: 1 });
  const a = CL.cardFor(at(2026, 12, 1, 9, 0)).id;
  assert.ok(CL.GUM_FIRST.indexOf(a) >= 0, a);
  const b = CL.cardFor(at(2026, 12, 2, 9, 0)).id;
  assert.ok(CL.GUM_FIRST.indexOf(b) >= 0, '第 1 天没完成，T3／D1 都还在池子里：' + b);
});

test('已经开始的人：第五轮第一次打开的下一天才随机，今天看到一半的卡不会突然换掉', () => {
  store.clearAll();
  R.saveProfile({ startKey: '2026-11-20', deck: 2 });
  R.migrate(at(2026, 12, 4, 9, 0));
  assert.equal(store.get('randomSince', ''), '2026-12-05');
  const i = T.diffDays('2026-11-20', '2026-12-04');
  assert.equal(CL.cardFor(at(2026, 12, 4, 9, 0)).id, C.forDay(i, 2).id, '今天照原来的轮换');
  R.migrate(at(2026, 12, 6, 9, 0));
  assert.equal(store.get('randomSince', ''), '2026-12-05', '只设一次');
});

test('计时页：前几轮已解锁的段落直接显示；提前结束时已经浮现的留着，但不算解锁', () => {
  let page = null;
  global.Page = (cfg) => { page = cfg; };
  require('../miniprogram/pages/brush/brush.js');
  assert.ok(page && typeof page.keepRevealed === 'function');
  const d = { question: 'q', prevText: '', chars: ['a', 'b', 'c'], tipChars: ['x', 'y'] };
  assert.deepEqual(page.keepRevealed(d, 2).chars, ['a', 'b']);
  assert.deepEqual(page.keepRevealed(d, 2).tipChars, []);
  assert.deepEqual(page.keepRevealed(d, 4).tipChars, ['x']);
  assert.equal(page.keepRevealed(d, 0), null, '什么都还没浮现，就不显示');
  assert.equal(page.keepRevealed(Object.assign({}, d, { prevText: '前一段' }), 0).prevText, '前一段');
  // 早上完成一轮后，午间那一轮：第一段是前几轮的，第二段是这一轮的
  store.clearAll();
  R.saveProfile({ startKey: '2026-12-04', wake: '07:30', bed: '23:30', deck: 2 });
  store.set('randomSince', '2026-12-04');
  R.addBrush(at(2026, 12, 4, 7, 45), 125);
  const card = CL.cardFor(at(2026, 12, 4, 12, 30));
  const u = page.unlockFor(at(2026, 12, 4, 12, 30), 'midday');
  assert.equal(u.prevText, card.parts[0]);
  assert.equal(u.chars.join(''), card.parts.slice(1, 2).join(''));
  const wxml = read('pages/brush/brush.wxml');
  assert.ok(wxml.indexOf('<text wx:if="{{dyk.prevText}}">{{dyk.prevText}}</text>') >= 0);
  delete global.Page;
});

test('日历一周从周一开始（和水波的一周一致）', () => {
  const js = read('pages/calendar/calendar.js');
  assert.ok(js.indexOf("weekdays: ['一', '二', '三', '四', '五', '六', '日']") >= 0);
  assert.ok(js.indexOf('(new Date(this.y, this.m, 1).getDay() + 6) % 7') >= 0);
});

// ---------- 资料与删除 ----------
test('「初始化并删除所有数据」包含这一轮新加的资料；调整牙齿卫生状况不清除打卡记录', () => {
  store.clearAll();
  ['sugar', 'sugarConsent', 'assessment', 'cardPlan', 'randomSince', 'days', 'nights', 'profile'].forEach((k) => store.set(k, { x: 1 }));
  store.clearAll();
  ['sugar', 'sugarConsent', 'assessment', 'cardPlan', 'randomSince', 'days', 'nights', 'profile'].forEach((k) => assert.equal(store.get(k, null), null, k));
  const me = read('pages/me/me.wxml');
  assert.ok(/content="会删除这台手机上的打卡记录、每晚记录、甜饮甜食记录、护牙小测答案、/.test(me));
  assert.ok(me.indexOf('打卡记录、每晚记录、甜饮甜食记录和问卷答案只存在这台手机的微信里') >= 0);
  const oobe = read('pages/oobe/oobe.js');
  assert.ok(oobe.indexOf("(mode === 'adjust' ? 'N3'") >= 0, '调整从新的小测第一题开始');
  assert.ok(oobe.indexOf('clearAll') < 0, '调整不清除记录');
});

test('白名单的每一条都写在交付文件（docs/10 §2 或之后几轮的文件）', () => {
  const dir = path.join(__dirname, '..', '..', 'docs');
  const docs = fs.readdirSync(dir).filter((n) => /^1\d-.*\.md$/.test(n)).map((n) => fs.readFileSync(path.join(dir, n), 'utf8')).join('\n');
  assert.ok(docs.length > 0, '还没有 docs/10');
  Object.keys(A.BASIS).forEach((k) => assert.ok(docs.indexOf('`' + k + '`') >= 0, '交付文件没有 ' + k));
});
