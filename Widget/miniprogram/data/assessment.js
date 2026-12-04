// 护牙小测（第五轮 docs/10）：题目、选项、类别图示、评分规则都集中在这里，改文案只改这个文件，之后的 APP 也能沿用（纯资料）。
// 原则：
// - 多维度：糖分（量、次数、喝甜饮的时长）、睡前进食、刷牙、牙缝、含氟牙膏、熬夜、作息时间、年龄段。
// - 让题目本身带出觉察；界面上题目后面不加说明。每题要促进的觉察与依据写在 awareness／basis（只给文件用，不显示）。
// - 用生活里的单位（杯、次、晚），不让人估算克数；「糖」照官方对游离糖的定义（纯果汁也算，新鲜水果不算），界面用日常说法。
// - 选项没有对错的语气；每题都有「不想回答」（界面上是最后一个选项）。
// - 评估结果是习惯提示，不是诊断；等级只用颜色和图示表达，不显示分数或等级文字（要说明时说原因：哪个习惯）。
// basis 的代号＝下面的 BASIS（健康事实白名单，docs/10 §2）；只给文件和测试用，界面上不显示出处（出处只放在卡册）。

// 健康事实白名单：界面上和健康有关的句子，只能来自这里（措辞跟着原文走，不放大）。
// source＝data/sources.js 的 ID（卡册会显示）；没有 source 的完整出处只写在 docs/10 §2（不在介面上点名机构）。
// designOnly＝只用于题目设计或内容顺序，不写进介面。
const BASIS = {
  'NHC26-1': { text: '每天使用含氟牙膏刷牙两次，每次至少两分钟，晚上睡前刷牙更重要', source: 'CN-NHC26-1' },
  'NHC26-2': { text: '除了刷牙以外，还需每天使用牙线或牙间隙刷清洁牙齿缝隙，预防邻面龋', source: 'CN-NHC26-2' },
  'NHC26-3': { text: '应减少甜食和碳酸饮料的摄入量和频率，进食后及时漱口，晚上刷牙后不再进食', source: 'CN-NHC26-3b' },
  'NHC26-3a': { text: '经常摄入过多的高糖食品或饮用过多的碳酸饮料，会引发龋病或产生牙齿敏感', source: 'CN-NHC26-3' },
  'NHC26-4': { text: '使用含氟牙膏刷牙是安全、有效的防龋措施', source: 'CN-NHC26-4' },
  'NHC26-8': { text: '口腔疾病早期大多无明显症状，不易察觉，建议每年至少进行 1～2 次口腔检查', source: 'CN-NHC26-8' },
  ELD23: { text: '人老掉牙不是必然规律' },
  // 第七轮：开场 B 版的史实（出处只在卡册 H1；EurekAlert 2026-05-13 新闻稿与论文标题）
  ZUBOVA26: { text: '约 5.9 万年前的尼安德特人臼齿上，有用石器处理蛀洞的痕迹；研究者认为是目前已知最早的牙科治疗证据', source: 'ZUBOVA26' },
  MOY16: { text: 'Both the amount of sugars and the frequency with which they are consumed is a risk factor for development of dental caries.' },
  CDC25: { text: '游离糖包括加工时加进食物的糖，以及纯果汁、浓缩果汁和蜂蜜里的糖；新鲜水果、奶类和谷薯里天然存在的糖不算', designOnly: true }, // 本轮原文读不到，只用于题目设计
  NHC17: { text: '35～44 岁人群牙龈出血检出率 87.4%，牙石检出率 96.7%', designOnly: true }, // 只用来决定内容顺序
};

const CATEGORIES = {
  sugar: { name: '糖分', icon: 'cake-fill' },
  night: { name: '睡前', icon: 'bedtime-fill' },
  clean: { name: '清洁', icon: 'dentistry-fill1' },
  rhythm: { name: '作息', icon: 'schedule-fill' },
  you: { name: '关于你', icon: 'accessibility_new' },
};

// 习惯评估的图示（植物的三个阶段：幼苗 → 盆栽 → 开花；不用勾、叉或警告）。
// 第六轮：良好原本是 nature（树），放大后形状容易被误读，换成 local_florist（开花的植物，docs/11 候选比较）
const RESULT_ICONS = { risk: 'psychiatry-fill', watch: 'potted_plant-fill', good: 'local_florist-fill' };

