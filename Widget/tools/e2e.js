// 在微信开发者工具里跑主流程并截图（第七轮 docs/12；每完成一项，在开发者工具里测一次）。
// 前提：开发者工具已登入，并在「设置 → 安全设置」开启服务端口。
// 用法（在 Widget/ 里）：npm run e2e            （全部）
//                       npm run e2e -- main    （只跑开场＋第一次刷牙）
// 时间：用 app.js 的 setClockForTest（只在开发版生效）模拟早上、午间、睡前、熬夜和本周其他天。
const automator = require('miniprogram-automator');
const path = require('path');
const fs = require('fs');
const { spawnSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(ROOT, '..', 'docs', 'screens', 'r7'); // 第七轮的截图，和规格文件放在一起
const CLI = process.env.WX_CLI || 'D:\\Tencent\\微信web开发者工具\\cli.bat';
const PORT = 9420;
const only = process.argv[2] || 'all';
const want = (name) => only === 'all' || only.split(',').indexOf(name) >= 0; // 例如 npm run e2e -- main,home

// Node 22 不能直接 spawn .bat（automator.launch 会失败），改成先用 cmd 执行 `cli auto`，再 connect。
function openAutomation() {
  const r = spawnSync('cmd.exe', ['/c', CLI, 'auto', '--project', ROOT, '--auto-port', String(PORT)], {
    encoding: 'utf8',
    timeout: 180000,
  });
  const out = (r.stdout || '') + (r.stderr || '');
  if (/error|✖/.test(out) && !/auto/.test(out.split('\n').pop())) console.log(out.slice(-800));
  return out;
}

const log = [];
const problems = [];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function shot(mp, name) {
  await sleep(700);
  try {
    await mp.screenshot({ path: path.join(OUT, name + '.png') });
  } catch (e) {
    await sleep(2000); // 刚编译完时第一次截图偶尔逾时，再试一次
    await mp.screenshot({ path: path.join(OUT, name + '.png') });
  }
}

async function findByText(scope, selector, text) {
  const els = await scope.$$(selector);
  for (const el of els) {
    if ((await el.text()).replace(/\s+/g, '').indexOf(text.replace(/\s+/g, '')) === 0) return el;
  }
  return null;
}

async function tap(scope, text, selector) {
  const el = await findByText(scope, selector || 'button', text);
  if (!el) throw new Error('找不到「' + text + '」');
  await el.tap();
  await sleep(500);
}

// 自订元件里的按钮（底部面板、对话框）；元件要用 id 选（#backfill、#bedtime、#dlg-delete…）
async function tapIn(page, id, text) {
  const c = await page.$(id);
  if (!c) throw new Error('找不到元件 ' + id);
  const el = await findByText(c, 'button', text);
  if (!el) throw new Error(id + ' 里找不到「' + text + '」');
  await el.tap();
  await sleep(600);
}

async function step(name, fn) {
  try {
    const note = await fn();
    log.push({ name, ok: true, note: note || '' });
    console.log('✔', name, note || '');
  } catch (e) {
    log.push({ name, ok: false, note: e.message });
    console.log('✘', name, e.message);
  }
}

async function node(mp) {
  const page = await mp.currentPage();
  return { page, path: page.path, node: (await page.data('node')) || '' };
}

// 小程序里的「现在」改成今天（逻辑日）再加 dayOffset 天的 hh:mm（app.js setClockForTest）
async function setClock(mp, hh, mm, dayOffset) {
  const ok = await mp.evaluate((h, m, d) => getApp().setClockForTest(h, m, d), hh, mm, dayOffset || 0); // eslint-disable-line no-undef
  if (!ok) throw new Error('改不了时间（不是开发版？）');
}

async function realClock(mp) {
  await mp.evaluate(() => getApp().setClockForTest()); // eslint-disable-line no-undef
}

async function refreshHome(mp) {
  const page = await mp.switchTab('/pages/home/home');
  await page.waitFor(600);
  await mp.evaluate(() => getCurrentPages().pop().refresh()); // eslint-disable-line no-undef
  await sleep(600);
  return mp.currentPage();
}

const THEME = ['土壤棕', '麦秆金', '新芽黄绿', '温暖绿', '薄荷绿'];
const MARK = { on: '[x]', mixed: '[-]', off: '[ ]' };

// 首页的状态：刷牙卡（复选框、开始刷）、主题、背景水位、导航栏牙齿、饮食卡
async function homeState(mp, page) {
  const st = await page.data('st');
  const items = await page.data('items');
  const tooth = await mp.evaluate(() => getCurrentPages().pop().getTabBar().data.tooth); // eslint-disable-line no-undef
  return items.map((i) => i.title.replace('刷牙', '') + MARK[i.state] + (i.start ? '(开始刷)' : '') + (i.disabled ? '(停用)' : '')).join(' ')
    + '；三轮里 ' + st.count + ' 轮' + (st.late ? '（熬夜）' : '') + '；主题 ' + THEME[await page.data('themeState')]
    + '；水位 ' + Math.round((await page.data('weekLevel')) * 100) + '%；牙齿 ' + tooth + '/3；饮食「' + (await page.data('sugarText')) + '」';
}

function itemState(items, id) {
  const it = items.filter((i) => i.id === id)[0];
  return it ? it.state : '';
}

// 刷牙卡左边的复选框（触控区 48×48）
async function tapCheck(page, title) {
  const cards = await page.$$('.stage');
  for (const c of cards) {
    if ((await c.text()).replace(/\s+/g, '').indexOf(title) >= 0) {
      const cb = await c.$('.stage-check');
      await cb.tap();
      await sleep(800);
      return;
    }
  }
  throw new Error('找不到「' + title + '」那张卡');
}

// 现在这个时段那张卡上的「开始刷」
async function tapStart(mp, page) {
  const btn = await page.$('.stage-start');
  if (!btn) throw new Error('没有「开始刷」');
  await btn.tap();
  await sleep(900);
  return mp.currentPage();
}

async function finishTimer(mp, sec) {
  await mp.evaluate((s) => getCurrentPages().pop().finish(s), sec); // eslint-disable-line no-undef
  await sleep(700);
  return mp.currentPage();
}

// 计时页的「你知道吗」：前几轮的段落、这一轮浮现了几个字
async function revealState(page) {
  const d = await page.data('dyk');
  if (!d) return { text: '没有', prev: '', n: 0, total: 0 };
  return {
    prev: d.prevText || '',
    text: (d.chars.join('') + (d.tipChars.length ? '｜今天可以试试：' + d.tipChars.join('') : '')).slice(0, 18) + '…',
    n: await page.data('revealN'),
    total: d.chars.length + d.tipChars.length,
  };
}

// 开场：现在的颜色状态和右下角图示
async function oobeLook(page) {
  return (await page.data('themeClass')).replace('tk-oobe-', '') + '／' + ((await page.data('catIcon')) || '无图示');
}

// 选一个答案再按「下一步」，回报换题后的颜色
async function answer(mp, page, label) {
  await tap(page, label, '.seg-item');
  await tap(page, '下一步');
  await sleep(700); // 换题转场（先淡出、再滑进来）
  return oobeLook(page);
}

// ---------- 开场＋第一次刷牙 ----------
async function mainFlow(mp) {
  await mp.callWxMethod('clearStorageSync');
  // 开场 A／B 是随机的；要看某一版就设 E2E_OPENING=a 或 b（只给自动化测试用）
  if (process.env.E2E_OPENING) await mp.callWxMethod('setStorageSync', 'tk.v1.oobe', { opening: process.env.E2E_OPENING });
  await setClock(mp, 7, 40);
  let page = await mp.reLaunch('/pages/oobe/oobe');
  await page.waitFor(3000); // 刚编译完，第一张截图容易逾时
  if ((await mp.currentPage()).path !== 'pages/oobe/oobe') {
    page = await mp.reLaunch('/pages/oobe/oobe'); // 启动时的转页晚到，把引导页盖掉了：再开一次
    await page.waitFor(2000);
  }

  await step('字体：霞鹜文楷 GB 子集载入', async () => JSON.stringify(await mp.evaluate(() => getApp().fontState))); // eslint-disable-line no-undef
  await step('N0 开场：A（金句）或 B（尼安德特人案例）随机一个，标题、正文、插图跟着版本；中性灰；灰色阶段按钮用 filled', async () => {
    await shot(mp, '01-n0-opening');
    const t = (await (await page.$('.screen')).text()).replace(/\s+/g, '');
    const op = await page.data('opening');
    if (!op || t.indexOf(op.title.replace(/\s+/g, '')) !== 0) throw new Error('主标题不是抽到的版本：' + t.slice(0, 20));
    if (t.indexOf(op.body.replace(/\s+/g, '')) < 0) throw new Error('正文不是抽到的版本');
    const btn = await page.$('.actions button');
    const cls = await btn.attribute('class');
    if (cls.indexOf('btn-filled') < 0) throw new Error('灰色阶段的按钮不是 filled：' + cls);
    if ((await page.data('themeClass')) !== 'tk-oobe-gray') throw new Error('开场不是灰色');
    const size = await btn.size();
    return '版本 ' + op.id + '（' + (op.icon || op.art) + '）；' + (await oobeLook(page)) + '；按钮 ' + Math.round(size.height) + 'px、' + cls;
  });
  await step('N1 → N1K → N2（年龄确认是 MD3 复选框；同意用 filled）', async () => {
    await tap(page, '开始');
    await tap(page, '不太清楚');
    await shot(mp, '02-n1k');
    await tap(page, '记住了');
    const row = await page.$('.cb-row');
    await row.tap();
    await sleep(500);
    await tap(page, '好的，开始');
    return (await node(mp)).node + ' ' + (await oobeLook(page));
  });
  await step('N3 第一题：中性灰＋糖分图示（放大、半透明、铺在右下角）；没有预先选好、还没有「下一步」；选了才出现（灰色阶段是 filled）', async () => {
    await shot(mp, '03-n3-gray');
    if ((await page.data('selected')) !== -1) throw new Error('题目一出来就预先选好了');
    if (await page.$('.actions button')) throw new Error('还没选就有「下一步」');
    await tap(page, '几乎不喝', '.seg-item');
    await sleep(400);
    const btn = await page.$('.actions button');
    if (!btn) throw new Error('选了答案还没有「下一步」');
    await shot(mp, '04-n3-picked');
    const cls = await btn.attribute('class');
    if (cls.indexOf('btn-filled') < 0) throw new Error('灰色阶段的「下一步」不是 filled：' + cls);
    const items = await page.$$('.seg-item');
    const last = (await items[items.length - 1].text()).trim();
    const radios = (await page.$$('.md-radio')).length;
    if (last !== '不想回答') throw new Error('最后一个选项不是「不想回答」：' + last);
    return (await page.data('question')).text + '；' + (await oobeLook(page)) + '；radio ' + radios + ' 个';
  });
  const seq = [];
  await step('答一题变一次色：茶棕（需要多照顾）→ 黄（值得留意）→ 黄绿（良好）；类别图示跟着题目换', async () => {
    seq.push('S1 ' + await answer(mp, page, '2 杯及以上'));
    await shot(mp, '04-n3-risk');
    seq.push('S2 ' + await answer(mp, page, '边做事边喝，一两个小时'));
    seq.push('S3 ' + await answer(mp, page, '几乎不吃'));
    await shot(mp, '05-n3-watch');
    seq.push('N1 ' + await answer(mp, page, '几乎不会'));
    seq.push('C1 ' + await answer(mp, page, '早晚各一次，每次刷满两分钟'));
    seq.push('C2 ' + await answer(mp, page, '每天用牙线或牙间隙刷'));
    seq.push('C3 ' + await answer(mp, page, '含氟'));
    await shot(mp, '06-n3-good');
    const before = await page.data('themeClass');
    seq.push('R1 ' + await answer(mp, page, '不想回答'));
    if ((await page.data('themeClass')) !== before) throw new Error('选「不想回答」颜色变了');
    await shot(mp, '07-n3-times');
    await tap(page, '下一步');
    await sleep(700);
    await shot(mp, '08-n3-age');
    seq.push('Y1 ' + await answer(mp, page, '25～34 岁'));
    return seq.join(' → ');
  });
  await step('N4R：先肯定、再一件事；等级只用颜色和图示（良好＝开花的植物）；「其他建议」不重复第一条', async () => {
    await shot(mp, '09-n4r-good');
    if ((await page.data('catIcon')) !== 'local_florist-fill') throw new Error('良好的图示不是 local_florist：' + (await page.data('catIcon')));
    const t = (await (await page.$('.screen')).text()).replace(/\s+/g, '');
    ['良好', '值得警惕', '值得留意', '有威胁', '分数', '等级'].forEach((w) => { if (t.indexOf(w) >= 0) throw new Error('结果页出现「' + w + '」'); });
    const r = await page.data('result');
    await tap(page, '看看其他建议');
    await sleep(500);
    await shot(mp, '10-n4r-more');
    const all = (await page.data('allTips')).map((x) => x.id);
    return (await oobeLook(page)) + '；先做：' + r.step + '；其他：' + all.join('、');
  });
  await step('N4R → N5（颜色回到首页的茶棕）→ N6', async () => {
    await tap(page, '好，就从这件事开始');
    await sleep(700);
    await shot(mp, '11-n5');
    const look = await page.data('themeClass');
    await tap(page, '继续');
    return 'N5 ' + look + ' → ' + (await node(mp)).node;
  });
  await step('计时：圆形波浪＋「你知道吗」逐字浮现', async () => {
    await tap(page, '现在一起刷');
    await sleep(900);
    page = await mp.currentPage();
    await tap(page, '开始两分钟');
    await mp.evaluate(() => { const p = getCurrentPages().pop(); p.accum = 50; }); // eslint-disable-line no-undef
    await sleep(2500);
    await shot(mp, '12-brush-reveal');
    const r = await revealState(page);
    if (!(r.n > 0 && r.n < r.total)) throw new Error('「你知道吗」没有随计时浮现：' + r.n + '/' + r.total);
    return (await page.data('remainText')) + '；浮现 ' + r.n + '/' + r.total + ' 字：' + r.text;
  });
  await step('计时结束：这一段完整出现＝解锁 → 回首页：早上已勾', async () => {
    page = await finishTimer(mp, 120);
    const r = await revealState(page);
    if (r.n !== r.total) throw new Error('结束后没有整段出现');
    await tap(page, '继续');
    await sleep(800);
    page = await mp.currentPage();
    await tap(page, '暂时不用');
    await sleep(1200);
    page = await mp.currentPage();
    await shot(mp, '13-home-morning');
    const items = await page.data('items');
    if (itemState(items, 'morning') !== 'on') throw new Error('早上没有打勾');
    if (await page.$('.efab')) throw new Error('FAB 还在');
    return await homeState(mp, page);
  });
}

// ---------- 首页：开始刷、前几轮的段落、提前结束、补记、甜饮和甜食、睡前 ----------
async function homeFlow(mp) {
  let page;
  await step('午间：「开始刷」只在现在这个时段那张卡上；睡前那张还不能点（不能提前确认）', async () => {
    await setClock(mp, 12, 30);
    page = await refreshHome(mp);
    await shot(mp, '14-home-midday-start');
    const items = await page.data('items');
    const starts = items.filter((i) => i.start).map((i) => i.id);
    if (starts.join() !== 'midday') throw new Error('开始刷在：' + starts.join());
    const bed = items.filter((i) => i.id === 'bedtime')[0];
    if (!bed.disabled || bed.act) throw new Error('中午睡前那张卡应该是停用（不能提前确认），现在 act=' + bed.act);
    return await homeState(mp, page);
  });
  await step('计时：前几轮已解锁的段落直接显示，这一轮的接在后面浮现（Q7 B）', async () => {
    page = await tapStart(mp, page);
    await tap(page, '开始两分钟');
    await mp.evaluate(() => { const p = getCurrentPages().pop(); p.accum = 40; }); // eslint-disable-line no-undef
    await sleep(2500);
    await shot(mp, '15-brush-prev-parts');
    const r = await revealState(page);
    if (!r.prev) throw new Error('前几轮的段落没有显示');
    return '前几轮：' + r.prev.slice(0, 16) + '…；这一轮浮现 ' + r.n + '/' + r.total;
  });
  await step('提前结束：已经浮现的字留着，但不算解锁（Q6 B）', async () => {
    const before = (await revealState(page)).n;
    await tap(page, '这次先到这');
    await sleep(700);
    await shot(mp, '16-brush-early-keep');
    const r = await revealState(page);
    const res = await page.data('result');
    if (res.ok) throw new Error('提前结束不该算进打卡');
    if (!r.prev && !r.n) throw new Error('浮现的字被收起来了');
    return 'ok=' + res.ok + '；留下 ' + r.n + ' 字（结束前 ' + before + '）＋前几轮的段落';
  });
  await step('点午间那张卡的复选框＝补记（倒数 5 秒）→ 两轮＝新芽黄绿', async () => {
    await tap(page, '回到今天');
    page = await refreshHome(mp);
    await tapCheck(page, '午间刷牙');
    const sheet = await page.$('#backfill');
    await sleep(5200);
    const row = await sheet.$('.cb-row');
    await row.tap();
    await sleep(300);
    await tapIn(page, '#backfill', '确定');
    await sleep(800);
    page = await mp.currentPage();
    await shot(mp, '17-home-midday-backfill');
    return await homeState(mp, page);
  });
  await step('甜饮和甜食：第一次记之前说明一次为什么（不再第二次要同意）；点一下记一笔；snackbar 可以撤销；不改主题色和水波；导航栏指示条不重播', async () => {
    const themeBefore = await page.data('themeState');
    const waterBefore = await page.data('weekLevel');
    const bumpBefore = await mp.evaluate(() => getCurrentPages().pop().getTabBar().data.bump); // eslint-disable-line no-undef
    await tap(page, '记一杯甜饮');
    await sleep(500);
    if (!(await page.data('showSugarIntro'))) throw new Error('第一次记没有说明为什么');
    if (await page.data('introConsent')) throw new Error('开场同意过，不该再出现存放说明');
    await shot(mp, '18-diet-why');
    await tap(page, '记下这一笔');
    await sleep(600);
    await shot(mp, '19-diet-snack');
    const a = await page.data('sugarText');
    await tap(page, '记一次甜食');
    await sleep(500);
    if (await page.data('showSugarConsent')) throw new Error('同意过还在问');
    const b = await page.data('sugarText');
    const snack = await page.$('#snack');
    const act = await snack.$('.snack-action');
    await act.tap();
    await sleep(700);
    const c = await page.data('sugarText');
    if (c !== a) throw new Error('撤销后应该回到「' + a + '」，现在是「' + c + '」');
    if ((await page.data('themeState')) !== themeBefore || (await page.data('weekLevel')) !== waterBefore) throw new Error('记甜饮改变了主题色或水波');
    const bumpAfter = await mp.evaluate(() => getCurrentPages().pop().getTabBar().data.bump); // eslint-disable-line no-undef
    if (bumpAfter !== bumpBefore) throw new Error('记一笔后导航栏的指示条又重播了');
    return a + ' → ' + b + ' → 撤销 → ' + c + '；指示条 bump ' + bumpBefore + ' → ' + bumpAfter + '（没重播）';
  });
  await step('提早睡（16:30，睡前时段还没到）：点睡前那张卡的复选框直接去计时；刷满算睡前刷牙', async () => {
    await setClock(mp, 16, 30);
    page = await refreshHome(mp);
    const it = (await page.data('items')).filter((i) => i.id === 'bedtime')[0];
    if (it.act !== 'early' || it.disabled) throw new Error('睡前那张卡应该可以点（提早去计时），现在 act=' + it.act);
    await tapCheck(page, '睡前刷牙');
    await sleep(600);
    page = await mp.currentPage();
    if (page.path !== 'pages/brush/brush' || (await page.data('title')) !== '睡前刷牙') throw new Error('没有进到睡前的计时：' + page.path + ' ' + (await page.data('title')));
    await tap(page, '开始两分钟');
    page = await finishTimer(mp, 120);
    await tapIn(page, '#bedtime', '可能还会吃点东西');
    await shot(mp, '20-bedtime-eat-honest');
    const eat = (await (await page.$('#bedtime')).text()).replace(/\s+/g, '');
    if (eat.indexOf('没关系') >= 0) throw new Error('还是「没关系」');
    await tapIn(page, '#bedtime', '知道了');
    page = await refreshHome(mp);
    if (itemState(await page.data('items'), 'bedtime') !== 'mixed') throw new Error('说了可能还会吃，睡前那张卡应该是不确定');
    await tapCheck(page, '睡前刷牙');
    await tapIn(page, '#bedtime', '好，只喝白开水');
    await tapIn(page, '#bedtime', '不会');
    page = await refreshHome(mp);
    await shot(mp, '21-home-three-early');
    if (itemState(await page.data('items'), 'bedtime') !== 'on') throw new Error('睡前没有打勾');
    return eat.slice(0, 40) + '…；' + await homeState(mp, page);
  });
  await step('睡前刷完后才记的甜食＝「刷完牙又吃了」：睡前那张卡变成不确定（不用再答一次）；主题和水波不变；撤销还原', async () => {
    await setClock(mp, 17, 0);
    page = await refreshHome(mp);
    const themeBefore = await page.data('themeState');
    await tap(page, '记一次甜食');
    await sleep(600);
    await shot(mp, '22-home-sweet-after-bedtime');
    const snackText = await (await page.$('#snack')).data('text');
    if (snackText.indexOf('吃完先漱口') < 0) throw new Error('睡前刷完牙后记甜的，提示没有说清楚：' + snackText);
    const mid = itemState(await page.data('items'), 'bedtime');
    const showSheet = await page.data('showBedtime');
    if (mid !== 'mixed') throw new Error('睡前那张卡应该是不确定状态，现在是 ' + mid);
    if ((await page.data('themeState')) !== themeBefore) throw new Error('主题色变了');
    const snack = await page.$('#snack');
    await (await snack.$('.snack-action')).tap();
    await sleep(700);
    const after = itemState(await page.data('items'), 'bedtime');
    if (after !== 'on') throw new Error('撤销后睡前那张卡没有还原：' + after);
    return '记了以后：睡前 ' + mid + '，面板 ' + (showSheet ? '弹出（不该）' : '没弹出') + '；撤销后：' + after + '；' + await homeState(mp, page);
  });
  await step('第二天 05:40：刷牙卡和饮食都重新开始（同一个一天的起点）', async () => {
    await setClock(mp, 5, 20); // 明天凌晨 05:20，还属于今天
    page = await refreshHome(mp);
    const before = await homeState(mp, page);
    await setClock(mp, 5, 40, 1);
    page = await refreshHome(mp);
    await shot(mp, '23-home-next-day');
    const after = await homeState(mp, page);
    if (before.indexOf('三轮里 3 轮') < 0) throw new Error('05:20 还没到一天的起点，不该清空：' + before);
    if (after.indexOf('三轮里 0 轮') < 0 || after.indexOf('今天还没有记录') < 0) throw new Error('05:40 新的一天没有重新开始：' + after);
    return '05:20 ' + before + ' → 05:40 ' + after;
  });
}

// ---------- 一周全满：水波占满背景，操作照常；个资页（我的）没有水波 ----------
function ymd(d) {
  const p = (n) => (n < 10 ? '0' : '') + n;
  return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
}

async function weekFullFlow(mp) {
  let page;
  await step('一周全满（周一到周日）：水波占满背景，卡片照常能按', async () => {
    const now = new Date();
    if (now.getHours() * 60 + now.getMinutes() < 330) now.setDate(now.getDate() - 1); // 一天从 05:30 开始
    const fromMon = (now.getDay() + 6) % 7;
    const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - fromMon);
    const days = {};
    const nights = {};
    for (let i = 0; i < 7; i++) {
      const d = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + i);
      const at = (h, m) => new Date(d.getFullYear(), d.getMonth(), d.getDate(), h, m).getTime();
      days[ymd(d)] = {
        v: 2,
        brushes: [
          { at: at(7, 40), sec: 130, ok: true, manual: false, backfill: false, stage: 'morning' },
          { at: at(12, 40), sec: 130, ok: true, manual: false, backfill: false, stage: 'midday' },
          { at: at(22, 0), sec: 130, ok: true, manual: false, backfill: false, stage: 'bedtime' },
        ],
      };
      // 星期日那晚先不记「只喝白开水」：睡前那张卡是不确定状态，可以点（用来测水波占满时还能操作）
      if (i < 6) nights[ymd(d)] = { intake: 'water_only', source: 'bedtime', at: at(22, 5) };
    }
    await mp.callWxMethod('setStorageSync', 'tk.v1.days', days);
    await mp.callWxMethod('setStorageSync', 'tk.v1.nights', nights);
    await mp.callWxMethod('setStorageSync', 'tk.v1.profile', { startKey: ymd(monday), wake: '07:30', bed: '23:30', deck: 2 });
    await setClock(mp, 22, 30, 6 - fromMon); // 星期日晚上
    page = await refreshHome(mp);
    await sleep(800);
    await shot(mp, '24-home-week-full');
    const full = await page.data('weekFull');
    await tapCheck(page, '睡前刷牙');
    const operable = '点睡前那张卡的复选框后打开了面板：' + (await page.data('showBedtime'));
    await tapIn(page, '#bedtime', '好，只喝白开水');
    if (!full) throw new Error('一周全满时 weekFull 应为 true');
    return '占满：' + full + '；' + operable;
  });
  await step('日历：一周从周一开始；下面的空白有牙齿星球动画（canvas 每一帧都在画）', async () => {
    page = await mp.switchTab('/pages/calendar/calendar');
    await page.waitFor(1500);
    await shot(mp, '25-calendar-planet');
    const ph = await page.data('planetH');
    const planet = await page.$('#tooth-planet');
    if (!ph || !planet) throw new Error('没有牙齿星球：planetH=' + ph);
    const e1 = await mp.evaluate(() => { const p = getCurrentPages().pop(); const c = p.selectComponent('#tooth-planet'); return c ? c.elapsed : -1; }); // eslint-disable-line no-undef
    await sleep(800);
    const e2 = await mp.evaluate(() => { const p = getCurrentPages().pop(); const c = p.selectComponent('#tooth-planet'); return c ? c.elapsed : -1; }); // eslint-disable-line no-undef
    if (!(e2 > e1)) throw new Error('动画没有在跑：' + e1 + ' → ' + e2);
    await sleep(2000);
    await shot(mp, '26-calendar-planet-later');
    const wd = await page.data('weekdays');
    const cells = await page.data('cells');
    const lead = cells.filter((c) => c.blank).length;
    const first = cells.filter((c) => !c.blank)[0];
    const [y, m, d] = first.key.split('-').map(Number);
    const dow = new Date(y, m - 1, d).getDay();
    if (wd[0] !== '一' || lead !== (dow + 6) % 7) throw new Error('不是周一开头：' + wd.join('') + '，前面空 ' + lead + ' 格，1 号是星期 ' + dow);
    return wd.join('') + '；1 号前空 ' + lead + ' 格；星球高 ' + ph + 'px；动画时间 ' + e1 + ' → ' + e2 + ' ms';
  });
  await step('日历点开某天：有甜饮和甜食的记录＋一句建议；面板打开时星球拿掉', async () => {
    const today = (await page.data('cells')).filter((c) => c.today)[0].key;
    const sugar = (await mp.callWxMethod('getStorageSync', 'tk.v1.sugar')) || {};
    const t0 = new Date(today.replace(/-/g, '/')).getTime();
    sugar[today] = [{ t: 'drink', at: t0 + 15 * 3600e3 }, { t: 'drink', at: t0 + 16 * 3600e3 }, { t: 'sweet', at: t0 + 17 * 3600e3 }];
    await mp.callWxMethod('setStorageSync', 'tk.v1.sugar', sugar);
    await mp.evaluate((k) => getCurrentPages().pop().showDay(k, k), today); // eslint-disable-line no-undef
    await sleep(800);
    await shot(mp, '27-calendar-day-diet');
    const sheet = await page.data('sheet');
    if (sheet.sugar !== '甜饮 2 杯，甜食 1 次') throw new Error('甜饮甜食记录不对：' + sheet.sugar);
    if (!sheet.sugarNote) throw new Error('没有建议');
    if (await page.$('#tooth-planet')) throw new Error('面板打开时星球还在');
    await mp.evaluate(() => getCurrentPages().pop().closeSheet()); // eslint-disable-line no-undef
    await sleep(600);
    return today + '：' + sheet.sugar + '；' + sheet.sugarNote;
  });
  await step('我的：没有水波；数据说明和删除范围包含甜饮甜食记录', async () => {
    page = await mp.switchTab('/pages/me/me');
    await page.waitFor(900);
    await shot(mp, '28-me');
    const t = (await (await page.$('.tk-root')).text()).replace(/\s+/g, '');
    if (t.indexOf('甜饮甜食记录') < 0) throw new Error('数据说明没有提到甜饮甜食记录');
    return '卡册 ' + (await page.data('collected')) + '/' + (await page.data('total'));
  });
}

