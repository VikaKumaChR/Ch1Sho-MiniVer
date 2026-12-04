// 内容守门：出处、用语、简体字、「你知道吗」分段、颜色只当暗示、字体子集（docs/06、docs/07 负面约束）
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { SOURCES, short, details } = require('../miniprogram/data/sources');
const C = require('../miniprogram/data/cards');
const A = require('../miniprogram/data/assessment');

const MP = path.join(__dirname, '..', 'miniprogram');
const FONT_DIR = path.join(MP, 'assets', 'fonts');

function files(dir, exts) {
  let out = [];
  fs.readdirSync(dir, { withFileTypes: true }).forEach((e) => {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) out = out.concat(files(p, exts));
    else if (exts.some((x) => e.name.endsWith(x))) out.push(p);
  });
  return out;
}

// 使用者看得到的文件（产生的主题、图示、字体档除外）
const userFiles = () => files(MP, ['.wxml', '.js', '.json'])
  .filter((f) => !f.endsWith('themes.js') && f.indexOf(FONT_DIR) !== 0);
// 去掉注释，只看画面上的文字和程序（和 tools/gen-fonts.py 的规则一样）
const visible = (f) => {
  const t = fs.readFileSync(f, 'utf8');
  if (f.endsWith('.wxml')) return t.replace(/<!--[\s\S]*?-->/g, '');
  if (f.endsWith('.js')) return t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/[^\n]*/g, '$1');
  return t;
};
const read = (rel) => visible(path.join(MP, rel));

test('16 张每日卡＋1 张夜间卡，四类都有', () => {
  assert.equal(C.ORDER.length, 16);
  assert.equal(Object.keys(C.CARDS).length, 17);
  Object.keys(C.CATS).forEach((cat) => {
    assert.ok(C.ORDER.some((id) => C.CARDS[id].cat === cat), cat + ' 没有卡');
  });
});

test('每张卡都有问题、分段答案、小行动和存在的出处', () => {
  Object.keys(C.CARDS).forEach((id) => {
    const c = C.CARDS[id];
    ['title', 'question', 'tip'].forEach((f) => assert.ok(c[f], id + ' 缺 ' + f));
    assert.ok(Array.isArray(c.parts) && c.parts.length >= 2 && c.parts.length <= 3, id + ' 要分成 2～3 段');
    assert.ok(c.sources.length > 0, id + ' 没有出处');
    c.sources.forEach((s) => assert.ok(SOURCES[s], id + ' 的出处不存在：' + s));
  });
});

test('「你知道吗」只揭示前几段时也不会变成错误信息：每段是完整句子，后段不推翻前段', () => {
  const contrast = /^(但|但是|不过|然而|可是|其实|事实上|相反|并非|并不|不是|别|不要|错|误区)/;
  Object.keys(C.CARDS).forEach((id) => {
    C.CARDS[id].parts.forEach((p, i) => {
      assert.ok(/[。！？]$/.test(p), id + ' 第 ' + (i + 1) + ' 段不是完整句子');
      if (i > 0) assert.ok(!contrast.test(p), id + ' 第 ' + (i + 1) + ' 段以转折或否定开头，只看前几段会误会');
    });
  });
});

test('「你知道吗」揭示规则：0 次不出现；1、2 次逐段；3 次才完整解锁', () => {
  const card = C.forDay(0);
  assert.equal(C.reveal(card, 0).visible, false);
  assert.equal(C.reveal(card, 1).shown, 1);
  assert.equal(C.reveal(card, 1).full, false);
  assert.equal(C.reveal(card, 2).shown, 2);
  assert.equal(C.reveal(card, 2).full, false);
  assert.equal(C.reveal(card, 3).full, true);
  assert.equal(C.reveal(card, 3).hidden.length, 0);
  assert.equal(C.reveal(card, 5).full, true);
});

