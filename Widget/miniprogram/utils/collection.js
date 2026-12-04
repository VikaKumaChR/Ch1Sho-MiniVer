// 卡册：哪些「你知道吗」已经完整解锁（docs/07）。
// 第二轮起：那天早上、午间、睡前三次都完成，当天那张卡才收进卡册；没完成就不解锁，也不提示。
// 第二轮之前的日子（v2Since 以前）照第一轮的规则：过去的日子都算已打开，迁移不会让人失去已经有的卡。
// 熬夜卡 N1：完成过一次熬夜后护理就解锁。
// 第四轮（docs/09 Q12）：deck 2（新开始的人）——开场讲过的 H1 在开始那天就收进卡册，每日轮换从 K1 开始。
// 第五轮（docs/10，你的 Q6 B）：每日卡改成「从还没收进卡册的卡里随机抽」——没完成的卡之后还可能再抽到；
// 同一天抽到的卡固定（用日期当种子）。35 岁以上（小测的年龄段）先抽照顾牙缝和定期检查的卡（T3、D1；NHC17：35～44 岁牙龈出血检出率 87.4%）。
// 抽过的日子存在 cardPlan，之后改规则也不会让过去的日子换卡。randomSince 以前的日子照原来的固定轮换
// （已经开始的人：第五轮第一次打开的下一天才开始随机，当天看到一半的卡不会突然换掉；新开始的人从第一天就随机，见 utils/records.js）。
// 第六轮（docs/11，你的 Q12）：开场不讲考古了，H1 改成和其他卡一样随机抽、完成三轮才收进卡册。
// 已经在开始那天拿到 H1 的人（h1Kept，utils/records.js 迁移时标记）照旧保留，迁移不会让人少卡。
const store = require('./store');
const R = require('./records');
const S = require('./stages');
const T = require('./time');
const C = require('../data/cards');
const A = require('../data/assessment');

const GUM_FIRST = ['T3', 'D1']; // 牙线和牙间隙刷、定期检查

function hashKey(key) {
  let h = 2166136261;
  for (let i = 0; i < key.length; i++) {
    h ^= key.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

// 从开始那天一路算到今天：每天抽到哪张卡、哪些卡已经收进卡册
function plan(now) {
  const today = T.dayKey(now);
  const p = R.profile();
  const start = p.startKey || today;
  const since = store.get('v2Since', '');
  const randomSince = store.get('randomSince', '') || start;
  const list = C.ORDER; // 随机的日子：全部 16 张（第六轮起 H1 也在里面）
  const saved = store.get('cardPlan', {});
  const days = R.days();
  const nights = R.nights();
  const over35 = A.over35((store.get('assessment', {}) || {}).answers);
  const ids = {};
  const byDay = {};
  let dirty = false;
  if (p.deck === 2 && p.startKey && store.get('h1Kept', false)) ids.H1 = p.startKey;
  const n = T.diffDays(start, today);
  for (let i = 0; i <= n; i++) {
    const key = T.addDays(start, i);
    let id = saved[key];
    if (!id || !C.CARDS[id]) {
      if (key >= randomSince) {
        const left = list.filter((x) => !ids[x]);
        const pool0 = left.length ? left : list; // 全部收齐后，从全部里抽（复习）
        const pref = over35 ? pool0.filter((x) => GUM_FIRST.indexOf(x) >= 0) : [];
        const pool = pref.length ? pref : pool0;
        id = pool[hashKey(key) % pool.length];
        saved[key] = id;
        dirty = true;
      } else {
        id = C.forDay(i, p.deck).id;
      }
    }
    byDay[key] = id;
    const st = S.status(days[key] || { v: 2, brushes: [] }, nights[key]);
    if (since && key < since) {
      if (key < today && !ids[id]) ids[id] = key;
    } else if (st.count >= 3 && !ids[id]) {
      ids[id] = key;
    }
    if (st.lateDone && !ids.N1) ids.N1 = key;
  }
  if (dirty && p.startKey) store.set('cardPlan', saved); // 还没开始（没有开始那天）时抽的只是暂时的，不存
  return { today, ids, byDay };
}

function collected(now) {
  return plan(now).ids;
}

// 今天的「你知道吗」（计时页用）
function cardFor(now) {
  const pl = plan(now);
  const id = pl.byDay[pl.today];
  const c = C.CARDS[id];
  return Object.assign({ id, catLabel: C.CATS[c.cat], answer: C.answerOf(c) }, c);
}

function total() {
  return Object.keys(C.CARDS).length;
}

module.exports = { collected, cardFor, total, hashKey, GUM_FIRST };
