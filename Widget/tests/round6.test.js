// 第六轮（docs/11）：开场两个版本、灰色阶段、类别图示放大半透明、结果图示换掉、H1 随机、
// 首页复选框不能提前确认（睡前可提早去计时）、导航栏指示条不再反复重播、甜的说明代替第二次同意、
// 睡前进食的文案、日历的甜饮甜食建议、牙齿星球动画
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const store = require('../miniprogram/utils/store');
const { at } = require('./helpers');

store.useBackend(store.memoryBackend());
const R = require('../miniprogram/utils/records');
const A = require('../miniprogram/data/assessment');
const OP = require('../miniprogram/data/opening');
const P = require('../miniprogram/utils/planet');
const PF = require('../miniprogram/vendor/perfect-freehand');

const MP = path.join(__dirname, '..', 'miniprogram');
const read = (rel) => fs.readFileSync(path.join(MP, rel), 'utf8');
const strip = (t) => t.replace(/<!--[\s\S]*?-->/g, '').replace(/\/\/[^\n]*/g, '');

// ---------- 开场 ----------
test('开场两个版本随机出现（第七轮：A＝金句、B＝尼安德特人的历史案例），标题、正文、插图都跟着版本；不提掉牙，不下指令，不用感叹号', () => {
  assert.equal(OP.OPENINGS.length, 2);
  const sym = read('styles/symbols.wxss');
  OP.OPENINGS.forEach((o) => {
    ['掉牙', '蛀牙', '疼', '必须', '一定要', '！', '!', '从今天起', '只要'].forEach((w) => assert.ok((o.title + o.body).indexOf(w) < 0, o.id + ' 出现「' + w + '」'));
    if (o.icon) assert.ok(sym.indexOf('.ms-' + o.icon + ' ') >= 0 || sym.indexOf('.ms-' + o.icon + ',') >= 0 || sym.indexOf('.ms-' + o.icon + '{') >= 0, '缺插图 ' + o.icon);
    else assert.ok(fs.existsSync(path.join(MP, o.art.replace(/^\//, ''))), '缺插图 ' + o.art);
  });
  assert.equal(OP.byId('b').art, '/assets/hook.png', 'B 版用第一轮的线稿（最早期的那个图示）');
  assert.equal(OP.byId('a').title, '你可能是盘子，但牙齿不是……', '金句照第七轮的改法：去掉「啊」');
  assert.equal(OP.byId('a').icon, 'dentistry-fill1');
  assert.ok(OP.byId('b').title.indexOf('5.9 万年前') >= 0 && OP.byId('b').body.indexOf('尼安德特人') >= 0, 'B 是尼安德特人的历史案例');
  assert.notEqual(OP.OPENINGS[0].icon || OP.OPENINGS[0].art, OP.OPENINGS[1].icon || OP.OPENINGS[1].art, '插图随版本不同');
  assert.equal(OP.pick(0).id, 'a');
  assert.equal(OP.pick(0.99).id, 'b');
  const js = read('pages/oobe/oobe.js');
  assert.ok(js.indexOf('opening = OP.pick();') >= 0 && js.indexOf("O.save(Object.assign(st, { opening: opening.id }))") >= 0, '抽到的版本存在开场进度里');
  const n0 = read('pages/oobe/oobe.wxml');
  assert.ok(n0.indexOf('<text wx:for="{{opening.lines}}" wx:key="index" class="title-line">{{item}}</text>') >= 0 && n0.indexOf('{{opening.body}}') >= 0);
  assert.ok(read('pages/oobe/oobe.js').indexOf("opening.title.replace('，', '，\\n').split('\\n')") >= 0, '标题在逗号后换行，「牙齿」不会被拆开');
  assert.ok(n0.indexOf('ms-{{opening.icon}} hero-icon') >= 0);
  assert.ok(n0.indexOf('没关系，先记住这 3 件事') >= 0 && n0.indexOf('就够了') < 0, 'N1K 不再说「就够了」');
});

test('开场到同意（N0～N2）一律是中性灰，不照存着的旧答案上色', () => {
  const js = read('pages/oobe/oobe.js');
  assert.ok(js.indexOf("const GRAY_NODES = ['N0', 'N1', 'N1K', 'N2'];") >= 0);
  assert.ok(js.indexOf("if (GRAY_NODES.indexOf(node) >= 0) return { themeClass: 'tk-oobe-gray' };") >= 0);
});

test('良好的结果图示换成开花的植物（local_florist）；三个阶段：幼苗 → 盆栽 → 开花；不用 nature', () => {
  assert.deepEqual(A.RESULT_ICONS, { risk: 'psychiatry-fill', watch: 'potted_plant-fill', good: 'local_florist-fill' });
  assert.ok(read('styles/symbols.wxss').indexOf('.ms-nature-fill') < 0, '不再打包 nature');
});

// ---------- 首页 ----------
test('复选框不能提前确认：还没到时段的停用；睡前那张例外，点它直接去计时（提早睡）', () => {
  const js = read('pages/home/home.js');
  assert.ok(js.indexOf("if (id === 'bedtime' && state === 'off' && !act && !waitFirst && S.windowStarted('bedtime', now + EARLY_BEDTIME_MIN * 60000, p)) act = 'early';") >= 0);
  assert.ok(js.indexOf('const EARLY_BEDTIME_MIN = 180;') >= 0, '睡前时段开始前 3 小时内才能提早');
  const S = require('../miniprogram/utils/stages');
  const p = { wake: '07:30', bed: '23:30' };
  require('../miniprogram/utils/time').setWake('07:30');
  assert.equal(S.windowStarted('bedtime', at(2026, 12, 4, 12, 30) + 180 * 60000, p), false, '中午还不能提早（看起来不像可以先勾）');
  assert.equal(S.windowStarted('bedtime', at(2026, 12, 4, 15, 30) + 180 * 60000, p), true, '15:00 以后可以提早');
  assert.ok(js.indexOf("wx.navigateTo({ url: '/pages/brush/brush?from=home&stage=bedtime' });") >= 0);
  assert.ok(js.indexOf('disabled: state === \'off\' && !act,') >= 0, '其他还没到时段的仍是停用');
});

test('提早睡：从睡前那张卡进计时，下午刷满两分钟也算睡前刷牙；之后照常问只喝白开水', () => {
  let page = null;
  global.Page = (cfg) => { page = cfg; };
  delete require.cache[require.resolve('../miniprogram/pages/brush/brush.js')];
  require('../miniprogram/pages/brush/brush.js');
  store.clearAll();
  R.saveProfile({ startKey: '2026-12-04', wake: '07:30', bed: '23:30', deck: 2 });
  const ctx = { forcedStage: 'bedtime' };
  assert.equal(page.currentStage.call(ctx, at(2026, 12, 4, 16, 30)), 'bedtime', '16:30 还没到睡前的时段，也算睡前');
  assert.equal(page.currentStage.call({ forcedStage: '' }, at(2026, 12, 4, 16, 30)), 'midday', '一般进来还是照时段');
  const r = R.addBrush(at(2026, 12, 4, 16, 32), 125, { stage: 'bedtime' });
  assert.equal(r.stage, 'bedtime');
  assert.equal(R.statusOf('2026-12-04').bedtime, true);
  assert.equal(R.needsWater('2026-12-04'), true, '刷完照常问「只喝白开水」');
  assert.equal(page.currentStage.call(ctx, at(2026, 12, 4, 16, 40)), 'midday', '睡前已经刷过，就不再强制');
  delete global.Page;
});

test('导航栏的指示条只在切到这一页时重播；首页刷新（记甜饮、关面板）不再重播', () => {
  const ui = require('../miniprogram/utils/ui');
  const tb = { data: { bump: 0 }, setData(p) { Object.assign(this.data, p); } };
  const page = { data: { themeClass: 'tk-theme-s0' }, getTabBar: () => tb };
  ui.syncTabBar(page, 0);
  ui.syncTabBar(page, 0);
  assert.equal(tb.data.bump, 0, '刷新不换 bump');
  ui.syncTabBar(page, 0, true);
  assert.equal(tb.data.bump, 1, '切到这一页才换');
  const home = read('pages/home/home.js');
  assert.ok(home.indexOf('this.refresh(true);') >= 0 && home.indexOf('ui.syncTabBar(this, 0, enter === true);') >= 0);
  assert.ok(read('pages/calendar/calendar.js').indexOf('ui.syncTabBar(this, 1, true);') >= 0);
  assert.ok(read('pages/me/me.js').indexOf('ui.syncTabBar(this, 2, true);') >= 0);
});

test('第一次记甜的：说明为什么（白名单 NHC26-3a，措辞照原文），不再第二次要同意；睡前刷完牙后记的，提示照白名单说清楚（第七轮）', () => {
  assert.ok(read('pages/home/home.js').indexOf("e.prevNight !== undefined ? '记下了。吃完先漱口，睡前再刷一次牙'") >= 0);
  assert.ok(A.BASIS['NHC26-3a'] && A.BASIS['NHC26-3a'].text.indexOf('会引发龋病或产生牙齿敏感') >= 0);
  const home = strip(read('pages/home/home.wxml'));
  assert.ok(home.indexOf('经常吃太多高糖的东西、喝太多碳酸饮料，会引起蛀牙或牙齿敏感。') >= 0);
  assert.ok(home.indexOf('同意并记下') < 0);
});

test('睡前刷完牙后还要吃：不再说「没关系」；照白名单说清楚——最好不再吃，要吃就先漱口、睡前再刷一次', () => {
  const sheet = strip(read('components/bedtime-sheet/index.wxml'));
  assert.ok(sheet.indexOf('没关系') < 0);
  assert.ok(sheet.indexOf('晚上刷完牙，最好就不再吃东西了。真要吃的话，吃完先漱口，睡前再刷一次牙。') >= 0);
});

// ---------- 日历 ----------
test('日历点开某天：有甜饮和甜食的记录，和一句照小测规则的建议（说原因、只说一件事；没记录就不评）', () => {
  assert.equal(A.dayDietNote({ drink: 0, sweet: 0 }, false), '', '没记录不评（没记不等于没吃）');
  assert.equal(A.dayDietNote({ drink: 1, sweet: 1 }, false), A.DAY_NOTES.fine);
  assert.equal(A.dayDietNote({ drink: 2, sweet: 3 }, false), A.DAY_NOTES.drink, '甜饮排在甜食前面');
  assert.equal(A.dayDietNote({ drink: 0, sweet: 2 }, false), A.DAY_NOTES.sweet);
  assert.equal(A.dayDietNote({ drink: 0, sweet: 1 }, true), A.DAY_NOTES.afterBrush, '刷完牙后吃了甜的最优先');
  Object.keys(A.DAY_NOTES).forEach((k) => {
    ['不好', '太多了', '危险', '注意！', '应该'].forEach((w) => assert.ok(A.DAY_NOTES[k].indexOf(w) < 0, k + '：' + w));
  });
  const wxml = read('pages/calendar/calendar.wxml');
  assert.ok(wxml.indexOf('甜饮和甜食：{{sheet.sugar}}') >= 0 && wxml.indexOf('{{sheet.sugarNote}}') >= 0);
  const js = read('pages/calendar/calendar.js');
  assert.ok(js.indexOf("sugarNote: A.dayDietNote(sc, !!n && n.intake === 'other' && n.source === 'sugar'),") >= 0);
});

test('牙齿星球放在日历下面的空白；详情面板打开时拿掉；空间不够 120px 就不放', () => {
  const wxml = read('pages/calendar/calendar.wxml');
  assert.ok(wxml.indexOf('<tooth-planet id="tooth-planet" wx:if="{{planetH && !sheet}}" height="{{planetH}}" color="{{planetColor}}" />') >= 0);
  assert.ok(read('pages/calendar/calendar.js').indexOf('const planetH = h >= 120 ? Math.min(h, 320) : 0;') >= 0);
  const comp = read('components/tooth-planet/index.js');
  assert.ok(comp.indexOf('canvas.requestAnimationFrame(tick)') >= 0, '每一帧都画（原生刷新率）');
  assert.ok(comp.indexOf('hide() {\n      this.stop();') >= 0, '页面隐藏就停');
  assert.ok(read('components/tooth-planet/index.wxss').indexOf('prefers-reduced-motion: reduce') >= 0, '减少动态效果时只画静止画面');
});

test('牙齿星球（第七轮）：星球＋环＋一颗卫星；主循环 6～10 秒；颤动是每秒 12 张、轮流换 3 张预先画好的素描', () => {
  assert.ok(P.CYCLE >= 6 && P.CYCLE <= 10);
  assert.equal(P.BOIL_FPS, 12);
  assert.equal(P.TAKES, 3);
  assert.ok(P.ROUGH > 0 && P.ROUGH <= 1, '手画的起伏要小（不是整条扭动）');
  assert.equal(P.STROKES.length, 3, '星球的轮廓分三笔画');
  assert.ok(Math.abs(P.sine(0.25) - 0.25) > 0.05, 'sine 不是线性');
  assert.ok(P.back(0.95) > 1 || P.back(0.05) < 0, 'back 有一点过冲');
  assert.ok(Math.abs(P.pose(P.CYCLE / 2).bob + P.FLOAT) < 1e-9, '星球和环一起浮动 3px');
  const a0 = P.satAngle(0);
  const a1 = P.satAngle(P.CYCLE);
  assert.ok(Math.abs(a1 - a0 - 2 * Math.PI) < 1e-9, '卫星 8 秒绕一圈');
  const sc = P.create(PF.getStroke);
  sc.resize(343, 220);
  const scene = sc.scene();
  assert.ok(scene.sat && !scene.sats, '只有一颗卫星');
  assert.ok(scene.ringBack && scene.ringFront, '有环');
});

test('牙齿星球：素描在一开始就画好（3 张），之后每一帧只做平移、旋转；星球不缩放，只有卫星照远近缩放；最细的线不小于 1.5px', () => {
  let calls = 0;
  const getStroke = (pts, o) => {
    calls += 1;
    assert.ok(o.size >= 1.5, '线太细：' + o.size);
    return PF.getStroke(pts, o);
  };
  const used = {};
  const ctx = new Proxy({}, {
    get: (t, k) => (k in t ? t[k] : () => { used[k] = (used[k] || 0) + 1; }),
    set: (t, k, v) => { t[k] = v; return true; },
  });
  const p = P.create(getStroke);
  p.resize(343, 220);
  const atResize = calls;
  assert.equal(atResize, P.TAKES * (P.STROKES.length * 2 + 4), '每张：三笔主线、三笔第二遍、反光、环的前后、卫星');
  const frames = [0, 0.03, 0.09, 0.2, 1.5, 4.2];
  frames.forEach((t) => p.draw(ctx, t, '#87521b'));
  assert.equal(calls, atResize, '画的时候不再重算轮廓');
  assert.equal(used.scale, frames.length, '每一帧只有卫星的远近缩放一次（星球不随呼吸缩放）');
  assert.ok(used.rotate && used.translate);
});

test('perfect-freehand 是 MIT 授权，原样复制并保留授权文字', () => {
  const src = read('vendor/perfect-freehand.js');
  assert.ok(src.indexOf('MIT License') >= 0 && src.indexOf('Copyright (c) 2021 Stephen Ruiz Ltd') >= 0);
  assert.ok(src.indexOf('?.') < 0, '不用可选链（旧版基础库也能跑）');
  assert.equal(typeof PF.getStroke, 'function');
});