test('没解锁时不提示：画面上不出现「解锁」「揭晓答案」这类提示', () => {
  const hints = ['解锁', '来揭晓', '揭晓答案', '再完成', '明早也会自动打开'];
  userFiles().filter((f) => /pages[\\/](home|cards)[\\/]/.test(f)).forEach((f) => {
    const t = fs.readFileSync(f, 'utf8').replace(/\/\/[^\n]*|<!--[\s\S]*?-->/g, '');
    hints.forEach((w) => assert.ok(t.indexOf(w) < 0, path.relative(MP, f) + ' 出现提示「' + w + '」'));
  });
});

test('护牙小测：每道计分题都有白名单依据；白名单里引用的官方来源都在 data/sources.js', () => {
  A.QUESTIONS.concat([A.LATE, A.AGE]).forEach((q) => {
    assert.ok(q.basis.length > 0, q.id + ' 没有依据');
    q.basis.forEach((b) => assert.ok(A.BASIS[b], q.id + '：白名单没有 ' + b));
    assert.ok(q.awareness, q.id + ' 没写要促进的觉察');
  });
  Object.keys(A.BASIS).forEach((k) => {
    const b = A.BASIS[k];
    assert.ok(b.text, k);
    if (b.source) assert.ok(SOURCES[b.source], k + '：' + b.source);
  });
});

test('出处：内文短格式，点开有完整标题、地区和链接', () => {
  assert.equal(short(['CN-NHC26-1', 'CN-NHC26-3b']), '来源：国家卫生健康委 · 2026');
  assert.equal(short(['ZUBOVA26', 'CN-NHC26-1']), '来源：Zubova 等（PLOS One） · 2026；国家卫生健康委 · 2026');
  const d = details(['CN-NHC26-1', 'CN-NHC26-3b']);
  assert.equal(d.length, 1);
  assert.equal(d[0].region, '中国大陆');
  assert.ok(d[0].doc && d[0].url.indexOf('https://') === 0);
  assert.equal(d[0].items.length, 2);
});

test('评估结果：先肯定，再给一个小步骤；「不想回答」不计分', () => {
  // S1=2、S2=1、S3=0、N1=0、C1=0：3 ÷ 10 = 0.3 → 值得留意
  const r = A.evaluate({ S1: 2, S2: 1, S3: 0, N1: 0, C1: 0, C2: 'none' });
  assert.equal(r.level, 'watch');
  assert.deepEqual(r.goods, [A.byId('S3').good, A.byId('N1').good]);
  assert.equal(r.step, A.byId('S2').tip, '照 PRIORITY：睡前已经做得好，下一个是喝甜饮的时长');
  assert.deepEqual(r.tips.map((t) => t.id), ['S2', 'S1']);
  assert.equal(A.evaluate({}), null);
  assert.equal(A.evaluate({ S1: 'none', N1: 'none' }), null);
});

test('文案不出现诊断、恐吓或羞辱的用语', () => {
  const banned = ['你有蛀牙', '你的蛀牙', '诊断为', '确诊', '危险', '严重', '失败', '断签', '惩罚', '恐怖'];
  userFiles().forEach((f) => {
    const t = fs.readFileSync(f, 'utf8');
    banned.forEach((w) => assert.ok(t.indexOf(w) < 0, path.relative(MP, f) + ' 出现「' + w + '」'));
  });
});

test('颜色只当暗示：画面上不出现颜色名称或图例', () => {
  const words = ['土壤棕', '新芽', '温暖绿', '薄荷绿', '颜色怎么看', '图例'];
  userFiles().forEach((f) => {
    const t = visible(f);
    words.forEach((w) => assert.ok(t.indexOf(w) < 0, path.relative(MP, f) + ' 出现「' + w + '」'));
  });
});

test('健康理由没有出处的话不写进文案：午间刷牙、熬夜后护理不写「菌群」「发达国家」', () => {
  const words = ['菌群', '发达国家', '先进国家', '日本'];
  userFiles().forEach((f) => {
    const t = visible(f);
    words.forEach((w) => assert.ok(t.indexOf(w) < 0, path.relative(MP, f) + ' 出现「' + w + '」'));
  });
});

