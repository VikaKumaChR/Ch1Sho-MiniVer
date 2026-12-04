// 「你知道吗」（第一轮叫今日知识卡，docs/07）。每天一张；每张都有出处（sources），但出处只在卡册的卡片详情显示，
// 内文不点名机构：首页和奖励条也会显示内文（docs/08「出处只放卡册」）。不放商品链接或广告。
// 答案拆成几段 parts：每一段都是能单独成立的完整句子，所以只揭示前几段时，
// 不会因为遮住「不」「别」这类字而变成错误的健康信息（tests/content.test.js 会检查）。
const CATS = {
  teeth: '牙齿知识',
  history: '牙科历史',
  dentist: '牙医在想什么',
  tools: '护理工具',
};

const CARDS = {
  H1: {
    cat: 'history',
    title: '约 5.9 万年前，有人处理过一颗蛀牙',
    question: '人类从什么时候开始“治牙”？',
    parts: [
      '考古学家在俄罗斯阿尔泰山区的一个洞穴里，找到一颗约 5.9 万年前的尼安德特人臼齿。',
      '蛀洞里留着反复刮削的痕迹，研究者用同类石器在现代牙齿上做实验，痕迹对得上。',
      '他们认为，这是目前已知最早的牙科治疗证据。',
    ],
    tip: '我们不用再靠石器了：今天刷满两分钟就好。',
    extra: '这颗牙被处理之后还继续使用，研究者认为那次处理可能真的有帮助。',
    sources: ['ZUBOVA26', 'CN-NHC26-1'],
  },
  K1: {
    cat: 'teeth',
    title: '早晚两次，哪一次更重要？',
    question: '早晚两次刷牙，哪一次更重要？',
    parts: [
      '建议每天用含氟牙膏刷牙两次，每次至少两分钟。',
      '其中，晚上睡前那次更重要。',
      '刷完之后，就不再吃东西了。',
    ],
    tip: '今晚刷完牙，接下来只喝白开水。',
    extra: '齿守把“刷完只喝白开水”放进了睡前刷牙这一步，就是为了守住睡前这一次。',
    sources: ['CN-NHC26-1', 'CN-NHC26-3b'],
  },
  T1: {
    cat: 'tools',
    title: '含氟牙膏：安全、有效的防蛀方法',
    question: '含氟牙膏到底有没有用？',
    parts: [
      '用含氟牙膏刷牙是安全、有效的防龋措施。',
      '每天早晚各一次，就是最基本的保护。',
    ],
    tip: '看一眼你的牙膏包装，有没有注明含氟。',
    extra: '定期专业涂氟主要针对儿童、老年人，以及有多颗龋齿或正在做正畸的青少年。',
    sources: ['CN-NHC26-4', 'CN-NHC26-4b'],
  },
  D1: {
    cat: 'dentist',
    title: '没疼没痒，为什么也建议检查？',
    question: '牙齿不疼，还需要去检查吗？',
    parts: [
      '大多数口腔疾病早期没有明显症状，自己不容易察觉。',
      '所以建议每年至少做 1～2 次口腔检查，早发现、早治疗。',
    ],
    tip: '想一想：你上一次口腔检查是什么时候？',
    extra: '如果已经有牙疼、牙龈出血等不适，不用等，直接去正规医疗机构的口腔科看看。',
    sources: ['CN-NHC26-8', 'CN-NHC26-7'],
  },
  K2: {
    cat: 'teeth',
    title: '甜食：少吃一点，也要少吃几次',
    question: '爱吃甜的，怎么调整比较好？',
    parts: [
      '经常吃太多高糖食物、喝太多碳酸饮料，会引发龋病或让牙齿敏感。',
      '建议不只是少吃，还要减少吃的次数。',
    ],
    tip: '今天把其中一杯甜饮料换成白开水。',
    extra: '吃完东西及时漱口，也是建议里的一部分。',
    sources: ['CN-NHC26-3b'],
  },
  T2: {
    cat: 'tools',
    title: '牙刷多久换一次？',
    question: '你的牙刷用多久了？',
    parts: [
      '建议每三个月换一次牙刷。',
      '如果刷毛已经变形、外翻或倒毛，不用等到三个月，及时换。',
    ],
    tip: '看看你的牙刷：刷毛还是直的吗？',
    extra: '顺便记得一人一刷一口杯，不和别人共用。',
    sources: ['CN-NHC26-1c'],
  },
  H2: {
    cat: 'history',
    title: '尼安德特人也用“牙签”',
    question: '几万年前的人，会清理牙缝吗？',
    parts: [
      '同一颗尼安德特人牙齿上还有几道沟痕，研究者认为和经常使用牙签有关。',
      '清理牙缝这件事，人类可能做了很久。',
    ],
    tip: '今天试试用牙线或牙间隙刷，清洁一处牙缝。',
    extra: '除了刷牙，每天还要清洁牙缝。',
    sources: ['ZUBOVA26', 'CN-NHC26-2'],
  },
  T3: {
    cat: 'tools',
    title: '牙线和牙间隙刷：照顾牙缝',
    question: '只刷牙，够吗？',
    parts: [
      '除了刷牙，每天还要用牙线或牙间隙刷清洁牙缝。',
      '这样做是为了预防邻面龋。',
    ],
    tip: '今天先清洁一处牙缝试试。',
    extra: '明天的卡片会讲“邻面龋”是什么。',
    sources: ['CN-NHC26-2'],
  },
  K3: {
    cat: 'teeth',
    title: '邻面龋：藏在牙缝里的蛀牙',
    question: '什么是邻面龋？',
    parts: [
      '邻面龋长在两颗牙相邻的那一面，也就是牙缝里。',
      '所以建议每天用牙线或牙间隙刷清洁牙缝，预防邻面龋。',
    ],
    tip: '刷完牙后，用牙线清洁一处牙缝。',
    sources: ['CN-NHC26-2'],
  },
  D2: {
    cat: 'dentist',
    title: '戴牙套的青少年，为什么更需要涂氟？',
    question: '正在矫正牙齿，要注意什么？',
    parts: [
      '“已经有多颗龋齿”或“正在做正畸治疗”的青少年，属于龋病高风险人群。',
      '这些青少年更应该接受专业涂氟。',
    ],
    tip: '如果你或家里的青少年正在戴牙套，复诊时可以问问医生要不要涂氟。',
    sources: ['CN-NHC26-4b'],
  },
  K4: {
    cat: 'teeth',
    title: '糖，不只关系到体重',
    question: '饮食和牙齿有多大关系？',
    parts: [
      '高糖、高脂、高盐的饮食，和肥胖、糖尿病、冠心病、脑卒中有关，也和龋病、牙周病密切相关。',
      '口腔健康和全身健康，是连在一起的。',
    ],
    tip: '今天的一餐里，加一份新鲜蔬菜或水果。',
    sources: ['CN-NHC26-3'],
  },
  T4: {
    cat: 'tools',
    title: '吃完东西，先漱个口',
    question: '吃完饭，最简单的一步是什么？',
    parts: [
      '有一句很简单的建议：进食后及时漱口。',
      '早晚刷牙、饭后漱口，都是值得养成的日常习惯。',
    ],
    tip: '下一餐吃完，顺手漱个口。',
    sources: ['CN-NHC26-3b', 'CN-NHC26-1b'],
  },
  T5: {
    cat: 'tools',
    title: '一人一刷一口杯',
    question: '牙刷可以和家人共用吗？',
    parts: [
      '不建议。',
      '建议一人一刷一口杯。',
    ],
    tip: '检查一下：家里的牙刷有没有分清楚？',
    sources: ['CN-NHC26-1c'],
  },
  K5: {
    cat: 'teeth',
    title: '多吃新鲜蔬果，牙齿也受益',
    question: '吃什么对牙齿比较好？',
    parts: [
      '建立科学的膳食模式、多吃新鲜蔬果，有利于预防龋病、牙周病和牙酸蚀症。',
      '这样的饮食也有利于预防肥胖、糖尿病等慢性病。',
    ],
    tip: '今天用一份水果，代替一份甜点。',
    sources: ['CN-NHC26-3'],
  },
  D3: {
    cat: 'dentist',
    title: '牙齿磕伤了，第一时间做什么？',
    question: '牙齿不小心磕伤了，怎么办？',
    parts: [
      '一旦牙齿受伤，应尽快去医院就诊。',
      '大人遇到这种情况，也别自己处理，尽快看医生。',
    ],
    tip: '把离你最近的正规医院口腔科记在手机里。',
    sources: ['CN-NHC26-6'],
  },
  T6: {
    cat: 'tools',
    title: '冲牙器适合什么情况？',
    question: '冲牙器适合谁用？',
    parts: [
      '种植牙和固定假牙不能摘下来，周围容易留下食物残渣和细菌。',
      '除了刷牙，还要配合牙间隙刷和冲牙器。',
    ],
    tip: '如果你有种植牙或固定假牙，下次检查时问问医生怎么清洁。',
    sources: ['CN-NHC26-2b'],
  },
  N1: {
    cat: 'tools',
    night: true,
    title: '熬夜时，也让嘴巴“下班”',
    question: '熬夜的晚上，睡前要做什么？',
    parts: [
      '晚上睡前刷牙更重要，刷牙后不再进食。',
      '所以熬夜时，齿守建议你在真正睡前再刷一次，之后只喝白开水。',
      '熬夜时吃了东西的话，先漱个口。',
    ],
    tip: '今晚睡前，再刷一次两分钟。',
    sources: ['CN-NHC26-1', 'CN-NHC26-3b'],
  },
};