// ---------- 卡册、调整牙齿卫生状况（新的小测，结果图示跟着评估） ----------
async function tabsFlow(mp) {
  let page;
  await step('卡册：出处只在这里（第六轮起 H1 也要抽到才收进来）', async () => {
    page = await mp.navigateTo('/pages/cards/cards');
    await page.waitFor(800);
    const tab = await findByText(page, '.tab', '牙科历史');
    if (tab) { await tab.tap(); await sleep(500); }
    await shot(mp, '29-cards');
    const list = await page.data('list');
    const items = await page.$$('.card-item');
    let found = '';
    for (const it of items) {
      const tx = (await it.text()).replace(/\s+/g, '');
      if (tx.indexOf('5.9万年前') >= 0) { await it.tap(); found = tx.slice(0, 20); break; }
    }
    if (!found) return '这一页没有 H1（' + list.length + ' 张）';
    await sleep(700);
    await shot(mp, '30-cards-h1');
    const src = await page.$('#src');
    const line = src ? await src.$('.src-line') : null;
    const text = line ? (await line.text()).trim() : '';
    await mp.evaluate(() => getCurrentPages().pop().close()); // eslint-disable-line no-undef
    if (!text) throw new Error('H1 没有出处');
    return found + '…；出处：' + text;
  });
  await step('调整牙齿卫生状况：新的小测（答案已带入、颜色从目前的评估开始）', async () => {
    page = await mp.switchTab('/pages/me/me');
    await page.waitFor(800);
    const row = await findByText(page, '.list-item', '调整牙齿卫生状况');
    await row.tap();
    await sleep(1200);
    page = await mp.currentPage();
    await shot(mp, '31-adjust-n3');
    return page.path + ' ' + (await page.data('mode')) + ' ' + (await page.data('node')) + '；' + (await page.data('question')).text + '；已选第 ' + (await page.data('selected')) + ' 项；' + await oobeLook(page);
  });
  await step('改答案 → 需要多照顾：结果图示换成另一个（不用勾、叉或警告）；打卡记录不变', async () => {
    const before = await mp.callWxMethod('getStorageSync', 'tk.v1.days');
    const seq = [];
    seq.push(await answer(mp, page, '2 杯及以上'));
    seq.push(await answer(mp, page, '断断续续喝一整天'));
    seq.push(await answer(mp, page, '2 次及以上'));
    seq.push(await answer(mp, page, '每周 4 晚以上'));
    // 第七轮：不再预先选好旧答案，其余的题一题一题选（清洁三题选第一个、其他选「不想回答」，作息时间直接下一步）
    for (let i = 0; i < 10 && (await page.data('node')) === 'N3'; i++) {
      const q = await page.data('question');
      if (await page.data('isTimes')) {
        await tap(page, '下一步');
      } else {
        const items = await page.$$('.seg-item');
        await (q.cat === 'clean' ? items[0] : items[items.length - 1]).tap();
        await sleep(400);
        await tap(page, '下一步');
      }
      await sleep(700);
    }
    await shot(mp, '32-adjust-n4r-risk');
    const look = await oobeLook(page);
    await tap(page, '好，就从这件事开始');
    await sleep(1200);
    const after = await mp.callWxMethod('getStorageSync', 'tk.v1.days');
    const ans = await mp.callWxMethod('getStorageSync', 'tk.v1.assessment');
    return seq.join(' → ') + '；结果 ' + look + '；回到 ' + (await mp.currentPage()).path + '；打卡记录 ' + (JSON.stringify(before) === JSON.stringify(after) ? '不变' : '变了') + '；S1=' + ans.answers.S1;
  });
}