test('知识卡不放链接、商品或广告', () => {
  const ad = ['http', '购买', '下单', '优惠', '折扣', '链接'];
  Object.keys(C.CARDS).forEach((id) => {
    const c = C.CARDS[id];
    const t = [c.title, c.question, C.answerOf(c), c.tip, c.extra || ''].join('');
    ad.forEach((w) => assert.ok(t.indexOf(w) < 0, id + ' 出现「' + w + '」'));
  });
});

test('使用者看得到的文案是简体字', () => {
  const trad = '這們時會說開關點嗎過還讓個給從後裡麼為與顯擇選題頁機據應藥醫齒護覺錄記隨刪試幫條種處現實買裝註帶傳設離準歷鬆戶習慣誤導擔憂對讀寫請謝體腦臟療視頻頭歲單雙';
  userFiles().forEach((f) => {
    const t = fs.readFileSync(f, 'utf8');
    for (const ch of trad) {
      assert.ok(t.indexOf(ch) < 0, path.relative(MP, f) + ' 有繁体字「' + ch + '」');
    }
  });
});

test('图示只用 Material Symbols（「今天」的牙齿除外），不用文字符号当图示', () => {
  const symbols = /[✓✔✕✖×›‹←→▾▸▶◀★☆⏰🦷]/;
  files(MP, ['.wxml']).forEach((f) => {
    const t = visible(f);
    assert.ok(!symbols.test(t), path.relative(MP, f) + ' 用文字符号当图示');
    assert.ok(t.indexOf('<image') < 0 || /hook\.png|src="\{\{opening\.art\}\}"/.test(t), path.relative(MP, f) + ' 有图片图示');
  });
  // 唯一的图片是开场 B 版的线稿（第一轮的插图，第七轮你要找回来的「最早期的那个图示」）
  require('../miniprogram/data/opening').OPENINGS.filter((o) => o.art).forEach((o) => assert.equal(o.art, '/assets/hook.png'));
  assert.ok(!fs.existsSync(path.join(MP, 'assets', 'tab')), '旧的 tabBar PNG 图示还在');
});

test('不用系统提示框（字体不能换、也不是 MD3）：改用 snackbar 与 dialog 元件', () => {
  files(MP, ['.js']).filter((f) => f.indexOf(FONT_DIR) !== 0).forEach((f) => {
    const t = fs.readFileSync(f, 'utf8').replace(/\/\/[^\n]*/g, '');
    ['wx.showToast', 'wx.showModal', 'wx.showActionSheet'].forEach((api) => assert.ok(t.indexOf(api) < 0, path.relative(MP, f) + ' 用了 ' + api));
  });
});

test('字体：霞鹜文楷 GB 子集涵盖画面上的全部文字、一个缺字都没有（改了文字要重跑 npm run gen:fonts）', () => {
  const manifest = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'fonts', 'dist', 'manifest.json'), 'utf8'));
  assert.equal(manifest.missing.replace(/[\x00-\x7f]/g, ''), '', '字体缺字：' + manifest.missing);
  const known = new Set(Array.from(manifest.chars + manifest.missing));
  const missing = new Set();
  files(MP, ['.wxml', '.js', '.json']).filter((f) => f.indexOf(FONT_DIR) !== 0).forEach((f) => {
    for (const ch of visible(f)) {
      if (ch >= ' ' && ch !== '\u007f' && !known.has(ch)) missing.add(ch);
    }
  });
  assert.equal(Array.from(missing).join(''), '', '子集缺这些字，请跑 npm run gen:fonts');
  ['400', '500'].forEach((w) => assert.ok(fs.existsSync(path.join(FONT_DIR, 'tk-wenkai-' + w + '.js')), w + ' 字重的子集不存在'));
});

// ---------- 第三轮：一个信息只呈现一次（docs/08） ----------