// 计分题：score 0＝良好、1＝值得留意、2＝需要多照顾
const QUESTIONS = [
  {
    id: 'S1', cat: 'sugar',
    text: '一天里，你大概会喝几杯奶茶、果汁或其他甜饮？',
    options: [{ label: '几乎不喝', score: 0 }, { label: '1 杯', score: 1 }, { label: '2 杯及以上', score: 2 }],
    good: '甜饮喝得不多',
    tip: '甜饮不用一下子戒掉。先试试少一杯，比如把其中一杯换成白开水。',
    awareness: '甜饮也是糖的来源（果汁也算），一天喝几杯是可以数出来的',
    basis: ['NHC26-3', 'CDC25'],
  },
  {
    id: 'S2', cat: 'sugar',
    text: '一杯奶茶或甜饮，你通常怎么喝完？',
    options: [{ label: '半小时内喝完', score: 0 }, { label: '边做事边喝，一两个小时', score: 1 }, { label: '断断续续喝一整天', score: 2 }],
    skipIf: { S1: 0 }, // 几乎不喝甜饮的人不问
    good: '甜饮喝得干脆，不拖太久',
    tip: '喝甜饮时，试试一次喝完，别一小口一小口喝一整天。',
    awareness: '同一杯甜饮，拖得越久、喝的次数就越多：次数和量一样重要',
    basis: ['NHC26-3', 'MOY16'],
  },
  {
    id: 'S3', cat: 'sugar',
    text: '甜点、糖果、饼干这类甜食，你一天大概吃几次？',
    options: [{ label: '几乎不吃', score: 0 }, { label: '1 次', score: 1 }, { label: '2 次及以上', score: 2 }],
    good: '甜食吃得不多',
    tip: '甜食试试少吃一次；吃完顺手漱个口。',
    awareness: '算的是「几次」而不只是「多少」',
    basis: ['NHC26-3', 'MOY16'],
  },
  {
    id: 'N1', cat: 'night',
    text: '晚上刷完牙以后，你还会再吃东西或喝饮料（白开水除外）吗？',
    options: [{ label: '几乎不会', score: 0 }, { label: '每周 1～3 晚', score: 1 }, { label: '每周 4 晚以上', score: 2 }],
    good: '刷完牙后能管住嘴',
    tip: '晚上刷完牙，就让嘴巴“下班”吧：之后只喝白开水。我们从今晚开始。',
    awareness: '睡前刷完牙是一天的终点，「白开水除外」本身就点出了界线',
    basis: ['NHC26-3', 'NHC26-1'],
  },
  {
    id: 'C1', cat: 'clean',
    text: '你平时怎么刷牙？',
    options: [{ label: '早晚各一次，每次刷满两分钟', score: 0 }, { label: '早晚各一次，但没注意时间', score: 1 }, { label: '一天一次，或者不一定', score: 2 }],
    good: '早晚刷牙，每次刷满两分钟',
    tip: '先把晚上睡前这一次固定下来，用齿守的两分钟计时刷满。',
    awareness: '第一个选项就是建议的做法：早晚两次、每次两分钟',
    basis: ['NHC26-1'],
  },
  {
    id: 'C2', cat: 'clean',
    text: '牙缝里的东西，你一般怎么清理？',
    options: [{ label: '每天用牙线或牙间隙刷', score: 0 }, { label: '有时用牙线或牙间隙刷', score: 1 }, { label: '几乎不用', score: 2 }],
    good: '每天清洁牙缝',
    tip: '试试每天用一次牙线或牙间隙刷，清洁牙缝。',
    awareness: '牙缝要靠牙线或牙间隙刷，选项本身就介绍了这两种工具',
    basis: ['NHC26-2'],
  },
  {
    id: 'C3', cat: 'clean',
    text: '你用的牙膏含氟吗？',
    options: [{ label: '含氟', score: 0 }, { label: '不确定', score: 1 }, { label: '不含氟', score: 2 }],
    good: '用的是含氟牙膏',
    tip: '下次买牙膏时，留意包装上有没有写含氟。',
    awareness: '让人想起去看一眼牙膏的成分',
    basis: ['NHC26-4'],
  },
];

// 不计分的题：熬夜（只用来调整熬夜那天的第 4 阶段）、作息时间（一天的起点）、年龄段（只用来调整内容顺序）
const LATE = {
  id: 'R1', cat: 'rhythm',
  text: '一周大概有几晚过了零点才睡？',
  options: [{ label: '0 晚' }, { label: '1～2 晚' }, { label: '3～4 晚' }, { label: '5 晚以上' }],
  tipFrom: 1, // 选「1～2 晚」以上：建议里多一条（不计分、不影响颜色）
  tip: '熬夜的晚上，真正睡前再刷一次牙，之后只喝白开水。',
  awareness: '熬夜的晚上，「睡前」其实更晚：真正睡前那次刷牙更重要。熬夜和蛀牙之间没有白名单依据，所以不计分',
  basis: ['NHC26-1', 'NHC26-3'],
};
const TIMES = { id: 'R2', cat: 'rhythm', type: 'times', text: '你通常几点起床、几点睡？', basis: [] };
const AGE = {
  id: 'Y1', cat: 'you',
  text: '你的年龄段是？',
  options: [{ label: '14～17 岁' }, { label: '18～24 岁' }, { label: '25～34 岁' }, { label: '35～44 岁' }, { label: '45 岁及以上' }],
  awareness: '只用来调整「你知道吗」的顺序，界面上不出现年龄标签',
  basis: ['NHC17'],
};