// 每天一张的顺序（四类轮流）
const ORDER = ['H1', 'K1', 'T1', 'D1', 'K2', 'T2', 'H2', 'T3', 'K3', 'D2', 'K4', 'T4', 'T5', 'K5', 'D3', 'T6'];

function answerOf(card) {
  return card.parts.join('');
}

// 第 dayIndex 天（0 起算）的卡片；超过张数就进入复习模式
// 第四轮（docs/09 Q12）：开场 N0 已经讲过 H1 的故事，deck 2 的每日轮换从 K1 开始（H1 在开始时直接收进卡册，utils/collection.js）
const DAILY_V2 = ORDER.filter((id) => id !== 'H1');

function forDay(dayIndex, deck) {
  const list = deck === 2 ? DAILY_V2 : ORDER;
  const i = Math.max(0, dayIndex);
  const id = list[i % list.length];
  const c = CARDS[id];
  return Object.assign({ id, review: i >= list.length, catLabel: CATS[c.cat], answer: answerOf(c) }, c);
}

// 揭示规则：今天完成几次（早上、午间、睡前，最多 3）就揭示几段；3 次都完成才完整解锁（小行动、补充、收进卡册）。
// 0 次：整张卡不出现，也不提示。
function reveal(card, count) {
  const n = Math.max(0, Math.min(3, count || 0));
  const total = card.parts.length;
  const shown = n >= 3 ? total : Math.min(n, total);
  return {
    visible: n > 0,
    full: n >= 3,
    shown,
    parts: card.parts.slice(0, shown),
    hidden: new Array(total - shown).fill(0),
  };
}

module.exports = { CATS, CARDS, ORDER, DAILY_V2, answerOf, forDay, reveal };