test('出处只在卡册：其他页面不放出处，也没有单独的出处页', () => {
  files(MP, ['.wxml', '.json']).forEach((f) => {
    const rel = path.relative(MP, f).split(path.sep).join('/');
    if (rel.indexOf('pages/cards/') === 0 || rel.indexOf('components/source-line/') === 0) return;
    assert.ok(visible(f).indexOf('source-line') < 0, rel + ' 还有出处');
  });
  assert.ok(read('pages/cards/cards.wxml').indexOf('source-line') >= 0, '卡册要显示出处');
  assert.ok(!fs.existsSync(path.join(MP, 'pages', 'sources')), '单独的出处页还在');
  assert.ok(JSON.parse(fs.readFileSync(path.join(MP, 'app.json'), 'utf8')).pages.indexOf('pages/sources/sources') < 0);
});


test('计时结束不重复提示：没有「刷满了」和阶段 chip；计时器是波浪 canvas', () => {
  const brush = read('pages/brush/brush.wxml');
  ['刷满了', 'stage-chip', '完成！', 'conic-gradient'].forEach((w) => assert.ok(brush.indexOf(w) < 0, '计时页还有：' + w));
  assert.ok(brush.indexOf('id="timer"') >= 0);
});

test('日期标记：实心色、不加点、不描边', () => {
  const wxml = read('pages/calendar/calendar.wxml');
  const wxss = fs.readFileSync(path.join(MP, 'pages', 'calendar', 'calendar.wxss'), 'utf8');
  assert.ok(wxml.indexOf('dot') < 0, '日历还有圆点');
  assert.ok(wxml.indexOf('完成 {{') < 0, '日历详情的「完成 X/Y」和各阶段的勾重复');
  assert.ok(/\.date-fill \{ background: var\(--tk-day-fill\)/.test(wxss), '标记要用实心的状态色');
  // 只有「今天」照 MD3 date picker 加 1dp 外框（第四轮 Q10）；状态标记本身不描边
  assert.ok(!/\.date(?!-today)[^{]*\{[^}]*border:/.test(wxss), '日期标记不能描边');
  assert.ok(/\.date-today \{[^}]*border: 1px solid var\(--md-sys-color-primary\)/.test(wxss), '今天要有 1dp primary 外框');
});


test('出处只在卡册：卡册以外的文字不点名机构或期刊（「你知道吗」内文也会出现在首页和奖励条）', () => {
  const named = /卫健委|卫生健康委|疾控|口腔医学会|PLOS|来源：/;
  userFiles().forEach((f) => {
    const rel = path.relative(MP, f).split(path.sep).join('/');
    if (rel === 'data/sources.js' || rel.indexOf('components/source-line/') === 0) return; // 只给卡册的出处元件用
    assert.ok(!named.test(visible(f)), rel + ' 在卡册以外点名了出处');
  });
});

test('卡册的收集数量只在「我的」显示一次：分页标签不放数量', () => {
  assert.ok(read('pages/cards/cards.wxml').indexOf('counts') < 0, '卡册分页标签还有数量');
  assert.ok(read('pages/me/me.wxml').indexOf('已收集 {{collected}}/{{total}}') >= 0, '「我的」的卡册入口要有收集数量');
});

test('日历详情：可以改的时候，答案只由选中的 chip 表示，标题后面不再写一次', () => {
  const wxml = read('pages/calendar/calendar.wxml');
  assert.ok(wxml.indexOf('只喝白开水<text wx:if="{{!sheet.canEdit}}">：{{sheet.night}}</text>') >= 0);
});

test('计时提前结束：两分钟只说一次', () => {
  const brush = read('pages/brush/brush.wxml');
  assert.ok(brush.indexOf('下次试试刷满两分钟') < 0, '「下次试试刷满两分钟」和「没满两分钟…」重复');
  assert.ok(brush.indexOf('没满两分钟的这次先不算进打卡') >= 0);
});


// ---------- 第四轮（docs/09） ----------
const PAGES_WITH_WATER = ['home', 'calendar', 'cards', 'review', 'brush'];

test('一周的进度只在背景水波：首页没有顶部水波、没有每日进度条；个资页（我的）和开场没有水波', () => {
  const home = read('pages/home/home.wxml');
  ['今天完成', 'progress-bar', 'weekwave', 'wk-'].forEach((w) => assert.ok(home.indexOf(w) < 0, '首页还有重复的进度：' + w));
  PAGES_WITH_WATER.forEach((pg) => {
    const w = read('pages/' + pg + '/' + pg + '.wxml');
    assert.ok(/<water-bg level="\{\{weekLevel\}\}" full="\{\{weekFull\}\}" animated="\{\{(true|false)\}\}" \/>/.test(w), pg + ' 要有背景水波');
    assert.ok(/class="tk-root[^"]*has-water/.test(w) && /class="tk-layer/.test(w), pg + ' 的内容要在水波之上');
  });
  assert.ok(/animated="\{\{true\}\}"/.test(home), '只有首页的水面会动');
  PAGES_WITH_WATER.filter((pg) => pg !== 'home').forEach((pg) => assert.ok(/animated="\{\{false\}\}"/.test(read('pages/' + pg + '/' + pg + '.wxml')), pg + ' 的水波要静止'));
  ['me', 'oobe'].forEach((pg) => assert.ok(read('pages/' + pg + '/' + pg + '.wxml').indexOf('water-bg') < 0, pg + ' 不放水波'));
  assert.ok(read('app.wxss').indexOf('styles/backdrop.wxss') < 0, '纹理底图降为备案，不再引用');
});

test('背景水波：CSS 画、振幅 3、波长 40、前层每秒一个波长、后层 0.6 倍；颜色是低调的 surface 层级', () => {
  const css = fs.readFileSync(path.join(MP, 'components', 'water-bg', 'index.wxss'), 'utf8');
  assert.ok(/-webkit-mask-size: 40px 8px;/.test(css), '波长 40');
  assert.ok(/viewBox=%220 0 40 8%22/.test(css) && /L10%200%20/.test(css) && /L30%206%20/.test(css), '波峰到波谷 6（振幅 3）');
  assert.ok(/\.water-anim \.crest-front \{ animation: tk-wave 1000ms linear infinite; \}/.test(css));
  assert.ok(/\.water-anim \.crest-back \{ animation: tk-wave 1667ms linear infinite; \}/.test(css));
  assert.ok(/\.water-body \{[^}]*background-color: var\(--md-sys-color-surface-container-high\)/.test(css));
  assert.ok(/\.crest-back \{[^}]*surface-container-highest/.test(css));
  assert.ok(read('components/water-bg/index.wxml').indexOf('<canvas') < 0, '水波不用 canvas');
});

test('「你知道吗」在计时器下方逐字揭示；首页没有解锁进度、没有奖励条；换区说明拿掉了', () => {
  const brush = read('pages/brush/brush.wxml');
  assert.ok(brush.indexOf('换区只是节奏提示') < 0);
  assert.ok(/class="ch \{\{index < revealN \? 'ch-on' : ''\}\}"/.test(brush), '逐字浮现');
  assert.ok(brush.indexOf('今天可以试试：') >= 0, '第三轮连小行动一起出现＝完整解锁');
  const home = read('pages/home/home.wxml');
  ['你知道吗', 'reward', 'dyk', 'ph-short'].forEach((w) => assert.ok(home.indexOf(w) < 0, '首页还有：' + w));
});

test('首页：刷牙用 MD3 卡片（复选框＋「开始刷」按钮，第五轮 Q2 B），没有 FAB；另有甜饮和甜食卡', () => {
  const home = read('pages/home/home.wxml');
  assert.ok(/wx:for="\{\{items\}\}" wx:key="id" class="card card-outlined stage"/.test(home), '每个阶段一张卡');
  assert.ok(/class="md-cb /.test(home), 'MD3 复选框');
  assert.ok(/wx:if="\{\{item.start\}\}" class="btn btn-filled stage-start"/.test(home) && home.indexOf('开始刷') >= 0, '开始刷只在现在这个时段那张卡上');
  assert.ok(home.indexOf('efab') < 0 && read('app.wxss').indexOf('.efab') < 0, 'FAB 拿掉了');
  assert.ok(home.indexOf('ms-check_circle') < 0 && home.indexOf('ms-circle') < 0, '不再用图示假装复选框');
  assert.ok(home.indexOf('记一杯甜饮') >= 0 && home.indexOf('记一次甜食') >= 0, '甜饮和甜食各一个按钮');
  assert.ok(home.indexOf('bind:action="onSnackAction"') >= 0, '记错了可以撤销');
});

test('睡前吃东西用中性的不确定状态，不用勾、叉或警告', () => {
  const js = read('pages/home/home.js');
  assert.ok(js.indexOf("state = st.bedtime ? (st.water ? 'on' : 'mixed') : 'off';") >= 0);
  const css = read('app.wxss');
  assert.ok(/\.md-cb-mixed \.md-cb-short \{ width: 2px; \}/.test(css), '不确定状态只有一条横线');
  const home = read('pages/home/home.wxml');
  ['ms-close', 'ms-cancel', 'ms-warning', 'ms-error'].forEach((w) => assert.ok(home.indexOf(w) < 0, w));
});

test('「我的」：初始化和删除所有数据是同一个入口（有确认对话框）；另有调整牙齿卫生状况', () => {
  const me = read('pages/me/me.wxml');
  assert.equal((me.match(/初始化并删除所有数据/g) || []).length, 2, '入口按钮＋对话框标题');
  assert.ok(me.indexOf('>初始化<') < 0 && me.indexOf('删除全部数据') < 0, '不能再有分开的入口');
  assert.ok(/<tk-dialog id="dlg-delete"[^>]*删除后不能恢复/.test(me), '删除前要有对话框说明不能恢复');
  assert.ok(me.indexOf('调整牙齿卫生状况') >= 0);
  assert.ok(read('pages/me/me.js').indexOf("/pages/oobe/oobe?mode=adjust") >= 0);
  assert.ok(read('pages/oobe/oobe.js').indexOf("this.mode === 'adjust' && (next === 'N5'") >= 0, '调整完就回来，不重走开场');
});

test('导航栏：三个图示都是 Material Symbols；牙齿保留进度（由下往上填色），选中用 semibold', () => {
  const nav = read('custom-tab-bar/index.wxml');
  assert.ok(nav.indexOf('tooth-{{tooth}}') < 0, '不再用点阵牙齿');
  assert.ok(nav.indexOf('ms-dentistry-strong') >= 0 && nav.indexOf('ms-dentistry-fill') >= 0 && nav.indexOf('tooth-fill-{{tooth}}') >= 0);
  const sym = fs.readFileSync(path.join(MP, 'styles', 'symbols.wxss'), 'utf8');
  ['ms-dentistry', 'ms-dentistry-fill', 'ms-dentistry-strong', 'ms-dentistry-strong-fill', 'ms-calendar_month-fill', 'ms-person-fill'].forEach((c) => assert.ok(sym.indexOf('.' + c + ' {') >= 0, c));
  assert.ok(/\.tooth-fill-1 \{ height: [\d.]+px; \}/.test(sym));
});

test('动效：MD3 token（旧系统的转场＋Expressive 弹簧的 Web 曲线）都有定义', () => {
  const t = fs.readFileSync(path.join(MP, 'styles', 'tokens.wxss'), 'utf8');
  assert.ok(t.indexOf('--md-sys-motion-easing-emphasized-accelerate: cubic-bezier(0.3, 0, 0.8, 0.15);') >= 0);
  assert.ok(t.indexOf('--tk-spring-fast-spatial: cubic-bezier(0.42, 1.67, 0.21, 0.9);') >= 0);
  assert.ok(t.indexOf('--tk-spring-default-effects: cubic-bezier(0.34, 0.8, 0.34, 1);') >= 0);
  assert.ok(/\.step-in-0 \{ animation: step-in-a/.test(fs.readFileSync(path.join(MP, 'pages', 'oobe', 'oobe.wxss'), 'utf8')), '开场步骤的前进转场');
  assert.ok(/prefers-reduced-motion/.test(read('app.wxss')), '系统减少动态时只留淡入淡出');
});