// 题目顺序：先从最轻松的糖分开始，最后才问年龄段
const FLOW = ['S1', 'S2', 'S3', 'N1', 'C1', 'C2', 'C3', 'R1', 'R2', 'Y1'];

// 结果页「最值得先做的一件事」的优先顺序
const PRIORITY = ['N1', 'S2', 'S1', 'S3', 'C1', 'C2', 'C3'];

const KEEP_GOING = '继续保持。今晚刷完牙后只喝白开水，齿守帮你记着。';

function byId(id) {
  return QUESTIONS.concat([LATE, TIMES, AGE]).filter((q) => q.id === id)[0];
}

function answered(answers, q) {
  const a = answers[q.id];
  return typeof a === 'number' && a >= 0 && q.options && a < q.options.length;
}

function skipped(answers, q) {
  if (!q.skipIf) return false;
  return Object.keys(q.skipIf).some((id) => answers[id] === q.skipIf[id]);
}

// 等级：已回答的计分题平均起来（暂定门槛，docs/10 Q）；没有任何答案时是 null（开场保持中性灰）
function levelOf(answers) {
  const a = answers || {};
  const scored = QUESTIONS.filter((q) => answered(a, q) && !skipped(a, q));
  if (!scored.length) return null;
  const total = scored.reduce((s, q) => s + q.options[a[q.id]].score, 0);
  const ratio = total / (2 * scored.length);
  return ratio < 0.25 ? 'good' : ratio <= 0.5 ? 'watch' : 'risk';
}

// 开场的颜色状态：gray／good／watch／risk（styles/themes.wxss .tk-oobe-*）
function stateOf(answers) {
  return levelOf(answers) || 'gray';
}

function evaluate(answers) {
  const a = answers || {};
  const level = levelOf(a);
  if (!level) return null;
  const scored = QUESTIONS.filter((q) => answered(a, q) && !skipped(a, q));
  const score = (q) => q.options[a[q.id]].score;
  const goods = scored.filter((q) => score(q) === 0).slice(0, 2).map((q) => q.good);
  const tips = PRIORITY.map(byId).filter((q) => answered(a, q) && !skipped(a, q) && score(q) > 0).map((q) => ({ id: q.id, tip: q.tip }));
  // 熬夜不计分，只在建议的最后多一条
  if (answered(a, LATE) && a[LATE.id] >= LATE.tipFrom) tips.push({ id: LATE.id, tip: LATE.tip });
  return { level, goods, step: tips.length ? tips[0].tip : KEEP_GOING, tips };
}

// 日历里某一天的甜饮和甜食：一句建议（第六轮 docs/11）。和小测同一套门槛（1 杯／1 次＝1 分，2 以上＝2 分）、
// 同一个顺序（睡前 → 甜饮 → 甜食），只说一件事、说原因不说等级；没有记录就不评（没记不等于没吃）。
// counts＝{ drink, sweet }；afterBrush＝那一晚是因为刷完牙后记了甜的才算没做到（nights.source === 'sugar'）。
// 依据：NHC26-3（减少甜食和碳酸饮料的量和次数；进食后及时漱口；晚上刷牙后不再进食）、NHC26-1（晚上睡前刷牙更重要）。
const DAY_NOTES = {
  afterBrush: '刷完牙后还吃了甜的。下次吃完先漱口，睡前再刷一次牙。',
  drink: '甜饮可以试试少一杯，换成白开水。',
  sweet: '甜食可以试试少吃一次，吃完漱个口。',
  fine: '这天甜的吃得不多。',
};

function dayDietNote(counts, afterBrush) {
  const c = counts || {};
  if (afterBrush) return DAY_NOTES.afterBrush;
  if (!c.drink && !c.sweet) return '';
  if (c.drink >= 2) return DAY_NOTES.drink;
  if (c.sweet >= 2) return DAY_NOTES.sweet;
  return DAY_NOTES.fine;
}

// 年龄段（Y1 的选项序号）：35 岁以上返回 true（只用于「你知道吗」的顺序）
function over35(answers) {
  const a = (answers || {}).Y1;
  return typeof a === 'number' && a >= 3;
}

module.exports = { BASIS, DAY_NOTES, dayDietNote, CATEGORIES, RESULT_ICONS, QUESTIONS, LATE, TIMES, AGE, FLOW, PRIORITY, KEEP_GOING, byId, answered, skipped, levelOf, stateOf, evaluate, over35 };