// ---------- 从提醒进入、初始化并删除所有数据 ----------
async function extrasFlow(mp) {
  let page;
  await step('从提醒进入：3 秒倒数', async () => {
    page = await mp.reLaunch('/pages/brush/brush?from=reminder');
    await page.waitFor(600);
    return await page.data('phase');
  });
  await step('初始化并删除所有数据：同一个入口；甜饮甜食记录、说明看过的标记、小测答案、每日卡都删掉', async () => {
    page = await mp.switchTab('/pages/me/me');
    await page.waitFor(800);
    await tap(page, '初始化并删除所有数据');
    await sleep(700);
    await shot(mp, '33-delete-dialog');
    const before = (await mp.callWxMethod('getStorageInfoSync')).keys.filter((k) => k.indexOf('tk.v1.') === 0);
    await tapIn(page, '#dlg-delete', '删除');
    await sleep(1500);
    page = await mp.currentPage();
    const left = (await mp.callWxMethod('getStorageInfoSync')).keys.filter((k) => k.indexOf('tk.v1.') === 0);
    return '删除前：' + before.join('、') + '；删除后回到 ' + page.path + ' ' + (await page.data('node')) + '；剩下：' + (left.join('、') || '无');
  });
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  openAutomation();
  await sleep(4000); // 等编译完成
  const mp = await automator.connect({ wsEndpoint: 'ws://127.0.0.1:' + PORT });
  // 刚编译完：字体还在载入、引导页可能还会转去首页。等字体载完、目前页面连续两次一样才开始
  let lastPath = '';
  for (let i = 0; i < 60; i++) {
    try {
      const p = await mp.currentPage();
      const fs2 = await mp.evaluate(() => getApp().fontState); // eslint-disable-line no-undef
      const fontDone = fs2 && Object.keys(fs2).every((k) => fs2[k] !== 'loading' && fs2[k] !== 'idle');
      // 字体的回呼在开发者工具里偶尔不回来（画面仍是文楷），等 20 秒就不再等它
      if (p && p.path && p.path === lastPath && (fontDone || i >= 20)) break;
      lastPath = p ? p.path : '';
    } catch (e) { /* 还没好 */ }
    await sleep(1000);
  }
  await sleep(1000);
  mp.on('console', (m) => { if (m.type === 'error' || m.type === 'warn') problems.push(m.type + ': ' + JSON.stringify(m.args).slice(0, 300)); });
  mp.on('exception', (e) => problems.push('exception: ' + e.message));
  try {
    if (want('main')) await mainFlow(mp);
    if (want('home')) await homeFlow(mp);
    if (want('week')) await weekFullFlow(mp);
    if (want('tabs')) await tabsFlow(mp);
    if (want('extras')) await extrasFlow(mp);
  } finally {
    await step('字体：测试结束时的载入状态', async () => JSON.stringify(await mp.evaluate(() => getApp().fontState))); // eslint-disable-line no-undef
    await realClock(mp).catch(() => {});
    fs.writeFileSync(path.join(OUT, 'e2e-' + only.replace(/,/g, '-') + '.json'), JSON.stringify({ at: new Date().toISOString(), log, problems }, null, 2));
    console.log('\nconsole/exception:', problems.length ? problems : '无');
    await mp.close();
  }
})().catch((e) => {
  console.error('E2E 无法执行：', e.message);
  process.exit(1);
});
